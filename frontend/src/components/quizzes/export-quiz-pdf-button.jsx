"use client";
import { downloadFromApi } from "@/integration/download";
import { ExportMenu } from "@/components/exports/export-menu";
export function ExportQuizPdfButton({ quizId, title, questions, author, mode }) {
    async function handleExport(format) {
        if (format === "pdf") {
            const { exportQuizToPdf } = await import("@/lib/pdf-export");
            await exportQuizToPdf(title, questions, { author, mode });
            return;
        }
        if (format === "docx") {
            const { exportQuizToWord } = await import("@/lib/word-export");
            await exportQuizToWord(title, questions, { author, mode });
            return;
        }
        await downloadFromApi(`/api/quizzes/export?id=${quizId}&format=${format}`);
    }
    return <ExportMenu options={[{ value: "pdf", label: "PDF document" }, { value: "docx", label: "Word document" }, { value: "json", label: "Memoria JSON" }, { value: "txt", label: "Plain text" }]} onExport={handleExport}/>;
}
