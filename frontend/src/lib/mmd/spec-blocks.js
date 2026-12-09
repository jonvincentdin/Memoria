/**
 * ============================================================================
 * FILE: src/lib/mmd/spec-blocks.js
 * PURPOSE:
 *   Shared Mmd utility/domain module for Spec Blocks (BLOCK_DEFS, getBlockDefinition, getSupportedBlockNames).
 * ============================================================================
 */
import { z } from "zod";
import { MMD_VERSION } from "@/lib/mmd/ast";
import { CODE_THEME_IDS } from "@/lib/mmd/code-themes";
export { MMD_VERSION };
/**
 * Single source of truth for every supported MMD block: its attribute
 * schema and its nesting policy. The parser (lib/mmd/parser.ts), the
 * future AI instruction generator (lib/mmd/ai-instructions.ts), and the
 * editor's insert menu must all read from this file rather than
 * hand-maintaining their own copy of "the list of blocks" — see
 * .context/ai-content-generation.md for why this matters.
 */
/** A string attribute value, rejected if it looks like it could carry
 * markup or an executable URL scheme. Applied to every free-text
 * attribute regardless of block — belt-and-suspenders on top of the
 * renderer never interpreting attributes as HTML.
 *
 * `min` defaults to 1 (not 0): an attribute written as `key=""` is
 * present-but-empty, which for a REQUIRED attribute (term, id, src, alt,
 * purpose, title on section) is exactly as useless as omitting it
 * entirely — both should fail validation the same way. Pass `min: 0`
 * explicitly for attributes where an empty string is meaningfully
 * different from absent (none currently need this). */
function safeString(max = 500, min = 1, options = {}) {
    const schema = z
        .string()
        .min(min, min > 0 ? "must not be empty" : undefined)
        .max(max, `must be ${max} characters or fewer`);
    const safeSchema = options.allowAngleBrackets
        ? schema
        : schema.refine((v) => !/[<>]/.test(v), "must not contain < or >");
    return safeSchema
        .refine((v) => !/javascript:/i.test(v), "must not contain a javascript: URL")
        .refine((v) => !/^data:/i.test(v), "must not be a data: URL");
}
/** Every supported block can contain every other supported block. The depth
 * limit prevents pathological documents while keeping nesting unrestricted by
 * block type. */
const UNIVERSAL_CHILD_POLICY = { kind: "container", maxDepth: 8 };
const CALLOUT_NAMES = ["note", "tip", "warning", "danger", "info", "success"];
const PRESENTATION_ATTRS = {
    textStyle: z.enum(["default", "display", "muted", "strong"]).optional(),
    align: z.enum(["left", "center", "right"]).optional(),
    size: z.enum(["compact", "default", "spacious"]).optional(),
    gradient: z.enum(["none", "accent", "memory", "book"]).optional(),
    hover: z.enum(["none", "lift"]).optional(),
    animation: z.enum(["none", "fade"]).optional(),
};
const CALLOUT_DESCRIPTIONS = {
    note: "Useful additional information that isn't essential.",
    tip: "Helpful advice or a shortcut.",
    warning: "Something the reader should be careful about.",
    danger: "Critical information — mistakes here have serious consequences.",
    info: "General, neutral supporting information.",
    success: "A positive outcome, correct result, or completed step.",
};
function calloutDefs() {
    const out = {};
    for (const name of CALLOUT_NAMES) {
        out[name] = {
            name,
            category: "callout",
            description: CALLOUT_DESCRIPTIONS[name],
            attrs: { title: safeString(200).optional(), ...PRESENTATION_ATTRS },
            requiredAttrs: [],
            childPolicy: UNIVERSAL_CHILD_POLICY,
        };
    }
    return out;
}
export const BLOCK_DEFS = {
    ...calloutDefs(),
    code: {
        name: "code",
        category: "code",
        description: "A syntax-highlighted code block with line numbers and tab-preserving indentation.",
        attrs: {
            language: safeString(50).optional(),
            title: safeString(200).optional(),
            theme: z.enum(CODE_THEME_IDS).optional(),
        },
        requiredAttrs: [],
        childPolicy: UNIVERSAL_CHILD_POLICY,
    },
    // Educational blocks — leaf bodies (plain Markdown only, no further nesting).
    definition: {
        name: "definition",
        category: "educational",
        description: "Defines a single term. Requires `term`.",
        // Terms are rendered as escaped text, so notation such as <<extend>> is
        // safe and should remain usable even though other attrs reject brackets.
        attrs: { term: safeString(200, 1, { allowAngleBrackets: true }) },
        requiredAttrs: ["term"],
        childPolicy: UNIVERSAL_CHILD_POLICY,
    },
    "key-concept": {
        name: "key-concept",
        category: "educational",
        description: "Flags an idea that is central to the topic.",
        attrs: {},
        requiredAttrs: [],
        childPolicy: UNIVERSAL_CHILD_POLICY,
    },
    example: {
        name: "example",
        category: "educational",
        description: "A worked example illustrating a concept.",
        attrs: { title: safeString(200).optional() },
        requiredAttrs: [],
        childPolicy: UNIVERSAL_CHILD_POLICY,
    },
    important: {
        name: "important",
        category: "educational",
        description: "Content that frequently appears in exams or is easy to forget.",
        attrs: {},
        requiredAttrs: [],
        childPolicy: UNIVERSAL_CHILD_POLICY,
    },
    summary: {
        name: "summary",
        category: "educational",
        description: "A short recap of the preceding section.",
        attrs: {},
        requiredAttrs: [],
        childPolicy: UNIVERSAL_CHILD_POLICY,
    },
    math: {
        name: "math",
        category: "educational",
        description: "Renders a safe LaTeX-style mathematical expression, including arrows such as \\rightarrow.",
        attrs: { formula: safeString(1000) },
        requiredAttrs: ["formula"],
        childPolicy: UNIVERSAL_CHILD_POLICY,
    },
    // Layout
    section: {
        name: "section",
        category: "layout",
        description: "A titled section that may contain any other supported block.",
        attrs: { title: safeString(200), subtitle: safeString(200).optional(), ...PRESENTATION_ATTRS },
        requiredAttrs: ["title"],
        childPolicy: UNIVERSAL_CHILD_POLICY,
    },
    card: {
        name: "card",
        category: "layout",
        description: "A reusable content container, optionally titled.",
        attrs: {
            title: safeString(200).optional(),
            subtitle: safeString(200).optional(),
            icon: safeString(100).optional(),
            type: z.enum(["default", "outline", "highlight"]).optional(),
            ...PRESENTATION_ATTRS,
        },
        requiredAttrs: [],
        childPolicy: UNIVERSAL_CHILD_POLICY,
    },
    columns: {
        name: "columns",
        category: "layout",
        description: "A responsive multi-column layout that can contain any supported block, including `column` blocks.",
        attrs: {},
        requiredAttrs: [],
        childPolicy: UNIVERSAL_CHILD_POLICY,
    },
    column: {
        name: "column",
        category: "layout",
        description: "One column inside a `columns` block.",
        attrs: {},
        requiredAttrs: [],
        childPolicy: UNIVERSAL_CHILD_POLICY,
    },
    details: {
        name: "details",
        category: "layout",
        description: "Collapsible content, expanded by default in exports.",
        attrs: { title: safeString(200).optional() },
        requiredAttrs: [],
        childPolicy: UNIVERSAL_CHILD_POLICY,
    },
    // Media
    image: {
        name: "image",
        category: "media",
        description: "A real uploaded or external image asset, including SVG, with alt text, an optional caption, alignment, and size.",
        attrs: {
            src: safeString(2000),
            alt: safeString(300),
            caption: safeString(300).optional(),
            align: z.enum(["left", "center", "right"]).optional(),
            size: z.enum(["small", "medium", "large", "full"]).optional(),
        },
        requiredAttrs: ["src", "alt"],
        childPolicy: UNIVERSAL_CHILD_POLICY,
    },
    gallery: {
        name: "gallery",
        category: "media",
        description: "A responsive grid of images. May contain `image` blocks or bare Markdown images.",
        attrs: {},
        requiredAttrs: [],
        childPolicy: UNIVERSAL_CHILD_POLICY,
    },
    // Diagram
    diagram: {
        name: "diagram",
        category: "diagram",
        description: "Embeds a diagram by id. The diagram itself is stored and edited separately.",
        attrs: { id: safeString(200), caption: safeString(300).optional() },
        requiredAttrs: ["id"],
        childPolicy: UNIVERSAL_CHILD_POLICY,
    },
    // AI image placeholder — never a real image, see mmd-spec.md §4.
    "image-request": {
        name: "image-request",
        category: "ai",
        description: "A request for a user-supplied visual; fulfill it with an uploaded SVG/image or a separately edited diagram. It does not render a visual by itself.",
        attrs: {
            purpose: safeString(1000),
            alt: safeString(300),
            caption: safeString(300).optional(),
            placement: safeString(200).optional(),
        },
        requiredAttrs: ["purpose", "alt"],
        childPolicy: UNIVERSAL_CHILD_POLICY,
    },
    // Inline AI/user-authored visual. The body is handled only by the SVG
    // renderer, which sanitizes it before it reaches the DOM.
    svg: {
        name: "svg",
        category: "ai",
        description: "Renders a self-contained, sanitized SVG visual generated by AI or authored by the user.",
        attrs: {
            alt: safeString(300),
            caption: safeString(300).optional(),
            align: z.enum(["left", "center", "right"]).optional(),
            size: z.enum(["small", "medium", "large", "full"]).optional(),
        },
        requiredAttrs: ["alt"],
        childPolicy: UNIVERSAL_CHILD_POLICY,
    },
};
export function getBlockDefinition(name) {
    return BLOCK_DEFS[name];
}
export function getSupportedBlockNames() {
    return Object.keys(BLOCK_DEFS);
}
