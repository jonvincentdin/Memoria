package com.csit321g1.lukydizy.memoria.ai;

/** Supported AI providers and the model used when the user doesn't choose one. */
public enum AiProvider {
    OPENAI("gpt-5-mini"),
    ANTHROPIC("claude-haiku-4-5"),
    GEMINI("gemini-3.7-flash");

    private final String defaultModel;

    AiProvider(String defaultModel) { this.defaultModel = defaultModel; }

    public String defaultModel() { return defaultModel; }

    /** Returns null for unknown names instead of throwing. */
    static AiProvider parse(String name) {
        if (name == null) return null;
        for (AiProvider value : values()) if (value.name().equalsIgnoreCase(name.trim())) return value;
        return null;
    }
}
