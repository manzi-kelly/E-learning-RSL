"use client";

import Image from "next/image";
import Link from "next/link";
import type { Course } from "../courseData";
import styles from "./CourseCard.module.css";

type HeadingLevel = 2 | 3;

export function CourseCard({
  course,
  index,
  headingLevel = 2,
}: {
  course: Course;
  index?: number;
  headingLevel?: HeadingLevel;
}) {
  const TitleTag = headingLevel === 3 ? "h3" : "h2";
  const number = typeof index === "number" ? String(index + 1).padStart(2, "0") : null;

  return (
    <article className={styles.card}>
      <Link
        href={`/courses/${course.id}`}
        className={styles.thumbnailLink}
        aria-label={`View details for ${course.title}`}
      >
        <div className={styles.thumbnail}>
          <Image
            src={course.thumbnail}
            alt={`${course.title} course thumbnail`}
            fill
            sizes="(max-width: 40rem) 100vw, (max-width: 64rem) 50vw, 33vw"
            unoptimized
          />
          {number && <span className={styles.number}>{number}</span>}
        </div>
      </Link>
      <div className={styles.content}>
        <p className={styles.badge}>{course.level}</p>
        <TitleTag className={styles.cardTitle}>{course.title}</TitleTag>
        <p className={styles.description}>{course.objective}</p>
        <dl className={styles.cardMeta}>
          <div>
            <dt>Duration</dt>
            <dd>{course.duration}</dd>
          </div>
          <div>
            <dt>Modules</dt>
            <dd>{course.modules.length}</dd>
          </div>
        </dl>
        <Link
          className={styles.cardAction}
          href={`/courses/${course.id}`}
          aria-label={`View Course: ${course.title}`}
        >
          <span>View Course</span>
          <span className={styles.arrow} aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 10h12m-5-5 5 5-5 5" />
            </svg>
          </span>
        </Link>
      </div>
    </article>
  );
}
