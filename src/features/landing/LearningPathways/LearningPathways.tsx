"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { learnerHeaders } from "@/src/features/auth/session";
import { CourseCard, type CourseEnrollmentView } from "../../courses/CourseCard/CourseCard";
import { courses } from "../../courses/courseData";
import type { CourseStateResponse, CourseStats, EnrollmentState } from "../../courses/types/courseState";
import layout from "../Editorial.module.css";
import SectionMotion from "../SectionMotion";
import styles from "./LearningPathways.module.css";

const coreCourses = courses.filter((course) => course.level !== "Specialized");

type CourseStateInfo = {
  enrollment?: EnrollmentState;
  stats?: CourseStats;
};

function personalEnrollmentStatus(
  enrollment: EnrollmentState | undefined,
  loaded: boolean,
): CourseEnrollmentView | undefined {
  if (!loaded || !enrollment?.enrolled) return undefined;
  if (enrollment.completedAll) return { label: "Completed", tone: "complete" };
  return { label: "Enrolled", tone: "active" };
}

export default function LearningPathways() {
  const [stateById, setStateById] = useState<Record<string, CourseStateInfo | undefined>>({});
  const [stateLoaded, setStateLoaded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    void Promise.all(
      coreCourses.map(async (course) => {
        try {
          const response = await fetch(`/api/courses/${course.id}/state`, {
            signal: controller.signal,
            headers: learnerHeaders(),
          });
          if (!response.ok) return [course.id, undefined] as const;

          const payload = (await response.json()) as CourseStateResponse;
          return [course.id, { enrollment: payload.enrollment, stats: payload.stats }] as const;
        } catch {
          return [course.id, undefined] as const;
        }
      }),
    ).then((entries) => {
      if (!active) return;
      setStateById(Object.fromEntries(entries));
      setStateLoaded(true);
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  function enrollmentCountFor(courseId: string): number | null | undefined {
    if (!stateLoaded) return undefined;
    return stateById[courseId]?.stats?.enrolledLearners ?? null;
  }

  return (
    <section id="courses" tabIndex={-1} aria-labelledby="courses-title" className={layout.section}>
      <div className={layout.inner}>
        <div className={styles.introRow}>
          <div>
            <p className={layout.kicker}>Learning pathways</p>
            <h2 id="courses-title" className={layout.heading}>Find your starting point.</h2>
          </div>
          <div className={styles.introAside}>
            <p className={styles.intro}>
              Choose a course that matches your level and start learning Rwanda Sign Language at your own pace.
            </p>
            <Link className={styles.allLink} href="/courses">
              View all courses <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>

        <SectionMotion>
          <ul className={styles.previewGrid} role="list">
            {coreCourses.map((course) => (
              <li key={course.id} className={styles.previewItem} data-section-reveal>
                <CourseCard
                  course={course}
                  enrollmentCount={enrollmentCountFor(course.id)}
                  personalStatus={personalEnrollmentStatus(stateById[course.id]?.enrollment, stateLoaded)}
                />
              </li>
            ))}
          </ul>
        </SectionMotion>
      </div>
    </section>
  );
}