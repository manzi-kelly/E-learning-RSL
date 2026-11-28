"use client";

import { useCallback, useEffect, useState } from "react";
import { learnerHeaders, SESSION_EVENT } from "@/src/features/auth/session";
import type { EnrollmentState } from "@/src/features/courses/types/courseState";
import type { StudentCourseRecord } from "./types/student";

export const COURSE_PROGRESS_EVENT = "rsl-course-progress";

export function notifyCourseProgress(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(COURSE_PROGRESS_EVENT));
}

type StudentRecordsState = {
  records: StudentCourseRecord[];
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
};

/** Reads the live enrollment store so dashboard pages stay in sync after enrolling. */
export function useStudentRecords(): StudentRecordsState {
  const [records, setRecords] = useState<StudentCourseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/student/courses", { headers: learnerHeaders() });
      if (!response.ok) throw new Error("Could not load your courses");
      const payload = (await response.json()) as { records: StudentCourseRecord[] };
      setRecords(payload.records);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load your courses");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(refresh);

    // Progress is per learner, so a different session must load different data.
    const syncSession = () => void refresh();
    window.addEventListener(SESSION_EVENT, syncSession);
    window.addEventListener("storage", syncSession);
    window.addEventListener(COURSE_PROGRESS_EVENT, syncSession);
    return () => {
      window.removeEventListener(SESSION_EVENT, syncSession);
      window.removeEventListener("storage", syncSession);
      window.removeEventListener(COURSE_PROGRESS_EVENT, syncSession);
    };
  }, [refresh]);

  return { records, loading, error, refresh };
}

export const percent = (completed: number, total: number) =>
  total > 0 ? Math.round((completed / total) * 100) : 0;

/** The single progress calculation used by every student view. */
export function progressPercent(enrollment: Pick<EnrollmentState, "completedActivities" | "totalActivities">) {
  return percent(enrollment.completedActivities, enrollment.totalActivities);
}

export function isCourseCompleted(enrollment: EnrollmentState): boolean {
  return enrollment.totalActivities > 0 && enrollment.completedActivities >= enrollment.totalActivities;
}

/** Activity the learner should see when resuming a course. */
export function resumeActivityId(enrollment: EnrollmentState, activityIds: readonly string[]): string | null {
  const completed = new Set(enrollment.completedActivityIds);
  if (enrollment.lastActivity && activityIds.includes(enrollment.lastActivity) && !completed.has(enrollment.lastActivity)) {
    return enrollment.lastActivity;
  }
  return firstIncompleteActivityId(enrollment, activityIds) ?? activityIds[0] ?? null;
}

/** First unfinished activity in course order, used when a course is opened. */
export function firstIncompleteActivityId(
  enrollment: Pick<EnrollmentState, "completedActivityIds">,
  activityIds: readonly string[],
): string | null {
  const completed = new Set(enrollment.completedActivityIds);
  return activityIds.find((id) => !completed.has(id)) ?? null;
}
