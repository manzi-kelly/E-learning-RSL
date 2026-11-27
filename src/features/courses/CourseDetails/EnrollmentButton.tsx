"use client";

import { findCourse } from "../courseData";
import type { CourseStateResponse, EnrollmentState } from "../types/courseState";
import { CourseEnrollment } from "./CourseEnrollment";

/** Backwards-compatible wrapper for the classroom gate. */
export function EnrollmentButton({
  courseId,
  enrollment,
  onEnrolled,
}: {
  courseId: string;
  enrollment?: EnrollmentState;
  onEnrolled?: (state: CourseStateResponse) => void;
}) {
  const course = findCourse(courseId);
  if (!course) return null;

  return <CourseEnrollment course={course} enrollment={enrollment} onEnrolled={onEnrolled} />;
}
