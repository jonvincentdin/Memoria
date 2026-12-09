/**
 * ============================================================================
 * FILE: src/compat/models.js
 * PURPOSE:
 *   Compatibility adapter module for Models (AccountTokenType, IntegrationProvider, AiProvider, Appearance, NoteSourceType, ReviewerStyle), bridging framework imports to React + Vite.
 * ============================================================================
 */
// UI model contracts derived from the pinned upstream schema. No Prisma runtime or database client.
export const AccountTokenType = { "EMAIL_VERIFICATION": "EMAIL_VERIFICATION", "PASSWORD_RESET": "PASSWORD_RESET" };
export const IntegrationProvider = { "GOOGLE": "GOOGLE", "NOTION": "NOTION" };
export const AiProvider = { "OPENAI": "OPENAI", "ANTHROPIC": "ANTHROPIC", "GEMINI": "GEMINI" };
export const Appearance = { "LIGHT": "LIGHT", "DARK": "DARK", "SYSTEM": "SYSTEM" };
export const NoteSourceType = { "PDF": "PDF", "MARKDOWN": "MARKDOWN", "TXT": "TXT", "DOCX": "DOCX", "PPTX": "PPTX", "GOOGLE_DOCS": "GOOGLE_DOCS", "NOTION": "NOTION", "MANUAL": "MANUAL" };
export const ReviewerStyle = { "COMPLETE": "COMPLETE", "QUICK": "QUICK", "EXAM": "EXAM", "CONCEPT": "CONCEPT", "DEFINITION": "DEFINITION", "COMPARISON": "COMPARISON", "CUSTOM": "CUSTOM" };
export const QuizMode = { "QUIZ": "QUIZ", "PRACTICE_EXAM": "PRACTICE_EXAM", "MOCK_EXAM": "MOCK_EXAM", "TIMED_EXAM": "TIMED_EXAM", "MASTERY_TEST": "MASTERY_TEST" };
export const Difficulty = { "EASY": "EASY", "NORMAL": "NORMAL", "HARD": "HARD", "MIXED": "MIXED" };
export const TestMode = { "REVIEW": "REVIEW", "EXAM": "EXAM" };
export const AttemptStatus = { "IN_PROGRESS": "IN_PROGRESS", "COMPLETED": "COMPLETED", "EXPIRED": "EXPIRED" };
export const ResourceType = { "NOTE": "NOTE", "REVIEWER": "REVIEWER", "QUIZ": "QUIZ", "DIAGRAM": "DIAGRAM" };
export const MediaKind = { "UPLOADED": "UPLOADED" };
export const Permission = { "VIEW": "VIEW", "EDIT": "EDIT", "OWNER": "OWNER" };
export var Prisma;
(function (Prisma) {
    Prisma.TransactionIsolationLevel = { Serializable: "Serializable" };
    class PrismaClientKnownRequestError extends Error {
        code = "";
    }
    Prisma.PrismaClientKnownRequestError = PrismaClientKnownRequestError;
    ;
    Prisma.sql = (parts, ...args) => ({ parts, args });
})(Prisma || (Prisma = {}));
