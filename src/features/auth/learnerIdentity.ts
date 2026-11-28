/**
 * Learner identity for the preview store.
 *
 * The existing app authenticates in the browser (localStorage) and the course
 * store used to hard-code a single demo learner. Sending the signed-in email
 * as a request header lets the same store keep independent progress for each
 * student without adding a new authentication system. Requests without the
 * header keep using the seeded demo learner, so existing API clients still
 * behave exactly as before.
 */
export const LEARNER_HEADER = "x-rsl-learner";
export const DEMO_STUDENT_EMAIL = "student@rsl.test";
export const DEMO_LEARNER_ID = "sample-student-02";

/** Stable, bounded store key derived from a session email. */
export function learnerIdForEmail(email: string | null | undefined): string | null {
  const clean = email?.trim().toLocaleLowerCase();
  if (!clean) return null;
  if (clean === DEMO_STUDENT_EMAIL) return DEMO_LEARNER_ID;

  const safe = clean.replace(/[^a-z0-9@._+-]/g, "_").slice(0, 160);
  return `email:${safe}`;
}

/** Server-side resolver shared by every course API route. */
export function learnerIdFromRequest(request: Request): string {
  return learnerIdForEmail(request.headers.get(LEARNER_HEADER)) ?? DEMO_LEARNER_ID;
}
