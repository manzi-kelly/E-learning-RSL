"use client";

import { useCallback, useEffect, useState } from "react";
import type { StudentCourseRecord } from "./types/student";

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
      const response = await fetch("/api/student/courses");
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
  }, [refresh]);

  return { records, loading, error, refresh };
}

export const percent = (completed: number, total: number) =>
  total > 0 ? Math.round((completed / total) * 100) : 0;
