/**
 * ============================================================================
 * FILE: src/components/quizzes/quiz-wizard-launcher.jsx
 * PURPOSE:
 *   Quizzes React UI component: Quiz Wizard Launcher (QuizWizardLauncher).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - Routing/Navigation : useRouter() (via react-router-dom)
 * ============================================================================
 */
"use client";
import dynamic from "next/dynamic";
import { useRouter } from "@/components/layout/navigation-loading";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
const QuizWizard = dynamic(() => import("@/components/quizzes/quiz-wizard").then((module) => module.QuizWizard), { loading: () => <Button loading>Loading creator</Button> });
export function QuizWizardLauncher({ notes, reviewers, defaultNoteId, defaultReviewerId, initiallyOpen = false, initialMode = "existing", defaults, systemAvailable = false, }) {
    const router = useRouter();
    const requested = Boolean(defaultNoteId || defaultReviewerId) || initiallyOpen;
    if (!requested) {
        return <Button onClick={() => router.push("/quizzes?create=1")}><Plus className="h-4 w-4"/> Create quiz</Button>;
    }
    return <QuizWizard notes={notes} reviewers={reviewers} defaultNoteId={defaultNoteId} defaultReviewerId={defaultReviewerId} defaults={defaults} initiallyOpen initialMode={initialMode} systemAvailable={systemAvailable}/>;
}
