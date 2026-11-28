"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { learnerHeaders, useStudentSession } from "@/src/features/auth/session";
import type { Course } from "../courseData";
import type { CourseStateResponse, EnrollmentState } from "../types/courseState";
import styles from "./CourseDetails.module.css";

export function CourseEnrollment({
  course,
  enrollment,
  onEnrolled,
}: {
  course: Course;
  enrollment?: EnrollmentState;
  onEnrolled?: (state: CourseStateResponse) => void;
}) {
  const router = useRouter();
  const { signedIn } = useStudentSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const courseHref = `/courses/${encodeURIComponent(course.id)}`;
  const classroomHref = `/learn/${encodeURIComponent(course.id)}`;

  async function enroll() {
    setPending(true);
    setError("");

    try {
      const response = await fetch(`/api/courses/${encodeURIComponent(course.id)}/enrollment`, {
        method: "POST",
        headers: learnerHeaders({ "content-type": "application/json" }),
        body: "{}",
      });
      const payload = (await response.json()) as CourseStateResponse & {
        error?: string;
        state?: CourseStateResponse;
      };
      if (!response.ok || !payload.state) throw new Error(payload.error ?? "Enrollment could not be confirmed");

      onEnrolled?.(payload.state);
      router.push(classroomHref);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Enrollment could not be confirmed");
      setPending(false);
    }
  }

  if (!signedIn) {
    return (
      <div className={styles.enrollment}>
        <Link className={styles.primaryLink} href={`/auth?next=${encodeURIComponent(courseHref)}`}>
          Sign in to continue <span aria-hidden="true">↗</span>
        </Link>
        <p className={styles.enrollmentNote}>Sign in to enrol, track progress and join this course.</p>
      </div>
    );
  }

  if (!enrollment) {
    return (
      <div className={styles.enrollment}>
        <button className={styles.primaryButton} type="button" disabled>
          Checking enrollment…
        </button>
      </div>
    );
  }

  if (enrollment.enrolled) {
    return (
      <div className={styles.enrollment}>
        {enrollment.completedAll && (
          <span className={styles.statusBadge} role="status">Completed</span>
        )}
        <Link className={styles.primaryLink} href={classroomHref}>
          {enrollment.completedAll ? "Review course" : "Continue Learning"}{" "}
          <span aria-hidden="true">↗</span>
        </Link>
        <p className={styles.enrollmentNote}>
          Opens <strong>{course.title}</strong> in the learning view · {enrollment.completedActivities} of{" "}
          {enrollment.totalActivities} activities complete.
        </p>
      </div>
    );
  }

  if (course.price) {
    return (
      <div className={styles.enrollment}>
        <span className={styles.statusBadge} data-tone="neutral" role="status">
          {course.price}
        </span>
        <button className={styles.primaryButton} type="button" disabled>
          Payment setup pending
        </button>
        <p className={styles.enrollmentNote}>
          Payment processing is not connected in this preview. No payment details are collected.
        </p>
      </div>
    );
  }

  return (
    <div className={styles.enrollment}>
      <button className={styles.primaryButton} type="button" onClick={enroll} disabled={pending}>
        {pending ? "Enrolling…" : "Enroll now"} {!pending && <span aria-hidden="true">↗</span>}
      </button>
      <p className={styles.enrollmentNote}>Free course · opens the lessons after enrollment.</p>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
  );
}
