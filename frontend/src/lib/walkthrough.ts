export interface Walkthrough {
  slug: string;
  title: string;
  description: string;
  href: string;
  action: string;
  /** Whether every workflow in this guide works in this installation. */
  available: boolean;
  /** Shown above the steps to explain what is and is not available. */
  notice?: string;
  steps: { title: string; text: string }[];
}

export const walkthroughs: Walkthrough[] = [
  {
    slug: "first-note", title: "Bring your first note", description: "Start with a document or an idea you want to keep.", href: "/notes/import", action: "Import a note", available: true,
    steps: [
      { title: "Choose your source", text: "Open Notes > Import. Upload a supported file (Markdown, text, PDF, Word, PowerPoint or Memoria JSON, up to 5 MB each) or paste text." },
      { title: "Review what was extracted", text: "Check the title, headings, tables, and figures before saving. A PDF's extracted text may omit graphics, so compare it with the original." },
      { title: "Make it yours", text: "Save the note, then choose Edit. Use the formatting toolbar for headings, lists, tables, cards, and diagrams. Split view shows the source beside the rendered result." },
      { title: "Keep your changes", text: "Choose Save changes or enable auto-save in Settings. Check the saved status before leaving. Use History to restore an earlier version, and the Export menu to keep an independent copy." },
    ],
  },
  {
    slug: "study", title: "Turn material into practice", description: "Create a study guide and find out what you remember.", href: "/library", action: "Open your library", available: true,
    notice: "Generating study material with AI inside Memoria is not available. You can copy a prompt into another AI tool and paste its answer back, or write your own.",
    steps: [
      { title: "Begin with a source note", text: "Open a note and create a reviewer (study guide) from it. Choose a style that suits how you like to study." },
      { title: "Write or paste the guide", text: "Write the guide yourself, or copy the provided prompt into an external AI tool and paste the result back. Review the facts and diagrams before saving." },
      { title: "Test an idea", text: "Create a quiz from your reviewer or note. Select the question count and difficulty, then take it. Your score is saved with each attempt." },
      { title: "Return when it matters", text: "Open Practice to review flashcards and Progress to see your results. Use them to decide what needs another pass, and compare questions with your original material." },
    ],
  },
  {
    slug: "workspaces", title: "Create together in a workspace", description: "Draft several notes, build SVGs, and collaborate for three days.", href: "/notes", action: "Open your notes", available: false,
    notice: "Shared workspaces are not available in this installation yet. This guide describes how they will work. For now, create and edit notes on your own from Notes.",
    steps: [
      { title: "Name your shared desk", text: "Open Workspaces and describe what you are working on. A first note is created for you. Every workspace expires exactly 72 hours after creation; editing does not renew it." },
      { title: "Write and build visuals", text: "Add up to 20 notes using the sidebar. Use the Memoria editor's formatting tools and Split preview." },
      { title: "Invite collaborators", text: "Open People & sharing. Enter an existing Memoria account's email and grant view or edit access, then send them the workspace link. The link alone grants no access." },
      { title: "Keep everyone's edits", text: "Saved changes sync while the workspace is open. If saves overlap, Memoria preserves your draft and shows the newer version for you to review before saving." },
      { title: "Take your work with you", text: "Before the displayed deadline, export your saved notes. Expired workspaces cannot be opened or edited." },
    ],
  },
  {
    slug: "sharing", title: "Share and export confidently", description: "Choose who can see your work and keep a copy outside Memoria.", href: "/notes", action: "Open your notes", available: false,
    notice: "Sharing with other people is not available in this installation yet. Exporting your own work and managing your account are available now.",
    steps: [
      { title: "Choose your audience", text: "When sharing is available, open Share on a note to create a view-only link or invite an existing user as an editor." },
      { title: "Review permissions", text: "When sharing is available, check the people listed in the sharing dialog and remove access when it is no longer needed." },
      { title: "Export what you need", text: "Available now: open Export beside the resource actions and choose a format. Larger PDF and Word exports show progress while they are prepared. Check your browser's downloads." },
      { title: "Stay in control", text: "Available now: Settings lets you export your account data and delete your account." },
    ],
  },
];
