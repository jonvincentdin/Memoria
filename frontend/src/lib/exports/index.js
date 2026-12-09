/**
 * ============================================================================
 * FILE: src/lib/exports/index.js
 * PURPOSE:
 *   Shared Exports utility/domain module for Index (exportNoteAsJson, exportReviewerAsJson, exportQuizAsJson, exportQuizAsTxt).
 * ============================================================================
 */
/** Versioned JSON export of a note, re-importable into Memora. Takes the already-decompressed Note shape from lib/notes-repo. */
export function exportNoteAsJson(note) {
    return {
        format: "memoria-note-export",
        version: "1",
        title: note.title,
        description: note.description ?? undefined,
        content: note.content,
    };
}
/** Versioned JSON export of a reviewer, re-importable into Memora. Takes the already-decompressed Reviewer shape from lib/reviewers-repo. */
export function exportReviewerAsJson(reviewer) {
    return {
        format: "memoria-reviewer-export",
        version: "1",
        title: reviewer.title,
        description: reviewer.description ?? undefined,
        style: reviewer.style,
        content: reviewer.content,
    };
}
export function exportQuizAsJson(quiz) {
    return {
        format: "memoria-quiz-v1",
        version: "1",
        title: quiz.title,
        description: quiz.description ?? undefined,
        mode: quiz.mode,
        settings: quiz.configuration,
        questions: quiz.questions,
    };
}
export function exportQuizAsTxt(quiz) {
    const questions = quiz.questions;
    const body = questions
        .map((q, i) => `${i + 1}. ${q.question}${q.explanation ? `\n   Explanation: ${q.explanation}` : ""}`)
        .join("\n\n");
    return `${quiz.title}\n${"=".repeat(40)}\n\n${body}\n`;
}
