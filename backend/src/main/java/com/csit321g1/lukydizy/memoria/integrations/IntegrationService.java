package com.csit321g1.lukydizy.memoria.integrations;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import jakarta.servlet.http.HttpSession;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321g1.lukydizy.memoria.integrations.IntegrationHttp.ProviderError;
import com.csit321g1.lukydizy.memoria.notes.NoteDto.NoteResponse;
import com.csit321g1.lukydizy.memoria.notes.NoteService;

import tools.jackson.databind.JsonNode;

/** OAuth connections to Google Drive (drive.file) and Notion, and importing their documents as notes. */
@Service
public class IntegrationService {

    static final Set<String> PROVIDERS = Set.of("google", "notion");
    static final String GOOGLE_DOC = "application/vnd.google-apps.document";
    static final String DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
    private static final String NOTION_VERSION = "2022-06-28";
    private static final int STATE_SECONDS = 600;
    private static final int MAX_NOTION_BLOCKS = 2000;
    private static final int MAX_NOTION_DEPTH = 3;

    public record Settings(String clientId, String clientSecret) {
        boolean complete() { return !clientId.isBlank() && !clientSecret.isBlank(); }
    }

    private final SecureRandom random = new SecureRandom();
    private final IntegrationConnectionRepository connections;
    private final TokenCipher cipher;
    private final IntegrationHttp http;
    private final NoteService notes;
    private final Settings google;
    private final Settings notion;
    private final String pickerApiKey;
    private final String googleAppId;
    private final String baseUrl;
    private final String googleAuthUrl;
    private final String googleTokenUrl;
    private final String googleRevokeUrl;
    private final String googleApiUrl;
    private final String notionApiUrl;

    public IntegrationService(IntegrationConnectionRepository connections, TokenCipher cipher, IntegrationHttp http, NoteService notes,
        @Value("${app.integrations.google.client-id:}") String googleClientId,
        @Value("${app.integrations.google.client-secret:}") String googleClientSecret,
        @Value("${app.integrations.google.picker-api-key:}") String pickerApiKey,
        @Value("${app.integrations.google.app-id:}") String googleAppId,
        @Value("${app.integrations.notion.client-id:}") String notionClientId,
        @Value("${app.integrations.notion.client-secret:}") String notionClientSecret,
        @Value("${app.base-url:http://localhost:5173}") String baseUrl,
        @Value("${app.integrations.google.auth-url:https://accounts.google.com/o/oauth2/v2/auth}") String googleAuthUrl,
        @Value("${app.integrations.google.token-url:https://oauth2.googleapis.com/token}") String googleTokenUrl,
        @Value("${app.integrations.google.revoke-url:https://oauth2.googleapis.com/revoke}") String googleRevokeUrl,
        @Value("${app.integrations.google.api-url:https://www.googleapis.com}") String googleApiUrl,
        @Value("${app.integrations.notion.api-url:https://api.notion.com/v1}") String notionApiUrl) {
        this.connections = connections;
        this.cipher = cipher;
        this.http = http;
        this.notes = notes;
        this.google = new Settings(googleClientId, googleClientSecret);
        this.notion = new Settings(notionClientId, notionClientSecret);
        this.pickerApiKey = pickerApiKey;
        this.googleAppId = googleAppId;
        this.baseUrl = baseUrl.replaceAll("/+$", "");
        this.googleAuthUrl = googleAuthUrl;
        this.googleTokenUrl = googleTokenUrl;
        this.googleRevokeUrl = googleRevokeUrl;
        this.googleApiUrl = googleApiUrl.replaceAll("/+$", "");
        this.notionApiUrl = notionApiUrl.replaceAll("/+$", "");
    }

    static String label(String provider) { return "google".equals(provider) ? "Google Drive" : "Notion"; }

    private static String provider(String name) {
        if (!PROVIDERS.contains(name)) throw new IntegrationException(HttpStatus.NOT_FOUND, "Choose Google Drive or Notion.");
        return name;
    }

    public boolean configured(String provider) {
        return cipher.configured() && ("google".equals(provider) ? google : notion).complete();
    }

    private static LocalDateTime now() { return LocalDateTime.now(ZoneOffset.UTC); }

    private static String encode(String value) { return URLEncoder.encode(value, StandardCharsets.UTF_8); }

    private String redirectUri(String provider) { return baseUrl + "/api/integrations/" + provider + "/callback"; }

    private String settingsUrl(String query) { return baseUrl + "/settings?" + query + "#connections"; }

    public Map<String, Object> status(String userId) {
        List<Map<String, Object>> list = new ArrayList<>();
        for (IntegrationConnectionEntity connection : connections.findByUserId(userId)) {
            Map<String, Object> metadata = new LinkedHashMap<>();
            if (connection.getAccountLabel() != null) metadata.put("google".equals(connection.getProvider()) ? "email" : "workspaceName", connection.getAccountLabel());
            list.add(Map.of("provider", connection.getProvider(), "metadata", metadata));
        }
        return Map.of("connections", list, "configured", Map.of("google", configured("google"), "notion", configured("notion")));
    }

    /** Starts OAuth. The state value is bound to this browser session and expires after ten minutes. */
    public String authorizationUrl(String providerName, HttpSession session) {
        String provider = provider(providerName);
        if (!configured(provider)) return settingsUrl("integration_error=" + provider + "_not_configured");
        byte[] bytes = new byte[24];
        random.nextBytes(bytes);
        String state = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        session.setAttribute("oauth-state:" + provider, state + ":" + Instant.now().plusSeconds(STATE_SECONDS).getEpochSecond());
        if ("google".equals(provider)) {
            return googleAuthUrl + "?response_type=code&access_type=offline&prompt=consent&include_granted_scopes=true"
                + "&client_id=" + encode(google.clientId()) + "&redirect_uri=" + encode(redirectUri(provider))
                + "&scope=" + encode("openid email " + DRIVE_SCOPE) + "&state=" + encode(state);
        }
        return notionApiUrl + "/oauth/authorize?response_type=code&owner=user&client_id=" + encode(notion.clientId())
            + "&redirect_uri=" + encode(redirectUri(provider)) + "&state=" + encode(state);
    }

    /** Finishes OAuth and returns where to send the browser. Nothing is stored unless every step succeeds. */
    @Transactional
    public String complete(String userId, String providerName, String code, String state, String error, HttpSession session) {
        String provider = provider(providerName);
        Object expected = session.getAttribute("oauth-state:" + provider);
        session.removeAttribute("oauth-state:" + provider);
        if (error != null) return settingsUrl("integration_error=" + provider + ("access_denied".equals(error) ? "_denied" : "_failed"));
        if (!(expected instanceof String saved) || state == null || code == null) return settingsUrl("integration_error=" + provider + "_invalid_state");
        String[] parts = saved.split(":");
        if (!parts[0].equals(state) || Long.parseLong(parts[1]) < Instant.now().getEpochSecond()) return settingsUrl("integration_error=" + provider + "_invalid_state");
        if (!configured(provider)) return settingsUrl("integration_error=" + provider + "_not_configured");
        try {
            if ("google".equals(provider)) {
                JsonNode token = http.postForm(googleTokenUrl, Map.of(), Map.of("grant_type", "authorization_code", "code", code,
                    "client_id", google.clientId(), "client_secret", google.clientSecret(), "redirect_uri", redirectUri(provider)));
                if (!token.path("scope").asString("").contains(DRIVE_SCOPE)) return settingsUrl("integration_error=google_scope");
                String access = token.path("access_token").asString("");
                JsonNode profile = http.get(googleApiUrl + "/oauth2/v3/userinfo", Map.of("Authorization", "Bearer " + access));
                save(userId, provider, access, token.path("refresh_token").asString(null), token.path("expires_in").asLong(3600), profile.path("email").asString(null));
            } else {
                String basic = Base64.getEncoder().encodeToString((notion.clientId() + ":" + notion.clientSecret()).getBytes(StandardCharsets.UTF_8));
                JsonNode token = http.postJson(notionApiUrl + "/oauth/token", Map.of("Authorization", "Basic " + basic, "Notion-Version", NOTION_VERSION),
                    Map.of("grant_type", "authorization_code", "code", code, "redirect_uri", redirectUri(provider)));
                save(userId, provider, token.path("access_token").asString(""), token.path("refresh_token").asString(null), 0, token.path("workspace_name").asString(null));
            }
        } catch (ProviderError | IntegrationException exception) {
            return settingsUrl("integration_error=" + provider + "_failed");
        }
        return settingsUrl("connected=" + provider);
    }

    private void save(String userId, String provider, String access, String refresh, long expiresIn, String accountLabel) {
        if (access.isBlank()) throw new IntegrationException(HttpStatus.BAD_GATEWAY, "No access token was returned.");
        IntegrationConnectionEntity connection = connections.findByUserIdAndProvider(userId, provider)
            .orElseGet(() -> new IntegrationConnectionEntity(userId, provider));
        connection.update(cipher.encrypt(access), cipher.encrypt(refresh), expiresIn > 0 ? now().plusSeconds(expiresIn) : null, accountLabel);
        connections.save(connection);
    }

    @Transactional
    public void disconnect(String userId, String providerName) {
        String provider = provider(providerName);
        IntegrationConnectionEntity connection = connections.findByUserIdAndProvider(userId, provider)
            .orElseThrow(() -> new IntegrationException(HttpStatus.NOT_FOUND, label(provider) + " isn't connected."));
        if ("google".equals(provider) && cipher.configured()) {
            // Best effort: the local connection is removed even if Google can't be reached.
            try {
                String token = cipher.decrypt(connection.getRefreshToken() != null ? connection.getRefreshToken() : connection.getAccessToken());
                http.postForm(googleRevokeUrl, Map.of(), Map.of("token", token));
            } catch (RuntimeException ignored) {
                // Revocation failure doesn't keep the user connected.
            }
        }
        connections.delete(connection);
    }

    @Transactional
    public void deleteForUser(String userId) { connections.deleteByUserId(userId); }

    /** Returns a usable access token, refreshing Google's short-lived token when needed. */
    String accessToken(String userId, String provider) {
        if (!configured(provider)) throw new IntegrationException(HttpStatus.SERVICE_UNAVAILABLE, label(provider) + " isn't configured for this installation yet.");
        IntegrationConnectionEntity connection = connections.findByUserIdAndProvider(userId, provider)
            .orElseThrow(() -> new IntegrationException(HttpStatus.CONFLICT, "Connect " + label(provider) + " in Settings first."));
        if ("google".equals(provider) && connection.getExpiresAt() != null && connection.getExpiresAt().isBefore(now().plusSeconds(60))) {
            String refresh = cipher.decrypt(connection.getRefreshToken());
            if (refresh == null) throw expired(provider);
            try {
                JsonNode token = http.postForm(googleTokenUrl, Map.of(), Map.of("grant_type", "refresh_token", "refresh_token", refresh,
                    "client_id", google.clientId(), "client_secret", google.clientSecret()));
                String access = token.path("access_token").asString("");
                connection.update(cipher.encrypt(access), null, now().plusSeconds(token.path("expires_in").asLong(3600)), null);
                connections.save(connection);
                return access;
            } catch (ProviderError error) {
                throw expired(provider);
            }
        }
        return cipher.decrypt(connection.getAccessToken());
    }

    private static IntegrationException expired(String provider) {
        return new IntegrationException(HttpStatus.CONFLICT, "Your " + label(provider) + " connection expired or was revoked. Reconnect it in Settings.");
    }

    private static RuntimeException translate(ProviderError error, String provider, String missing) {
        if (error.status == 401) return expired(provider);
        if (error.status == 403 || error.status == 404) return new IntegrationException(HttpStatus.NOT_FOUND, missing);
        return new IntegrationException(HttpStatus.BAD_GATEWAY, label(provider) + " couldn't complete the request. Try again in a moment.");
    }

    private Map<String, String> notionHeaders(String token) { return Map.of("Authorization", "Bearer " + token, "Notion-Version", NOTION_VERSION); }

    public Map<String, Object> resources(String userId, String providerName, String cursor) {
        String provider = provider(providerName);
        String token = accessToken(userId, provider);
        List<Map<String, String>> items = new ArrayList<>();
        String next;
        try {
            if ("google".equals(provider)) {
                String url = googleApiUrl + "/drive/v3/files?pageSize=50&orderBy=modifiedTime%20desc"
                    + "&q=" + encode("mimeType='" + GOOGLE_DOC + "' and trashed=false")
                    + "&fields=" + encode("nextPageToken,files(id,name,webViewLink)")
                    + (cursor == null || cursor.isBlank() ? "" : "&pageToken=" + encode(cursor));
                JsonNode body = http.get(url, Map.of("Authorization", "Bearer " + token));
                for (JsonNode file : body.path("files")) items.add(Map.of("id", file.path("id").asString(""), "name", file.path("name").asString("Untitled"), "url", file.path("webViewLink").asString("")));
                next = body.path("nextPageToken").asString(null);
            } else {
                Map<String, Object> search = new LinkedHashMap<>(Map.of("filter", Map.of("property", "object", "value", "page"), "page_size", 50));
                if (cursor != null && !cursor.isBlank()) search.put("start_cursor", cursor);
                JsonNode body = http.postJson(notionApiUrl + "/search", notionHeaders(token), search);
                for (JsonNode page : body.path("results")) items.add(Map.of("id", page.path("id").asString(""), "name", NotionMarkdown.title(page), "url", page.path("url").asString("")));
                next = body.path("has_more").asBoolean(false) ? body.path("next_cursor").asString(null) : null;
            }
        } catch (ProviderError error) {
            throw translate(error, provider, label(provider) + " didn't allow access to that list.");
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("resources", items);
        result.put("nextCursor", next);
        return result;
    }

    /** Short-lived values the Google Picker needs in the browser; the refresh token never leaves the server. */
    public Map<String, String> picker(String userId) {
        if (pickerApiKey.isBlank() || googleAppId.isBlank()) {
            throw new IntegrationException(HttpStatus.SERVICE_UNAVAILABLE, "The Google Drive picker isn't configured for this installation yet.");
        }
        return Map.of("accessToken", accessToken(userId, "google"), "apiKey", pickerApiKey, "appId", googleAppId);
    }

    private static String noteTitle(String title) {
        String clean = title == null || title.isBlank() ? "Imported document" : title.trim();
        return clean.length() > 150 ? clean.substring(0, 150) : clean;
    }

    public NoteResponse importGoogle(String userId, String fileId) {
        if (fileId == null || !fileId.matches("[A-Za-z0-9_-]{10,200}")) throw new IntegrationException(HttpStatus.BAD_REQUEST, "Choose a Google Doc to import.");
        String token = accessToken(userId, "google");
        Map<String, String> auth = Map.of("Authorization", "Bearer " + token);
        String missing = "That document isn't available to Memoria. Choose it again from Google Drive.";
        try {
            JsonNode file = http.get(googleApiUrl + "/drive/v3/files/" + fileId + "?fields=name,mimeType", auth);
            if (!GOOGLE_DOC.equals(file.path("mimeType").asString(""))) {
                throw new IntegrationException(HttpStatus.BAD_REQUEST, "Only Google Docs can be imported here. Download other files and use Files & documents.");
            }
            String content;
            try {
                content = http.getText(googleApiUrl + "/drive/v3/files/" + fileId + "/export?mimeType=" + encode("text/markdown"), auth);
            } catch (ProviderError error) {
                if (error.status != 400) throw error;
                content = http.getText(googleApiUrl + "/drive/v3/files/" + fileId + "/export?mimeType=" + encode("text/plain"), auth);
            }
            if (content.isBlank()) throw new IntegrationException(HttpStatus.BAD_REQUEST, "That document is empty.");
            return notes.createImported(noteTitle(file.path("name").asString("")), content.strip(), "Google Docs");
        } catch (ProviderError error) {
            throw translate(error, "google", missing);
        }
    }

    public NoteResponse importNotion(String userId, String url) {
        String pageId = NotionMarkdown.pageId(url);
        if (pageId == null) throw new IntegrationException(HttpStatus.BAD_REQUEST, "Paste a Notion page link, such as https://www.notion.so/Page-Name-1a2b…");
        String token = accessToken(userId, "notion");
        String missing = "Memoria can't see that page. In Notion, open the page's ••• menu → Connections and add Memoria, then try again.";
        try {
            JsonNode page = http.get(notionApiUrl + "/pages/" + pageId, notionHeaders(token));
            StringBuilder markdown = new StringBuilder();
            appendChildren(token, pageId, 0, markdown, new int[] {0});
            String content = markdown.toString().strip();
            if (content.isBlank()) throw new IntegrationException(HttpStatus.BAD_REQUEST, "That page has no text Memoria can import.");
            return notes.createImported(noteTitle(NotionMarkdown.title(page)), content, "Notion");
        } catch (ProviderError error) {
            throw translate(error, "notion", missing);
        }
    }

    private void appendChildren(String token, String blockId, int depth, StringBuilder out, int[] count) {
        String cursor = null;
        int numbered = 0;
        String previousType = "";
        do {
            String url = notionApiUrl + "/blocks/" + blockId + "/children?page_size=100" + (cursor == null ? "" : "&start_cursor=" + encode(cursor));
            JsonNode body = http.get(url, notionHeaders(token));
            for (JsonNode block : body.path("results")) {
                if (++count[0] > MAX_NOTION_BLOCKS) return;
                String type = block.path("type").asString("");
                numbered = "numbered_list_item".equals(type) ? numbered + 1 : 0;
                String line = NotionMarkdown.block(block, numbered);
                if (line != null) {
                    boolean tight = NotionMarkdown.listItem(type) && NotionMarkdown.listItem(previousType);
                    if (out.length() > 0) out.append(tight ? "\n" : "\n\n");
                    out.append("  ".repeat(depth)).append(line.replace("\n", "\n" + "  ".repeat(depth)));
                }
                previousType = type;
                if (block.path("has_children").asBoolean(false) && depth < MAX_NOTION_DEPTH && !"child_page".equals(type)) {
                    appendChildren(token, block.path("id").asString(""), depth + 1, out, count);
                }
            }
            cursor = body.path("has_more").asBoolean(false) ? body.path("next_cursor").asString(null) : null;
        } while (cursor != null);
    }
}
