/**
 * ============================================================================
 * FILE: src/pages/onboarding/OnboardingPage.jsx
 * PURPOSE:
 *   Route-level page component for the Onboarding section (OnboardingPage).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - Routing/Navigation : redirect() (via react-router-dom)
 *   - REST API / Data    : data repository/model queries backed by Spring Boot API
 * ============================================================================
 */
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { redirect } from "next/navigation";
export default async function OnboardingPage() {
    const user = await requireUser();
    const account = await prisma.user.findUnique({ where: { id: user.id }, select: { name: true, email: true, onboardingCompletedAt: true } });
    if (!account)
        return null;
    if (account.onboardingCompletedAt)
        redirect("/dashboard");
    return <OnboardingFlow initialName={account.name} email={account.email}/>;
}
