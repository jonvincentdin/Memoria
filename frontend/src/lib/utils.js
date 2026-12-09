/**
 * ============================================================================
 * FILE: src/lib/utils.js
 * PURPOSE:
 *   Shared utility/domain module for Utils (cn, formatDate, formatRelativeTime).
 * ============================================================================
 */
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...inputs) {
    return twMerge(clsx(inputs));
}
export function formatDate(date) {
    const d = typeof date === "string" ? new Date(date) : date;
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
export function formatRelativeTime(date) {
    const d = typeof date === "string" ? new Date(date) : date;
    const seconds = Math.round((Date.now() - d.getTime()) / 1000);
    if (seconds < 60)
        return "just now";
    const minutes = Math.round(seconds / 60);
    if (minutes < 60)
        return `${minutes}m ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24)
        return `${hours}h ago`;
    const days = Math.round(hours / 24);
    if (days < 7)
        return `${days}d ago`;
    return formatDate(d);
}
