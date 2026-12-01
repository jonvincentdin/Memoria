package com.csit321g1.lukydizy.memoria.integrations;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

import tools.jackson.databind.JsonNode;

/** Converts Notion block JSON to Markdown for the note editor. Unsupported block types are skipped. */
final class NotionMarkdown {

    private static final Pattern PAGE_ID = Pattern.compile("([0-9a-fA-F]{8}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{12})(?:[?#].*)?$");

    private NotionMarkdown() {}

    /** Extracts the 32-hex page id from a Notion URL or raw id; returns null when there isn't one. */
    static String pageId(String urlOrId) {
        if (urlOrId == null) return null;
        Matcher matcher = PAGE_ID.matcher(urlOrId.trim());
        return matcher.find() ? matcher.group(1).replace("-", "").toLowerCase() : null;
    }

    static String richText(JsonNode parts) {
        StringBuilder text = new StringBuilder();
        for (JsonNode part : parts) {
            String plain = part.path("plain_text").asString("");
            JsonNode annotations = part.path("annotations");
            if (annotations.path("code").asBoolean(false)) plain = "`" + plain + "`";
            if (annotations.path("bold").asBoolean(false)) plain = "**" + plain + "**";
            if (annotations.path("italic").asBoolean(false)) plain = "*" + plain + "*";
            if (annotations.path("strikethrough").asBoolean(false)) plain = "~~" + plain + "~~";
            String href = part.path("href").asString("");
            text.append(href.isBlank() ? plain : "[" + plain + "](" + href + ")");
        }
        return text.toString();
    }

    /** Returns the Markdown for one block, without its children. */
    static String block(JsonNode block, int numberedIndex) {
        String type = block.path("type").asString("");
        JsonNode body = block.path(type);
        String text = richText(body.path("rich_text"));
        return switch (type) {
            case "paragraph" -> text;
            case "heading_1" -> "# " + text;
            case "heading_2" -> "## " + text;
            case "heading_3" -> "### " + text;
            case "bulleted_list_item" -> "- " + text;
            case "numbered_list_item" -> numberedIndex + ". " + text;
            case "to_do" -> (body.path("checked").asBoolean(false) ? "- [x] " : "- [ ] ") + text;
            case "toggle" -> "- " + text;
            case "quote" -> "> " + text;
            case "callout" -> "> " + text;
            case "code" -> "```" + body.path("language").asString("") + "\n" + richText(body.path("rich_text")) + "\n```";
            case "equation" -> "$$\n" + body.path("expression").asString("") + "\n$$";
            case "divider" -> "---";
            default -> null;
        };
    }

    static boolean listItem(String type) {
        return type.equals("bulleted_list_item") || type.equals("numbered_list_item") || type.equals("to_do") || type.equals("toggle");
    }

    static String title(JsonNode page) {
        for (JsonNode property : page.path("properties")) {
            if ("title".equals(property.path("type").asString(""))) {
                String title = richText(property.path("title")).replaceAll("[*`~]", "").trim();
                if (!title.isBlank()) return title;
            }
        }
        return "Untitled Notion page";
    }
}
