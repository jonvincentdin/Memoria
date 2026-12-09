/**
 * ============================================================================
 * FILE: src/components/ui/password-input.jsx
 * PURPOSE:
 *   Ui React UI component: Password Input (PasswordInput).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - React Hooks        : useState
 *   - State Management   : local component state (`useState`)
 * ============================================================================
 */
"use client";
import { forwardRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
export const PasswordInput = forwardRef(({ className, ...props }, ref) => {
    const [visible, setVisible] = useState(false);
    return (<div className="relative">
        <Input ref={ref} type={visible ? "text" : "password"} autoCapitalize="none" spellCheck={false} className={cn("pr-10", className)} {...props}/>
        <button type="button" onClick={() => setVisible((current) => !current)} onMouseDown={(event) => event.preventDefault()} aria-label={visible ? "Hide password" : "Show password"} title={visible ? "Hide password" : "Show password"} className="absolute right-0 top-0 inline-flex h-10 w-10 items-center justify-center text-ink-faint transition-colors hover:text-ink focus-visible:text-ink">
          {visible ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}
        </button>
      </div>);
});
PasswordInput.displayName = "PasswordInput";
