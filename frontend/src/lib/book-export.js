/**
 * ============================================================================
 * FILE: src/lib/book-export.js
 * PURPOSE:
 *   Shared utility/domain module for Book Export (collectionMarkdown, safeBookExportName).
 * ============================================================================
 */
import { bookContents } from "@/lib/books/contents";
import { collectionBookDocument } from "@/lib/books/document";
import { formatCorrectAnswer } from "@/lib/quiz-grading";
export function collectionMarkdown(collection) {
    const entries = bookContents(collectionBookDocument(collection));
    const items = entries.map(entry => collection.items.find(item => item.id === entry.chapter.id));
    const rows = ["# " + collection.tocTitle];
    for (const entry of entries) {
        if (entry.groupStart)
            rows.push("## " + entry.groupIndex + ". " + entry.groupTitle);
        rows.push(entry.number + " " + entry.chapter.title);
    }
    let previousSubject;
    for (const item of items) {
        const subject = collection.subjects?.find(row => row.id === item.subjectId)?.title ?? (collection.kind === "NOTEBOOK" ? "Unfiled" : undefined);
        if (subject && subject !== previousSubject)
            rows.push("# " + subject);
        previousSubject = subject;
        if (item.resourceType === "NOTE") {
            const note = collection.notes.find((entry) => entry.id === item.resourceId);
            if (note)
                rows.push(`\n# ${note.title}\n`, note.description ?? "", note.content);
        }
        else if (item.resourceType === "REVIEWER") {
            const reviewer = collection.reviewers.find((entry) => entry.id === item.resourceId);
            if (reviewer)
                rows.push(`\n# ${reviewer.title}\n`, reviewer.description ?? "", reviewer.content);
        }
        else {
            const quiz = collection.quizzes.find((entry) => entry.id === item.resourceId);
            if (!quiz)
                continue;
            const questions = quiz.questions;
            rows.push(`\n# ${quiz.title}\n`, quiz.description ?? "", "## Questions");
            questions.forEach((question, index) => rows.push(`${index + 1}. ${question.question}`));
            rows.push("\n## Answer key");
            questions.forEach((question, index) => rows.push(`**${index + 1}. Correct answer:** ${formatCorrectAnswer(question)}\n\n**Explanation:** ${question.explanation ?? "No explanation provided."}`));
        }
    }
    return rows.filter(Boolean).join("\n\n");
}
export function safeBookExportName(value) {
    return value.replace(/[^a-z0-9-_]+/gi, "-").toLowerCase() || "book";
}
