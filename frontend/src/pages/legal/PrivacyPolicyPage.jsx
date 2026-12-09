/**
 * ============================================================================
 * FILE: src/pages/legal/PrivacyPolicyPage.jsx
 * PURPOSE:
 *   Route-level page component for the Legal section (metadata, PrivacyPolicyPage).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - Routing/Navigation : <Link> (via react-router-dom)
 * ============================================================================
 */
import Link from "@/components/layout/navigation-link";
import { LegalPage } from "@/components/legal/legal-page";
import { LegalContact } from "@/components/legal/legal-contact";
export const metadata = {
    title: "Privacy Policy | Memoria",
    description: "How Memoria stores and uses your account information and study material.",
};
const sections = [
    {
        id: "overview", title: "About this policy",
        content: <p>This policy explains how Memoria handles information when you use its website and study tools. Memoria helps you create notes, study guides (reviewers), quizzes, flashcards, diagrams and published books, collaborate in temporary shared workspaces, share resources, receive notifications, and study offline or in guest mode. Optional connected services—such as Google Drive or Notion imports, AI generation, and email verification—only handle your data when configured on the installation and used by you.</p>,
    },
    {
        id: "information", title: "Information we handle",
        content: <ul>
      <li><strong>Account details:</strong> your name, email address, a password hash, account dates, verification status and your preferences. Passwords are hashed rather than stored as plain text, and email verification or password reset tokens are stored only as short-lived SHA-256 hashes.</li>
      <li><strong>Study material:</strong> content you create, import from a file or connected source, or save, including notes, reviewers, quizzes, flashcards, diagrams, books and earlier revisions of notes and reviewers.</li>
      <li><strong>Study activity:</strong> quiz attempts and scores, flashcard review progress, notifications, favorites, tags and archive status.</li>
      <li><strong>Collaboration and sharing:</strong> shared resource permissions, share links, and notes or memberships in temporary 72-hour shared workspaces.</li>
      <li><strong>Optional integrations and AI keys:</strong> if you connect Google Drive (scoped to files you select) or Notion, or save your own OpenAI, Anthropic or Gemini API key, credentials are stored encrypted on the server (AES-256-GCM) and only a short hint is shown back to you.</li>
      <li><strong>Guest mode and technical information:</strong> guest mode lets you try extraction and study tools without an account; uploaded guest files are processed for text extraction without being saved to an account. Signed-in sessions use a session cookie and CSRF security token. Hosting services may also process operational logs.</li>
    </ul>,
    },
    {
        id: "use", title: "How information is used",
        content: <p>We use information to run your account, save and display your study material, keep earlier revisions of your notes and reviewers so you can restore them, grade quizzes, schedule flashcard reviews, deliver sharing notifications, sync temporary shared workspaces, and protect the service against abuse. Material is sent to an AI provider only when you explicitly request AI generation using the shared AI key or your own saved API key. Your material is never sold or used for advertising.</p>,
    },
    {
        id: "revisions", title: "Revision history",
        content: <p>When you change the title or content of a note or reviewer, Memoria saves a snapshot of the previous version. Up to 30 snapshots are kept per document, and the oldest are removed first. Snapshots are visible only to authorized users and are deleted when the document or your account is deleted.</p>,
    },
    {
        id: "providers", title: "Service providers",
        content: <p>The application is served by a Java Spring Boot API and a PostgreSQL database operated for the Memoria project, and may be deployed on third-party hosting. When you choose to use optional integrations, requests are sent to the third-party provider you selected (such as Google Drive, Notion, OpenAI, Anthropic, Gemini, or the configured mail server). Processing may occur in countries other than your own. We do not sell your personal data. Information may be disclosed when necessary to meet legal obligations or address fraud, abuse or security issues.</p>,
    },
    {
        id: "storage", title: "Storage and security",
        content: <>
      <p>Account information and study content are stored in the application database. Access to your resources is checked on the server, so other signed-in users can open only the items you explicitly share with them or collaborate on in a shared workspace. Temporary shared workspaces expire 72 hours after creation. These protections reduce risk, but no storage or transmission method is completely secure.</p>
      <p>Data remains while you use the service unless you delete it. Infrastructure logs and backups can have separate retention periods and may not disappear immediately when you delete active data.</p>
    </>,
    },
    {
        id: "your-choices", title: "Your choices and deletion",
        content: <ul>
      <li><strong>Review and correct:</strong> update your name, email, password, connected accounts and saved AI keys in <Link href="/settings#account">Settings</Link>.</li>
      <li><strong>Remove content:</strong> delete or archive notes, reviewers, quizzes, flashcards and diagrams at any time, or revoke sharing and workspace access. Deleting a note or reviewer also deletes its saved revisions.</li>
      <li><strong>Delete your account:</strong> confirm your password in Settings &gt; Account. This removes your account, saved API keys, connected integrations, owned workspaces and memberships, shares, and owned resources from the active database.</li>
      <li><strong>Request help:</strong> depending on your location, you may have additional rights to access, correct, delete, restrict or object to processing, or to complain to a data protection authority. Contact us to make a request; we may need to verify account ownership.</li>
    </ul>,
    },
    {
        id: "browser-storage", title: "Cookies and browser storage",
        content: <p>Memoria uses a cookie to keep you signed in and to protect requests. Browser storage remembers preferences and tools such as your theme, timer settings, guest drafts and walkthrough progress. If you enable offline access in Settings, Memoria caches the app shell and stores encrypted local copies (AES-GCM with a PBKDF2-derived passphrase) in your browser so you can study offline; you can lock or remove this offline copy in Settings or clear browser storage at any time. The application does not include advertising trackers.</p>,
    },
    {
        id: "changes", title: "Changes to this policy",
        content: <p>We will update this page and its date when practices change. See also our <Link href="/terms-of-service">Terms of Service</Link>.</p>,
    },
    { id: "contact", title: "Contact", content: <LegalContact /> },
];
export default function PrivacyPolicyPage() {
    return <LegalPage title="Privacy policy" description="What Memoria handles, why it is needed, and how you stay in control of your account and study material." sections={sections}/>;
}
