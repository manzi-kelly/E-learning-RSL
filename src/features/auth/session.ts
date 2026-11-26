"use client";

import { useEffect, useState } from "react";

const SESSION_KEY = "rsl-student-session";
const SESSION_EVENT = "rsl-student-session-change";

export type StudentSession = {
  email: string;
  role: string;
  signedInAt: string;
};

function readSession(): StudentSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StudentSession>;
    if (!parsed.email || !parsed.signedInAt) return null;
    return {
      email: parsed.email,
      role: parsed.role ?? "Student",
      signedInAt: parsed.signedInAt,
    };
  } catch {
    return null;
  }
}

export function startStudentSession(email: string, role = "Student"): void {
  const session: StudentSession = {
    email,
    role,
    signedInAt: new Date().toISOString(),
  };

  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event(SESSION_EVENT));
}

/** Starts false so the server-rendered markup and the first client render match. */
export function useStudentSession(): { signedIn: boolean; session: StudentSession | null } {
  const [session, setSession] = useState<StudentSession | null>(null);

  useEffect(() => {
    const sync = () => setSession(readSession());
    sync();
    window.addEventListener(SESSION_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SESSION_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return { signedIn: session !== null, session };
}

/** Only allow internal paths from the `next` query parameter. */
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  return value;
}
