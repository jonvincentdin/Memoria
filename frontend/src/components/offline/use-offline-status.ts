"use client";

import { useEffect, useState } from "react";
import { type OfflineStatus } from "@/lib/offline/client";
import { isLocalSession } from "@/lib/offline/local-session";

export function useConnection() {
  const [connection, setConnection] = useState({ online: true, localSession: false });
  useEffect(() => {
    const update = () => setConnection({ online: navigator.onLine, localSession: isLocalSession() });
    update();
    for (const event of ["online", "offline", "memoria:connection"]) window.addEventListener(event, update);
    return () => { for (const event of ["online", "offline", "memoria:connection"]) window.removeEventListener(event, update); };
  }, []);
  return connection;
}

export function useOfflineStatus() {
  const connection = useConnection();
  return { ...connection, status: undefined as OfflineStatus | undefined, error: "" };
}

export function refreshOfflineStatus() { window.dispatchEvent(new Event("memoria:offline-refresh")); }
