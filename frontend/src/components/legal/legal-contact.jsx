/**
 * ============================================================================
 * FILE: src/components/legal/legal-contact.jsx
 * PURPOSE:
 *   Legal React UI component: Legal Contact (LegalContact).
 * ============================================================================
 */
export function LegalContact() {
    const email = import.meta.env.VITE_SUPPORT_EMAIL?.trim();
    return email ? (<p>For support, privacy questions, or requests about your personal data, contact the Memoria operator at <a href={`mailto:${email}`}>{email}</a>. Include the email associated with your account, but never send your password.</p>) : (<p>For support or privacy requests, contact the Memoria project team through the course or project channel you were given access with. You can also update your profile or delete your account in Settings &gt; Account.</p>);
}
