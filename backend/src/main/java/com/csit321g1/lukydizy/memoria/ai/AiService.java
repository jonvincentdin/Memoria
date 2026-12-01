package com.csit321g1.lukydizy.memoria.ai;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Personal key storage and generation through the system key or the user's saved keys. */
@Service
public class AiService {

    static final int MAX_CONNECTIONS = 5;
    static final int MAX_PROMPT_CHARS = 400_000;

    private final AiConnectionRepository connections;
    private final KeyCipher cipher;
    private final AiProviderClient client;
    private final AiProvider systemProvider;
    private final String systemKey;
    private final String systemModel;
    private final String systemBaseUrl;

    public AiService(AiConnectionRepository connections, KeyCipher cipher, AiProviderClient client,
        @Value("${app.ai.system.provider:}") String systemProvider,
        @Value("${app.ai.system.api-key:}") String systemKey,
        @Value("${app.ai.system.model:}") String systemModel,
        @Value("${app.ai.system.base-url:}") String systemBaseUrl) {
        this.connections = connections;
        this.cipher = cipher;
        this.client = client;
        this.systemProvider = AiProvider.parse(systemProvider);
        this.systemKey = systemKey;
        this.systemModel = systemModel;
        this.systemBaseUrl = systemBaseUrl;
    }

    public boolean systemAvailable() { return systemProvider != null && !systemKey.isBlank(); }

    public Map<String, Object> status() {
        Map<String, String> defaults = new LinkedHashMap<>();
        for (AiProvider provider : AiProvider.values()) defaults.put(provider.name(), provider.defaultModel());
        return Map.of("systemAvailable", systemAvailable(), "personalAvailable", cipher.configured(), "defaults", defaults);
    }

    public record ConnectionView(String id, AiProvider provider, String label, String model, String keyHint, java.time.LocalDateTime updatedAt) {}

    private static ConnectionView view(AiConnectionEntity entity) {
        return new ConnectionView(entity.getId(), entity.getProvider(), entity.getLabel(), entity.getModel(), entity.getKeyHint(), entity.getUpdatedAt());
    }

    public List<ConnectionView> list(String userId) {
        return connections.findByUserIdOrderByUpdatedAtDesc(userId).stream().map(AiService::view).toList();
    }

    private static String clean(String value, int max, String field) {
        if (value == null || value.isBlank()) return null;
        String trimmed = value.trim();
        if (trimmed.length() > max) throw new AiException(HttpStatus.BAD_REQUEST, field + " must be " + max + " characters or fewer.");
        return trimmed;
    }

    @Transactional
    public ConnectionView add(String userId, String providerName, String apiKey, String model, String label) {
        if (!cipher.configured()) {
            throw new AiException(HttpStatus.SERVICE_UNAVAILABLE, "Saving personal API keys isn't configured for this installation yet. Ask the administrator to set AI_KEY_ENCRYPTION_SECRET.");
        }
        AiProvider provider = AiProvider.parse(providerName);
        if (provider == null) throw new AiException(HttpStatus.BAD_REQUEST, "Choose OpenAI, Anthropic or Google Gemini.");
        String key = clean(apiKey, 500, "API key");
        if (key == null || key.length() < 8 || key.chars().anyMatch(Character::isWhitespace)) {
            throw new AiException(HttpStatus.BAD_REQUEST, "Paste the complete API key without spaces.");
        }
        if (connections.countByUserId(userId) >= MAX_CONNECTIONS) {
            throw new AiException(HttpStatus.BAD_REQUEST, "You can save up to " + MAX_CONNECTIONS + " keys. Remove one first.");
        }
        String hint = key.substring(key.length() - 4);
        return view(connections.save(new AiConnectionEntity(userId, provider, clean(label, 60, "Label"), clean(model, 100, "Model"), cipher.encrypt(key), hint)));
    }

    @Transactional
    public void remove(String userId, String id) {
        AiConnectionEntity entity = connections.findByIdAndUserId(id, userId)
            .orElseThrow(() -> new AiException(HttpStatus.NOT_FOUND, "That key was already removed."));
        connections.delete(entity);
    }

    public record Generated(String text, String source, AiProvider provider, String model) {}

    /** Tries the chosen source; personal keys are tried newest first and the first success wins. */
    public Generated generate(String userId, String source, String prompt) {
        if (prompt == null || prompt.isBlank()) throw new AiException(HttpStatus.BAD_REQUEST, "Enter a prompt first.");
        if (prompt.length() > MAX_PROMPT_CHARS) throw new AiException(HttpStatus.BAD_REQUEST, "That prompt is too long. Select less material and try again.");
        if (!"personal".equals(source)) {
            if (!systemAvailable()) {
                throw new AiException(HttpStatus.SERVICE_UNAVAILABLE, "Memoria AI isn't configured by the administrator. Choose \"Your connected keys\" or copy the prompt instead.");
            }
            String model = blankToDefault(systemModel, systemProvider);
            return new Generated(client.generate(systemProvider, systemKey, model, prompt, systemBaseUrl), "system", systemProvider, model);
        }
        List<AiConnectionEntity> saved = connections.findByUserIdOrderByUpdatedAtDesc(userId);
        if (saved.isEmpty()) throw new AiException(HttpStatus.BAD_REQUEST, "Add an API key in Settings → AI providers first, or copy the prompt instead.");
        if (!cipher.configured()) throw new AiException(HttpStatus.SERVICE_UNAVAILABLE, "Saved keys can't be used until the administrator restores AI_KEY_ENCRYPTION_SECRET.");
        String lastError = "AI generation failed.";
        for (AiConnectionEntity entity : saved) {
            String model = blankToDefault(entity.getModel(), entity.getProvider());
            try {
                // Decrypt per key so one unreadable key doesn't block the others.
                String text = client.generate(entity.getProvider(), cipher.decrypt(entity.getEncryptedKey()), model, prompt, null);
                return new Generated(text, "personal", entity.getProvider(), model);
            } catch (AiException | IllegalStateException exception) {
                lastError = exception.getMessage();
            }
        }
        throw new AiException(HttpStatus.BAD_GATEWAY, lastError);
    }

    private static String blankToDefault(String model, AiProvider provider) {
        return model == null || model.isBlank() ? provider.defaultModel() : model;
    }

    @Transactional
    public void deleteForUser(String userId) { connections.deleteByUserId(userId); }
}
