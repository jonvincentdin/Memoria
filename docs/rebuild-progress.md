# Feature implementation

> Historical milestone: this report describes the earlier independent frontend.
> The subsequent user-requested DandD UI replacement is documented in
> [frontend-port.md](frontend-port.md), which defines the current structure and scope.

Build the listed features with new TypeScript implementation, following RESOURCES.md and the established green-and-paper identity. Do not restore the previous frontend source.
Each feature is verified against the retained Spring APIs, committed and pushed separately.

| Order | Feature | Status |
| --- | --- | --- |
| 1 | Accounts: signup, login, logout, sessions and route protection | Verified |
| 2 | Dashboard and account/navigation overview | Verified |
| 3 | Notes CRUD, archive and restore | Verified |
| 4 | MD/TXT/PDF/DOCX/PPTX imports | Verified |
| 5 | Reviewers, styles and linked notes | Verified |
| 6 | Practice quiz authoring | Verified |
| 7 | Quiz taking, grading and saved results | Verified |
| 8 | Flashcard CRUD and study sessions | Verified |
| 9 | Spaced repetition and due queues | Verified |
| 10 | Flashcard progress and review history | Verified |

User administration and attempt deletion remain backend-only capabilities.
Feature 7 includes individual quiz results and a saved-attempt list on each quiz.
There is no standalone global Results page. Broader replacement-plan features
remain separate work.

Verification uses the retained Spring APIs with an isolated in-memory H2 instance.
Browser workflows cover all ten groups, including saved-state reloads, invalid
input, archive/restore, guarded deletion, quiz grading, recall ratings, due queues,
and reviewer-scoped progress/history. Responsive checks cover 1440, 900, 390 and
320 CSS pixels. PDF/DOCX/PPTX/MD extraction is exercised by backend tests; the
browser import workflow is exercised with TXT. Production deployment is not part
of this verification.

Final checks: 55 backend tests and six frontend API-client tests passed; frontend
lint, TypeScript compilation and production build passed. An independent visual
review of 33 full-page captures returned `ship` with no material fixes requested.

Legacy PRODUCT.md and DESIGN.md still describe the earlier authentication preview.
The setup READMEs, architecture guide and this report describe current behavior;
the existing design-system documents were preserved during this feature work.
