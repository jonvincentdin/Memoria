---
name: "Memoria"
description: "The source-faithful forest-and-paper learning journal."
colors:
  paper: "rgb(247 247 239)"
  ink: "rgb(34 49 43)"
  ink-soft: "rgb(81 95 83)"
  ink-faint: "rgb(99 110 94)"
  accent: "rgb(213 227 158)"
  accent-soft: "rgb(233 239 208)"
  accent-dark: "rgb(73 99 39)"
  action: "rgb(43 72 55)"
  action-foreground: "rgb(255 255 245)"
  panel: "rgb(36 59 47)"
  panel-foreground: "rgb(250 250 240)"
  focus-ring: "rgb(73 99 39)"
  line: "rgb(221 224 210)"
  line-strong: "rgb(182 191 170)"
  surface: "rgb(255 255 249)"
  surface-muted: "rgb(239 240 228)"
  surface-raised: "rgb(255 255 251)"
  success: "rgb(40 107 68)"
  warning: "rgb(139 88 26)"
  danger: "rgb(168 55 48)"
  memory: "rgb(74 93 116)"
  memory-soft: "rgb(232 238 241)"
  study: "rgb(62 105 79)"
  study-soft: "rgb(230 238 221)"
  book: "rgb(117 80 58)"
  book-soft: "rgb(242 234 218)"
  diagram-canvas: "rgb(247 247 239)"
  diagram-node: "rgb(255 255 249)"
  diagram-stroke: "rgb(81 105 72)"
  diagram-text: "rgb(34 49 43)"
  diagram-selection: "rgb(73 99 39)"
  diagram-guide: "rgb(157 62 133)"
  dark-paper: "rgb(25 32 28)"
  dark-ink: "rgb(235 238 221)"
  dark-ink-soft: "rgb(186 197 176)"
  dark-ink-faint: "rgb(157 175 148)"
  dark-accent: "rgb(190 211 143)"
  dark-accent-soft: "rgb(50 66 37)"
  dark-accent-dark: "rgb(195 216 145)"
  dark-action: "rgb(198 219 160)"
  dark-action-foreground: "rgb(26 42 30)"
  dark-panel: "rgb(18 30 23)"
  dark-panel-foreground: "rgb(240 244 228)"
  dark-focus-ring: "rgb(198 219 160)"
  dark-line: "rgb(57 68 54)"
  dark-line-strong: "rgb(98 116 89)"
  dark-surface: "rgb(31 41 33)"
  dark-surface-muted: "rgb(36 46 37)"
  dark-surface-raised: "rgb(41 52 42)"
  dark-success: "rgb(155 210 166)"
  dark-warning: "rgb(226 186 113)"
  dark-danger: "rgb(244 153 141)"
  dark-memory: "rgb(172 199 219)"
  dark-memory-soft: "rgb(39 53 58)"
  dark-study: "rgb(168 206 172)"
  dark-study-soft: "rgb(41 61 45)"
  dark-book: "rgb(220 185 147)"
  dark-book-soft: "rgb(58 48 34)"
  dark-diagram-canvas: "rgb(25 32 28)"
  dark-diagram-node: "rgb(41 52 42)"
  dark-diagram-stroke: "rgb(168 192 143)"
  dark-diagram-text: "rgb(235 238 221)"
  dark-diagram-selection: "rgb(198 219 160)"
  dark-diagram-guide: "rgb(222 142 203)"
typography:
  display:
    fontFamily: "\"Iowan Old Style\", \"Palatino Linotype\", \"Book Antiqua\", Georgia, serif"
    fontSize: "clamp(2.7rem, 5.2vw, 4.8rem)"
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: "-0.055em"
  headline:
    fontFamily: "\"Iowan Old Style\", \"Palatino Linotype\", \"Book Antiqua\", Georgia, serif"
    fontSize: "clamp(2rem, 3.5vw, 2.8rem)"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.035em"
  title:
    fontFamily: "\"Iowan Old Style\", \"Palatino Linotype\", \"Book Antiqua\", Georgia, serif"
    fontSize: "1.5rem"
    fontWeight: 500
    lineHeight: 1.333333
    letterSpacing: "-0.025em"
  body:
    fontFamily: "\"Segoe UI\", \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.65
  reading:
    fontFamily: "\"Segoe UI\", \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.8
  label:
    fontFamily: "\"Segoe UI\", \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.428571
  index:
    fontFamily: "\"Cascadia Code\", \"SFMono-Regular\", Consolas, monospace"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0.14em"
  caption:
    fontFamily: "\"Segoe UI\", \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.5
  brand:
    fontFamily: "\"Iowan Old Style\", \"Palatino Linotype\", \"Book Antiqua\", Georgia, serif"
    fontSize: "1.65rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "-0.055em"
rounded:
  control: "0.375rem"
  surface: "0.5rem"
  panel: "0.75rem"
  full: "9999px"
spacing:
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "5": "1.25rem"
  "6": "1.5rem"
  "7": "1.75rem"
  "8": "2rem"
  "9": "2.25rem"
  "10": "2.5rem"
  "12": "3rem"
  page: "clamp(1rem, 3vw, 2rem)"
  section: "1.5rem"
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.action-foreground}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 1rem"
    height: "2.75rem"
  button-primary-hover:
    backgroundColor: "rgb(var(--color-action) / 0.9)"
  button-primary-active:
    backgroundColor: "rgb(var(--color-action) / 0.8)"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 1rem"
    height: "2.75rem"
  button-secondary-hover:
    backgroundColor: "{colors.accent-soft}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 1rem"
    height: "2.75rem"
  button-outline-hover:
    backgroundColor: "{colors.surface-muted}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-soft}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 1rem"
    height: "2.75rem"
  button-ghost-hover:
    backgroundColor: "rgb(var(--color-ink) / 0.05)"
    textColor: "{colors.ink}"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "white"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 1rem"
    height: "2.75rem"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 0.75rem"
    height: "2.5rem"
    width: "100%"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
    padding: "1.25rem"
  badge:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent-dark}"
    rounded: "{rounded.full}"
    padding: "0.125rem 0.625rem"
    typography: "{typography.caption}"
  top-navigation:
    textColor: "{colors.ink-soft}"
    padding: "0 1.25rem"
    height: "3.5rem"
    typography: "{typography.label}"
  brand:
    textColor: "{colors.ink}"
    typography: "{typography.brand}"
---

# Design System: Memoria

## Overview

**Creative North Star: "A connected learning journal"**

Memoria reproduces the approved DandD-Official/Memoria visual world: forest ink, warm paper, local serif headings, quiet sans-serif controls and a continuous-line memory mark. The pinned source and the supplied brand assets govern new work; this replaces the former authentication-preview system.

The same identity supports different densities. The public landing persuades through a large editorial headline and a working study example; the workspace operates through navigation, ruled lists and compact controls; documents read through a generous paper body and a supporting margin. Preserve these surface distinctions rather than assigning one mode to the whole product.

**Key Characteristics:**

- Theme-aware forest and paper semantic RGB colors.
- Local serif display, sans-serif controls and monospaced indexing.
- Ruled structure, restrained rounded surfaces and sparse botanical emphasis.
- Continuous-line mark, lowercase serif wordmark and source-faithful study artifacts.
- Responsive workspace navigation and a distinct, calmer document reading layout.

Authority: source revision `88ec3d1783913726f852048c1e7998b68d512e71`, `frontend/src/pages/globals.css`, `frontend/tailwind.config.ts`, the copied component library and `frontend/public/brand/memoria`. Later stylesheet declarations override earlier declarations. This is a scan of the implemented port, not a proposed redesign.

## Colors

Botanical action colors sit on paper neutrals, with small material-specific accents. Frontmatter preserves source RGB notation; unprefixed color tokens are the light theme and `dark-` tokens are the corresponding overrides applied by the root dark class. Components use the same semantic CSS properties in both themes. Sidecar tonal ramps are generated inspection aids, not additional source tokens.

### Primary

- **Action / action foreground:** filled actions and their readable labels; dark theme intentionally reverses their lightness.
- **Accent / accent soft / accent dark:** pale learning emphasis, selected states, annotations, quiet links and the wordmark dot. Accent is distinct from the primary action fill.
- **Panel / panel foreground:** dark botanical panels with light content; preserve this pair rather than assuming all panels are white.
- **Focus ring:** the explicit keyboard outline, remapped in dark mode.

### Secondary

- **Memory / memory soft:** blue-gray memory material and tags.
- **Study / study soft:** green recall and completion feedback.
- **Book / book soft:** warm brown book material and retry context. These are content roles, not alternate global brands.

### Tertiary

- **Success, warning and danger:** meaning-bearing feedback and destructive actions. Keep accompanying labels and messages.
- **Diagram canvas, node, stroke, text, selection and guide:** the editing canvas and its authored objects; the guide uses its source magenta distinction.

### Neutral

- **Paper:** page ground. **Surface, surface muted and surface raised:** distinct sheets, subdued regions and overlays.
- **Ink, ink soft and ink faint:** primary content, secondary prose and metadata.
- **Line and line strong:** section rules, card edges and control outlines. Do not substitute the faint divider for the stronger input border.

**The Semantic Theme Rule.** Use the source semantic custom properties. Changing theme remaps their values; never hard-code the light action color into a dark surface.

## Typography

**Display Font:** the exact local display stack recorded in frontmatter and `--font-display`.
**Body Font:** the exact local sans-serif stack recorded in frontmatter and `--font-sans`; Tailwind adds system-ui/sans-serif fallbacks.
**Label/Mono Font:** the exact local mono stack recorded in frontmatter and `--font-mono`; Tailwind adds ui-monospace/monospace fallbacks.

The serif supplies the journal character, including deliberate italic emphasis; the sans-serif makes tools readable and the mono gives indexing a quiet technical cadence. These are source system-font stacks, without a new remote font dependency.

### Hierarchy

- **Display:** landing hero, normal weight and close tracking; preserve the italic word, drawn underline and source line breaks at matching viewports.
- **Headline:** final workspace page-heading rule, medium weight and fluid size. It supersedes the earlier display-md assignment.
- **Title:** final section-heading rule. Smaller card headings use the same serif at (1.125rem), medium weight, with snug leading.
- **Body:** the source body utility. Ordinary utility text also uses (0.875rem) and (1rem); do not force every paragraph to one size.
- **Reading:** document prose, with paragraphs capped at (68ch). General rendered Markdown uses (0.96875rem), relaxed leading and a (72ch) paragraph/list measure; Markdown paragraphs use line height (1.78).
- **Label:** shared buttons, fields and navigation. **Caption:** supporting metadata and badges.
- **Index:** source index labels and eyebrows are uppercase with the recorded tracking; section kickers use slightly tighter tracking (0.12em). These source devices are explicitly authorized.
- **Brand:** lowercase serif wordmark, with an accent-dark period beside the continuous-line mark.

**The Three Voices Rule.** Use the declared serif for headings and the wordmark, sans-serif for prose and controls, and mono for indexing and code. Preserve the source stacks rather than loading substitute display fonts.

## Layout

Keep surface-specific spatial behavior. The landing uses a centered (80rem) maximum container and fluid page gutters; its hero becomes equal columns at (1024px). The header and copy become roomier at (640px), informational navigation appears at (768px), and some compact header actions stay hidden below their source breakpoint.

The workspace header and main container cap at (1400px); inner page shells cap at (72rem). A top navigation appears at (1024px), replacing the fixed mobile dock. Below that width, reserve bottom space for the dock and its safe-area inset. The header is sticky in operating views and static in document reading views. Context indexes scroll horizontally on narrow screens and may wrap at (768px). Full search text and its shortcut appear at (1280px).

The document layout gains a supporting margin (14rem) at (1024px), separated by a gap (2rem). The margin is sticky with its own constrained scrolling. Document body padding changes from (1.25rem inline / 2rem block) to (2.5rem) at (640px). Reading paragraphs preserve their measure; tables and code scroll inside their viewport rather than widening the page. Below (640px), text inputs, textareas and selects use (16px) text.

Focus practice removes full workspace chrome, retains a compact back action and brand, and caps content at (64rem). The source spacing rhythm uses quarter-rem utilities plus the fluid page and section tokens. Normal page sections have a vertical gap (2.25rem); compact preference reduces it to (1.5rem) and shortens resource rows. Print removes navigation, reading margins and motion.

## Elevation & Depth

Depth combines flat tonal fields, single-pixel rules and a small ambient shadow vocabulary. Default cards have a barely perceptible baseline shadow. Hover-capable pointers with normal motion may lift an interactive card by (2px); this is not applied to every static panel. The landing study example deliberately uses a crisp offset paper shadow and a rotated backing sheet. Books have their own layered page/spine treatment; these source artifacts are explicitly authorized.

### Shadow Vocabulary

- **Surface:** `--elevation-surface`, the default card baseline; its exact light/dark values live in the sidecar.
- **Raised:** `--elevation-raised`, interactive hover and raised surfaces.
- **Dialog:** `--elevation-dialog`, modal separation with the native backdrop.
- **Learning example:** `6px 6px 0 rgb(var(--color-surface-muted))`, scoped to that source artifact.
- **Control:** Tailwind's small shadow (`0 1px 2px 0 rgb(0 0 0 / 0.05)`) on filled primary/danger buttons and fields.

**The Source Depth Rule.** Keep ordinary surfaces lightly raised and reserve stronger depth for dialogs, interactive hover, and the source learning example or book artifacts. Do not generalize their special shadows to every card.

## Shapes

Controls, ordinary sheets and panels use the three source corner tokens in frontmatter. Badges, account initials and progress tracks are circular or pill-shaped; most document rules and list rows remain rectilinear. Borders are thin and semantic, with a stronger outline for controls. The learning example's sheet and book spines preserve their distinct source silhouettes rather than inheriting card corners indiscriminately.

The identity is the supplied continuous-line memory mark with rounded stroke ends and its small trailing dot, beside the lowercase serif wordmark. The inline source geometry is identical to the packaged asset and uses currentColor so it follows theme. Use drawn SVG icons with their source viewboxes and stroke treatment.

## Components

### Buttons

Compact, legible tools with a shared control radius and medium-weight labels. Primary uses action/foreground; secondary uses a strong outline and accent-soft hover; outline uses a quieter muted-surface hover; ghost uses transparent ground and ink-soft; danger uses danger fill and white text. Medium controls have minimum height (44px), horizontal padding (16px), and icon gap (8px). Small controls retain (44px) minimum on mobile and become (40px) from (640px); large controls are (48px) high with (24px) inline padding; icon buttons are (44px) square.

Primary hover and active use action at (90%) and (80%) opacity. Motion-safe controls transition at (150ms ease-out) and may press to scale (0.96); static and reduced-motion controls do not scale. Loading disables the action and exposes busy state; disabled and aria-disabled use half opacity. Focus is the global visible outline (2px) with offset (2px), not shadow alone.

### Chips

Source badges are compact pills with minimum height (24px), padding (2px 10px), small medium-weight text and semantic tone pairs. They express status or material type; do not invent hover feedback for static badges. Interactive filters keep their actual selected/pressed state and source control behavior.

### Cards / Containers

Default cards use surface, a line border, the surface corner token, padding (20px) and surface elevation. Muted containers use surface-muted. Memory and book variants retain tinted outlines, but the final journal CSS removes the older gradient fills. Ruled lists and section separators remain first-class containers; avoid wrapping every section in a card.

### Inputs / Fields

Fields use a strong outline, surface background, control corners, height (40px) and horizontal padding (12px); textareas add block padding (10px). Hover strengthens the border to ink-faint, focus uses accent border plus the global focus outline, and placeholder text uses ink-faint. Disabled fields use surface-muted and a disabled cursor. Invalid fields add danger border and a faint danger ring, accompanied by the field error. Labels remain visible above fields; hints/errors sit below them.

### Navigation

Desktop top links are (56px) high with (20px) inline padding. Active state uses ink, semibold weight and a bottom action rule (3px). Context navigation uses compact rounded controls and accent-soft selection. The mobile dock uses icons plus visible labels and source active coloring; its More action opens the navigation sheet. Keep skip links and aria-current states. Account, theme and search controls retain their explicit accessible names.

### Documents, practice and overlays

Reading sheets use serif headings, sans-serif Markdown and a supporting outline/margin. Quotes use the source accent-side rule; code uses the mono stack; tables retain their own horizontal viewport. Books preserve warm light paper even when the surrounding reader follows dark theme.

Quiz answer choices use muted surfaces and the surface radius. Checked choices add action border, accent-soft ground and an inset start rule; focus-within keeps the visible outline. Feedback uses study, warning/book and neutral explanation pairs. Current question state combines fill, foreground, border and outline; progress tracks use action over line.

Native dialogs use surface-raised, line border, panel corners and dialog elevation. They return focus and contain scrolling; centered, side and full-screen variants keep their source responsive placements. Backdrop uses the botanical translucent overlay. Motion uses short enter/exit transitions; global reduced-motion and the saved reduce-motion preference suppress animations. The brand introduction is non-blocking and disappears for reduced motion or when focus enters content.

### Brand and learning example

Preserve the source mark geometry and serif wordmark spacing. The learning example remains an interactive, ruled study artifact with its four source tabs, material badge and counter. It illustrates the product and is not evidence of a persisted user document or an available external service.

## Do's and Don'ts

### Do:

- **Do** preserve the pinned source composition, forest/paper theme mappings, declared font stacks and supplied continuous-line identity.
- **Do** choose landing, workspace, reading or focus layout according to the surface; retain the source breakpoints and navigation reflow.
- **Do** retain visible keyboard focus, explicit selected states, mobile field sizing, reduced motion and print simplification.
- **Do** reuse the source semantic components, including its authorized index labels, callout rules, learning-example shadow and book geometry.
- **Do** present unavailable services and illustrative study material truthfully; copied controls do not prove a backend capability.

### Don't:

- **Don't** restore the superseded DM Serif Display/DM Sans auth-preview system or replace the requested source with a new visual direction.
- **Don't** replace the continuous-line mark with a book icon, emoji, generated image or a different wordmark.
- **Don't** flatten every surface into one project-wide density, float all content in cards or use landing headline proportions in operating controls.
- **Don't** remove source borders, index labels, system serif stacks or artifact shadows solely to satisfy a generic aesthetic rule.
- **Don't** describe AI, cloud/OAuth, collaboration, email, offline sync, revision snapshots or timed-exam enforcement as implemented services.
