/**
 * ============================================================================
 * FILE: src/lib/walkthrough.js
 * PURPOSE:
 *   Shared utility/domain module for Walkthrough (walkthroughs).
 * ============================================================================
 */
export const walkthroughs = [
    {
        slug: "first-note", title: "Bring your first note", description: "Start with a document or an idea you want to keep.", href: "/notes/import", action: "Import a note", available: true,
        steps: [
            { title: "Choose your source", text: "Open Notes > Import. Upload a supported file (Markdown, text, PDF, Word, PowerPoint or Memoria JSON, up to 5 MB each), paste text, or import from connected Google Drive or Notion accounts when configured in Settings." },
            { title: "Review what was extracted", text: "Check the title, headings, tables, and figures before saving. A PDF's extracted text may omit graphics, so compare it with the original." },
            { title: "Make it yours", text: "Save the note, then choose Edit. Use the formatting toolbar for headings, lists, tables, cards, and diagrams. Split view shows the source beside the rendered result." },
            { title: "Keep your changes", text: "Choose Save changes or enable auto-save in Settings. Check the saved status before leaving. Use History to restore an earlier version, and the Export menu to keep an independent copy." },
        ],
    },
    {
        slug: "study", title: "Turn material into practice", description: "Create a study guide and find out what you remember.", href: "/library", action: "Open your library", available: true,
        notice: "Generate study guides and quizzes with Memoria's shared AI key (when configured), your own OpenAI, Anthropic, or Gemini API key saved in Settings, or by copying a prompt into an external AI tool and pasting the result back.",
        steps: [
            { title: "Begin with a source note", text: "Open a note and create a reviewer (study guide) from it. Choose a style that suits how you like to study." },
            { title: "Generate, write, or paste the guide", text: "Generate directly with a configured AI provider, write the guide yourself, or copy the provided prompt into an external AI tool and paste the result back. Review the facts and diagrams before saving." },
            { title: "Test an idea", text: "Create a quiz or exam from your reviewer or note. Select the mode, question count, and difficulty, then take it. Your score and explanations are saved with each attempt." },
            { title: "Return when it matters", text: "Open Practice to review spaced-repetition flashcards and Progress to see your results. Use them to decide what needs another pass, and compare questions with your original material." },
        ],
    },
    {
        slug: "workspaces", title: "Create together in a workspace", description: "Draft several notes, build SVGs, and collaborate for three days.", href: "/workspaces", action: "Open workspaces", available: true,
        notice: "Shared workspaces expire 72 hours after creation and hold up to 20 notes. Export any saved notes you want to keep before the deadline.",
        steps: [
            { title: "Name your shared desk", text: "Open Workspaces and describe what you are working on. A first note is created for you. Every workspace expires exactly 72 hours after creation; editing does not renew it." },
            { title: "Write and build visuals", text: "Add up to 20 notes using the sidebar. Use the Memoria editor's formatting tools and Split preview." },
            { title: "Invite collaborators", text: "Open People & sharing. Enter an existing Memoria account's email and grant view or edit access, then send them the workspace link. The link alone grants no access." },
            { title: "Keep everyone's edits", text: "Saved changes sync while the workspace is open. If saves overlap, Memoria preserves your draft and shows the newer version for you to review before saving." },
            { title: "Take your work with you", text: "Before the displayed deadline, export your saved notes. Expired workspaces cannot be opened or edited." },
        ],
    },
    {
        slug: "sharing", title: "Share and export confidently", description: "Choose who can see your work and keep a copy outside Memoria.", href: "/shared", action: "Open shared items", available: true,
        steps: [
            { title: "Choose your audience", text: "Open Share on a note, reviewer, quiz, or book to create a view-only link or invite an existing Memoria user with view or edit access." },
            { title: "Review permissions", text: "Check the people listed in the sharing dialog or your Shared page and remove access whenever it is no longer needed." },
            { title: "Export what you need", text: "Open Export beside the resource actions and choose a format (PDF, Word, Markdown, or JSON). Larger PDF and Word exports show progress while they are prepared." },
            { title: "Stay in control", text: "Settings lets you export your account data, manage connected accounts and API keys, configure offline access, and delete your account." },
        ],
    },
];
