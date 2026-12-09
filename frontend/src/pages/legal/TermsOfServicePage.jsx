/**
 * ============================================================================
 * FILE: src/pages/legal/TermsOfServicePage.jsx
 * PURPOSE:
 *   Route-level page component for the Legal section (metadata, TermsOfServicePage).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - Routing/Navigation : <Link> (via react-router-dom)
 * ============================================================================
 */
import Link from "@/components/layout/navigation-link";
import { LegalPage } from "@/components/legal/legal-page";
import { LegalContact } from "@/components/legal/legal-contact";
export const metadata = {
    title: "Terms of Service | Memoria",
    description: "Terms for using Memoria accounts and study tools.",
};
const sections = [
    {
        id: "using-memoria", title: "Using Memoria",
        content: <p>These terms govern your use of Memoria, including your account and its notes, reviewers, quizzes, flashcards and diagrams. By using the service, you agree to these terms. If you do not agree, do not use it. You must be legally able to agree to these terms or have the permission of a parent or guardian where required. Our <Link href="/privacy-policy">Privacy Policy</Link> explains how information is handled.</p>,
    },
    {
        id: "account", title: "Your account",
        content: <p>Provide accurate account information and keep your password secure. You are responsible for activity you authorize through your account. Do not use another person&apos;s account. Contact us if you believe your account has been compromised.</p>,
    },
    {
        id: "content", title: "Your content",
        content: <>
      <p>You retain your rights in material you upload, import or create. You give Memoria permission to store, process and display that material as needed to provide the features you use, including saving revision history and exports.</p>
      <p>You must have the rights and permissions needed for the content you submit. Respect copyright, privacy, confidentiality, and your school or organization&apos;s rules. Do not upload another person&apos;s sensitive information without appropriate permission.</p>
    </>,
    },
    {
        id: "acceptable-use", title: "Acceptable use",
        content: <ul>
      <li>Do not use Memoria for unlawful activity, harassment, infringement, fraud, or distributing malicious content.</li>
      <li>Do not attempt unauthorized access, extract other users&apos; information, bypass access controls or usage limits, or disrupt the service.</li>
      <li>Use study tools consistently with applicable academic integrity and examination rules.</li>
    </ul>,
    },
    {
        id: "connected-services", title: "Connected services, sharing, and workspaces",
        content: <>
      <p>Optional integrations—such as Google Drive and Notion imports, AI study material generation, and email verification or password recovery—depend on installation configuration or your own API keys. Where a service is not configured on an installation, Memoria indicates that it is unavailable.</p>
      <p>When you share notes, reviewers, quizzes, or books, you are responsible for choosing appropriate permissions and revoking access when it is no longer needed. Temporary shared workspaces expire 72 hours after creation and cannot be reopened after expiry; export important notes beforehand. Guest mode is temporary and is not linked to an account.</p>
    </>,
    },
    {
        id: "study-results", title: "Study results",
        content: <p>Quiz scores, flashcard schedules and progress figures are study aids. Imported file text may contain omissions or formatting problems, so review it against your original sources. Memoria does not guarantee accuracy or a particular learning outcome, and quiz timing is not enforced as an examination control.</p>,
    },
    {
        id: "availability", title: "Availability and responsibility",
        content: <>
      <p>Memoria is provided as available. Features may change, and interruptions, errors or data loss can occur. Keep independent copies of important material.</p>
      <p>To the extent permitted by applicable law, the service is provided without warranties of uninterrupted operation, fitness for a particular purpose, or error-free results. The Memoria operator is not responsible for indirect or consequential losses caused by use of, or inability to use, the service. Nothing in these terms excludes rights or liability that cannot lawfully be excluded.</p>
    </>,
    },
    {
        id: "ending-use", title: "Ending use",
        content: <p>You may stop using Memoria at any time and delete your account from <Link href="/settings#account">Settings &gt; Account</Link>. Access may be restricted or suspended to address violations of these terms, security risks, legal obligations, or discontinuation of the service. Deletion and retention are described in the <Link href="/privacy-policy#your-choices">Privacy Policy</Link>.</p>,
    },
    {
        id: "changes", title: "Changes to these terms",
        content: <p>These terms may be updated as the service changes. The current version and its update date appear on this page. Where consent is required by law, we will request it. Otherwise, continued use after updated terms take effect means you accept them.</p>,
    },
    { id: "contact", title: "Contact", content: <LegalContact /> },
];
export default function TermsOfServicePage() {
    return <LegalPage title="Terms of service" description="The responsibilities and expectations that apply when you use Memoria to collect and study what you learn." sections={sections}/>;
}
