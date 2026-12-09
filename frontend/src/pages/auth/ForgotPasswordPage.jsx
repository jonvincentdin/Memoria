/**
 * ============================================================================
 * FILE: src/pages/auth/ForgotPasswordPage.jsx
 * PURPOSE:
 *   Route-level page component for the Auth section (ForgotPasswordPage).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - React Hooks        : useState, useEffect
 *   - State Management   : local component state (`useState`)
 *   - Routing/Navigation : <Link> (via react-router-dom)
 *   - REST API / Data    : REST endpoints (/api/auth/email-status, /api/auth/forgot-password)
 * ============================================================================
 */
"use client";
import { useEffect, useState } from "react";
import Link from "@/components/layout/navigation-link";
import { AuthFrame } from "@/components/auth/auth-frame";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState(null);
    const [available, setAvailable] = useState(null);
    useEffect(() => {
        fetch("/api/auth/email-status").then((response) => response.json()).then((data) => setAvailable(Boolean(data?.configured))).catch(() => setAvailable(true));
    }, []);
    async function submit(event) {
        event.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const response = await fetch("/api/auth/forgot-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
            const data = await response.json().catch(() => null);
            if (!response.ok)
                throw new Error(data?.error ?? "Couldn't request a reset link.");
            setSent(true);
        }
        catch (caught) {
            setError(caught instanceof Error ? caught.message : "Couldn't reach the server.");
        }
        finally {
            setLoading(false);
        }
    }
    return <AuthFrame title="Reset your password" description="We'll email a secure, one-time reset link.">
    {available === false ? <p role="status" className="text-sm text-ink-soft">Password reset emails aren&apos;t set up on this Memoria installation yet, so we can&apos;t send a link. Ask the administrator to configure email delivery, or sign in and change your password from Settings if you still know it.</p> : sent ? <p className="text-sm text-success">If an account exists for that email, a reset link is on its way.</p> : <form onSubmit={submit} className="space-y-4"><div><Label htmlFor="email">Email</Label><Input id="email" name="email" autoComplete="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required/></div>{error && <p role="alert" className="text-sm text-danger">{error}</p>}<Button className="w-full" type="submit" loading={loading}>Send reset link</Button></form>}
    <Link href="/login" className="mt-5 block text-center text-sm text-ink-soft hover:underline">Back to sign in</Link>
  </AuthFrame>;
}
