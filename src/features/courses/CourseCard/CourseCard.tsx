"use client";

import Image from "next/image";
import Link from "next/link";
import type { Course } from "../courseData";
import styles from "./CourseCard.module.css";

export type CourseEnrollmentView = {
  label: string;
  tone: "open" | "active" | "complete" | "unknown";
};

export function CourseCard({
  course,
  enrollmentCount,
  personalStatus,
  showEnrollment = true,
}: {
  course: Course;
  /** Total enrolled learners from the existing enrollment data. */
  enrollmentCount?: number | null;
  /** Current learner's enrollment status, intentionally separate from the count. */
  personalStatus?: CourseEnrollmentView;
  /** Show the enrollment count in the card footer. Defaults to true. */
  showEnrollment?: boolean;
}) {
  const description =
    course.objective?.trim() ||
    course.description?.trim() ||
    "No course description is available yet.";
  const price = course.price?.trim();
  const href = `/courses/${encodeURIComponent(course.id)}`;

  const countLabel =
    enrollmentCount === undefined
      ? "Checking enrollment…"
      : enrollmentCount === null
        ? "Enrollment count unavailable"
        : `${enrollmentCount.toLocaleString()} enrolled`;

  return (
    <Link className={styles.card} href={href}>
      <div className={styles.media}>
        {course.thumbnail ? (
          <Image
            className={styles.thumbnail}
            src={course.thumbnail}
            alt={`${course.title} course thumbnail`}
            fill
            sizes="(max-width: 44rem) 100vw, (max-width: 60rem) 50vw, (max-width: 72rem) 33vw, 25vw"
            unoptimized
          />
        ) : (
          <span className={styles.thumbnailFallback} aria-hidden="true">RSL</span>
        )}
        <span className={styles.mediaShade} aria-hidden="true" />
        <div className={styles.badges}>
          <span className={styles.levelBadge}>{course.level || "Level not specified"}</span>
          {price && <span className={styles.priceBadge}>{price}</span>}
        </div>
      </div>

      <div className={styles.body}>
        <h3 className={styles.title}>{course.title}</h3>
        <p className={styles.description}>{description}</p>
      </div>

      <div className={styles.footer}>
        {showEnrollment ? (
          <span className={styles.learners}>
            <svg className={styles.usersIcon} viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle cx="7" cy="6.75" r="2.75" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M2.5 16.25c0-2.35 2.02-4.25 4.5-4.25s4.5 1.9 4.5 4.25"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M13 4.35a2.65 2.65 0 0 1 0 5.05m1.15 2.75c2 .42 3.35 2.05 3.35 4.1"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            <span>{countLabel}</span>
          </span>
        ) : (
          <span />
        )}
        {personalStatus && (
          <span className={styles.personalStatus} data-tone={personalStatus.tone}>
            {personalStatus.label}
          </span>
        )}
        <span className={styles.srOnly}>
          {personalStatus ? "View course details and continue learning" : "View course details"}
        </span>
      </div>
    </Link>
  );
}
