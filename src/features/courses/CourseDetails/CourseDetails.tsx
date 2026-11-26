"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Course } from "../courseData";
import type { CourseStateResponse } from "../types/courseState";
import { CourseDescription } from "./CourseDescription";
import { CourseHero } from "./CourseHero";
import { CourseLearningOutcomes } from "./CourseLearningOutcomes";
import { CourseReviews } from "./CourseReviews";
import { CourseStats } from "./CourseStats";
import { CourseSyllabus } from "./CourseSyllabus";
import { CourseTrailer } from "./CourseTrailer";
import { EnrollmentButton } from "./EnrollmentButton";
import styles from "./CourseDetails.module.css";

export function CourseDetails({ course }: { course: Course }) {
  const [state, setState] = useState<CourseStateResponse>();

  useEffect(() => {
    const controller = new AbortController();

    fetch(`/api/courses/${course.id}/state`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() as Promise<CourseStateResponse> : Promise.reject()))
      .then(setState)
      .catch(() => {});

    return () => controller.abort();
  }, [course.id]);

  const handleState = useCallback((next: CourseStateResponse) => setState(next), []);

  const enrollment = state?.enrollment;
  const statusLabel = !enrollment
    ? "Checking enrollment…"
    : enrollment.enrolled
      ? enrollment.completedAll
        ? "Completed"
        : "Enrolled"
      : "Not enrolled";

  return (
    <div className={styles.shell}>
      <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
        <Link href="/courses">Courses</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{course.title}</span>
      </nav>

      <CourseHero course={course}>
        <EnrollmentButton courseId={course.id} enrollment={enrollment} onEnrolled={handleState} />
      </CourseHero>

      <div className={styles.pageGrid}>
        <div className={styles.main}>
          <CourseDescription course={course} />
          <CourseLearningOutcomes course={course} />
          <CourseSyllabus course={course} />
          <CourseReviews courseId={course.id} state={state} onReviewed={handleState} />
        </div>

        <aside className={styles.aside} aria-label="Course trailer and enrollment">
          <CourseTrailer course={course} />
          <section className={styles.enrollmentCard} aria-labelledby="enrollment-heading">
            <h2 id="enrollment-heading">Enrollment</h2>
            <dl>
              <div>
                <dt>Status</dt>
                <dd>{statusLabel}</dd>
              </div>
              <div>
                <dt>Progress</dt>
                <dd>{enrollment ? `${enrollment.completed} of ${enrollment.total} modules` : "—"}</dd>
              </div>
              <div>
                <dt>Assessment</dt>
                <dd>{enrollment?.assessmentCompleted ? "Attempt recorded" : "Not started"}</dd>
              </div>
              <div>
                <dt>Materials</dt>
                <dd>{enrollment?.enrolled ? "Available in your student dashboard" : "Locked until enrolled"}</dd>
              </div>
            </dl>
            <p>
              {enrollment?.enrolled
                ? "Continue Learning opens this lesson in your student dashboard."
                : "Open the course details before enrolling. Protected lesson materials unlock after enrollment."}
            </p>
          </section>
          <CourseStats state={state} />
        </aside>
      </div>
    </div>
  );
}
