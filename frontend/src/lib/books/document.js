/**
 * ============================================================================
 * FILE: src/lib/books/document.js
 * PURPOSE:
 *   Shared Books utility/domain module for Document (chapterBody, quizChapterMarkdown, collectionBookDocument, bookForGroup).
 * ============================================================================
 */
import { correctAnswerMarkdown, quizOptionMarkdown } from "@/lib/quiz-content";
import { subjectOrder } from "./notebooks";
export function chapterBody(content, title) {
    const match = content.match(/^\s*#{1,2}\s+([^\n]+)\r?\n/);
    return match && match[1].trim().toLocaleLowerCase() === title.trim().toLocaleLowerCase() ? content.slice(match[0].length).trimStart() : content;
}
export function quizChapterMarkdown(questions) {
    const questionsText = questions.map((question, index) => {
        const options = question.type === "multiple_choice" || question.type === "multiple_select"
            ? question.choices.map(quizOptionMarkdown).join("\n\n")
            : question.type === "true_false" ? "□ True    □ False"
                : question.type === "matching" ? `${question.pairs.map(pair => `${pair.left}\n\nMatch: ____________________`).join("\n\n")}\n\n**Options**\n\n${question.pairs.map(pair => pair.right).sort().map(quizOptionMarkdown).join("\n\n")}`
                    : "Answer: ________________________________________";
        return `:::card{title="Question ${index + 1}" icon="\u270e"}\n${question.question}\n\n${options}\n:::`;
    });
    return [...questionsText, "## Answer key", ...questions.map((question, index) => `:::success{title="Answer ${index + 1}"}\n${correctAnswerMarkdown(question)}\n\n${question.explanation ?? "No explanation provided."}\n:::`)].join("\n\n");
}
export function collectionBookDocument(collection) {
    return {
        title: collection.title, kind: collection.kind ?? "BOOK", subtitle: collection.subtitle, description: collection.description,
        author: collection.ownerName, tocTitle: collection.tocTitle,
        chapters: subjectOrder(collection.items.filter(item => item.resourceType !== "DIAGRAM"), collection.subjects ?? []).map(item => {
            const resource = item.resourceType === "NOTE" ? collection.notes.find(row => row.id === item.resourceId)
                : item.resourceType === "REVIEWER" ? collection.reviewers.find(row => row.id === item.resourceId)
                    : collection.quizzes.find(row => row.id === item.resourceId);
            return { id: item.id, title: resource?.title ?? "Unavailable chapter", description: resource?.description, kind: item.resourceType,
                subjectId: item.subjectId,
                subjectTitle: collection.subjects?.find(subject => subject.id === item.subjectId)?.title ?? (collection.kind === "NOTEBOOK" ? "Unfiled" : undefined),
                quiz: resource && "questions" in resource ? resource.questions : undefined,
                content: resource ? "content" in resource ? chapterBody(resource.content, resource.title) : quizChapterMarkdown(resource.questions) : "This chapter is no longer available." };
        }),
    };
}
/** undefined shows the complete book; an empty ID selects only unfiled chapters. */
export function bookForGroup(book, subjectId) {
    return subjectId === undefined ? book : { ...book, chapters: book.chapters.filter(chapter => (chapter.subjectId ?? "") === subjectId) };
}
