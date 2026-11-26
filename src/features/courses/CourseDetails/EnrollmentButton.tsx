"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useStudentSession } from "@/src/features/auth/session";
import type { CourseId } from "../courseData";
import type { CourseStateResponse, EnrollmentState } from "../types/courseState";
import styles from "./EnrollmentButton.module.css";

export function EnrollmentButton({
  courseId,
  enrollment,
  onEnrolled,
}: {
  courseId: CourseId;
  enrollment?: EnrollmentState;
  onEnrolled?: (state: CourseStateResponse) => void;
}) {
  const router = useRouter();
  const { signedIn } = useStudentSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function enroll() {
    setPending(true);
    setError("");

    try {
      const response = await fetch(`/api/courses/${courseId}/enrollment`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      const payload = (await response.json()) as CourseStateResponse & { error?: string; state?: CourseStateResponse };

      if (!response.ok || !payload.state) {
        throw new Error(payload.error ?? "Enrollment could not be confirmed");
      }

      onEnrolled?.(payload.state);
      router.push(`/student?course=${courseId}`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Enrollment could not be confirmed");
      setPending(false);
    }
  }

  if (!signedIn) {
    return (
      <div className={styles.wrapper}>
        <Link className={styles.primary} href={`/auth?next=${encodeURIComponent(`/courses/${courseId}`)}`}>
          Sign In to Enroll <span aria-hidden="true">↗</span>
        </Link>
        <p className={styles.confirmed} role="status">
          Create an account or sign in to start this course.
        </p>
      </div>
    );
  }

  if (enrollment?.enrolled) {
    return (
      <div className={styles.wrapper}>
        <Link className={styles.primary} href={`/student?course=${courseId}`}>
          Continue Learning <span aria-hidden="true">↗</span>
        </Link>
        <p className={styles.confirmed} role="status">
          Enrolled · {enrollment.completed} of {enrollment.total} modules complete · Opens in your student dashboard
        </p>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={styles.primary}
        onClick={enroll}
        disabled={pending || !enrollment}
      >
        {!enrollment ? "Checking enrollment…" : pending ? "Enrolling…" : "Enroll now"}
        {enrollment && !pending && <span aria-hidden="true">↗</span>}
      </button>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
  );
}
