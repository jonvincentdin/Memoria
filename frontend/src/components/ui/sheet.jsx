/**
 * ============================================================================
 * FILE: src/components/ui/sheet.jsx
 * PURPOSE:
 *   Ui React UI component: Sheet (Sheet).
 * ============================================================================
 */
"use client";
import { Dialog } from "@/components/ui/dialog";
export function Sheet({ open, onOpenChange, title, description, children, className }) {
    return <Dialog open={open} onOpenChange={onOpenChange} title={title} description={description} placement="side" className={className}>{children}</Dialog>;
}
