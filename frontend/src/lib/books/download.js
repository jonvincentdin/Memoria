/**
 * ============================================================================
 * FILE: src/lib/books/download.js
 * PURPOSE:
 *   Shared Books utility/domain module for Download (downloadBook).
 * ============================================================================
 */
import { renderBook } from "@/lib/books/render";
import { prepareEditablePages, createEditablePagesWord, createEditablePagesPdf } from "@/lib/export/editable-pages";
import { downloadBlob } from "@/lib/word-export";
export async function downloadBook(book, format, onProgress) {
    const rendered = await renderBook(book);
    try {
        const pages = await prepareEditablePages(rendered.pages, onProgress);
        const word = await createEditablePagesWord(book.title, pages, book.author);
        onProgress?.({ phase: "creating", message: "Creating your document?" });
        const blob = format === "docx" ? word : await createEditablePagesPdf(book.title, pages, word);
        await downloadBlob(blob, book.title, format);
    }
    finally {
        rendered.cleanup();
    }
}
