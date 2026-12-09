/**
 * ============================================================================
 * FILE: src/components/quizzes/quiz-content.jsx
 * PURPOSE:
 *   Quizzes React UI component: Quiz Content (QuizAssets, QuizContent).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - React Hooks        : useContext
 *   - State Management   : shared React Context
 * ============================================================================
 */
"use client";
import { createContext, useContext } from "react";
import { MmdRenderer } from "@/components/mmd/renderer";
export const QuizAssets = createContext(undefined);
/** Keep rich quiz fields intact, including nested MMD blocks. */
export function QuizContent({ content }) {
    const resolvedAssets = useContext(QuizAssets);
    return <div className="min-w-0 break-words [&_.memora-markdown>p:first-child]:mt-0 [&_.memora-markdown>p:last-child]:mb-0"><MmdRenderer content={content} resolvedAssets={resolvedAssets}/></div>;
}
