import type { Metadata } from "next";
import Link from "@/components/layout/navigation-link";
import { LegalPage, type LegalSection } from "@/components/legal/legal-page";
import { LegalContact } from "@/components/legal/legal-contact";

export const metadata: Metadata = {
  title: "Privacy Policy | Memoria",
  description: "How Memoria stores and uses your account information and study material.",
};

const sections: LegalSection[] = [
  {
    id: "overview", title: "About this policy",
    content: <p>This policy explains how Memoria handles information when you use its website and study tools. Memoria helps you create notes, study guides (reviewers), quizzes, flashcards and diagrams, and review them over time. It describes only the features available in this version of the service. Features that are not available, such as Google Drive or Notion connections, AI generation, sharing and shared workspaces, do not collect or send any of your data.</p>,
  },
  {
    id: "information", title: "Information we handle",
    content: <ul>
      <li><strong>Account details:</strong> your name, email address, a password hash, account dates and your preferences. Passwords are hashed rather than stored as plain text.</li>
      <li><strong>Study material:</strong> content you create, import from a file, or save, including notes, reviewers, quizzes, flashcards, diagrams and earlier revisions of notes and reviewers.</li>
      <li><strong>Study activity:</strong> quiz attempts and scores, flashcard review progress and favorites, tags and archive status.</li>
      <li><strong>Technical information:</strong> a session cookie and security token used to keep you signed in and protect requests. Hosting services may also process operational logs.</li>
    </ul>,
  },
  {
    id: "use", title: "How information is used",
    content: <p>We use information to run your account, save and display your study material, keep earlier revisions of your notes and reviewers so you can restore them, grade quizzes, schedule flashcard reviews, track your progress, and protect the service against abuse. Your material is not sold, used for advertising, or sent to AI providers.</p>,
  },
  {
    id: "revisions", title: "Revision history",
    content: <p>When you change the title or content of a note or reviewer, Memoria saves a snapshot of the previous version. Up to 30 snapshots are kept per document, and the oldest are removed first. Snapshots are visible only to the owner and are deleted when the document or your account is deleted.</p>,
  },
  {
    id: "providers", title: "Service providers",
    content: <p>The application is served by a Java API and a PostgreSQL database operated for the Memoria project, and may be deployed on third-party hosting. These providers process the data needed to run the service. Processing may occur in countries other than your own. We do not sell your personal data. Information may be disclosed when necessary to meet legal obligations or address fraud, abuse or security issues.</p>,
  },
  {
    id: "storage", title: "Storage and security",
    content: <>
      <p>Account information and study content are stored in the application database. Access to your resources is checked on the server, so other signed-in users cannot open your notes, reviewers, quizzes, flashcards or attempts. These protections reduce risk, but no storage or transmission method is completely secure.</p>
      <p>Data remains while you use the service unless you delete it. Infrastructure logs and backups can have separate retention periods and may not disappear immediately when you delete active data.</p>
    </>,
  },
  {
    id: "your-choices", title: "Your choices and deletion",
    content: <ul>
      <li><strong>Review and correct:</strong> update your name, email and password in <Link href="/settings#account">Settings &gt; Account</Link>.</li>
      <li><strong>Remove content:</strong> delete or archive notes, reviewers, quizzes, flashcards and diagrams at any time. Deleting a note or reviewer also deletes its saved revisions.</li>
      <li><strong>Delete your account:</strong> confirm your password in Settings &gt; Account. This removes your account and the resources you own from the active database.</li>
      <li><strong>Request help:</strong> depending on your location, you may have additional rights to access, correct, delete, restrict or object to processing, or to complain to a data protection authority. Contact us to make a request; we may need to verify account ownership.</li>
    </ul>,
  },
  {
    id: "browser-storage", title: "Cookies and browser storage",
    content: <p>Memoria uses a cookie to keep you signed in and to protect requests. Browser storage remembers preferences and tools such as your theme, timer settings and walkthrough progress. You can clear these in your browser settings; doing so may sign you out or reset preferences. The application does not include advertising trackers.</p>,
  },
  {
    id: "changes", title: "Changes to this policy",
    content: <p>We will update this page and its date when practices change, for example if a currently unavailable feature is added. See also our <Link href="/terms-of-service">Terms of Service</Link>.</p>,
  },
  { id: "contact", title: "Contact", content: <LegalContact /> },
];

export default function PrivacyPolicyPage() {
  return <LegalPage title="Privacy policy" description="What Memoria handles, why it is needed, and how you stay in control of your account and study material." sections={sections} />;
}
