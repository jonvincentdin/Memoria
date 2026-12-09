/**
 * ============================================================================
 * FILE: src/pages/quizzes/QuizPlayPage.jsx
 * PURPOSE:
 *   Route-level page component for the Quizzes section (QuizPlayPage).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - Routing/Navigation : notFound() (via react-router-dom)
 *   - REST API / Data    : data repository/model queries backed by Spring Boot API
 * ============================================================================
 */
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { getAccessLevelForOwner } from "@/lib/permissions";
import { QuizPlayer } from "@/components/quizzes/quiz-player";
export default async function QuizPlayPage(props) {
    const params = await props.params;
    const searchParams = await props.searchParams;
    const user = await requireUser();
    const [quiz, settings] = await Promise.all([
        prisma.quiz.findUnique({ where: { id: params.id } }),
        prisma.userSettings.findUnique({ where: { userId: user.id }, select: { showExplanations: true } }),
    ]);
    if (!quiz)
        notFound();
    const access = await getAccessLevelForOwner(user.id, "QUIZ", params.id, quiz.ownerId);
    if (access === "NONE")
        notFound();
    const testMode = searchParams.mode === "review" ? "review" : "exam";
    return (<QuizPlayer quizId={quiz.id} title={quiz.title} questions={quiz.questions} testMode={testMode} quizMode={quiz.mode} timeLimitMinutes={quiz.timeLimitMinutes ?? quiz.configuration?.timeLimitMinutes ?? null} showExplanations={settings?.showExplanations ?? true}/>);
}
