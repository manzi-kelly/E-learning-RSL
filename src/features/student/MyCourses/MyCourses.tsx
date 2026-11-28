"use client";

import Link from "next/link";
import { useState } from "react";
import { isCourseCompleted, progressPercent, useStudentRecords } from "../useStudentRecords";
import ui from "../LearningContent.module.css";
import styles from "./MyCourses.module.css";

type CourseFilter = "all" | "active" | "completed";

const filters: readonly { value: CourseFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
];

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatEnrolledAt(value: string | null): string {
  if (!value) return "Enrollment date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Enrollment date unavailable" : dateFormat.format(date);
}

export default function MyCourses() {
  const { records, loading, error } = useStudentRecords();
  const [filter, setFilter] = useState<CourseFilter>("all");

  const activeCount = records.filter((record) => !isCourseCompleted(record.enrollment)).length;
  const completedCount = records.length - activeCount;
  const visibleRecords = records.filter(({ enrollment }) => {
    if (filter === "active") return !isCourseCompleted(enrollment);
    if (filter === "completed") return isCourseCompleted(enrollment);
    return true;
  });

  const counts: Record<CourseFilter, number> = {
    all: records.length,
    active: activeCount,
    completed: completedCount,
  };

  return (
    <div className={ui.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Student dashboard</p>
          <h1>My Courses</h1>
          <p className={styles.intro}>
            {loading ? "Loading your enrolled courses…" : `${records.length} enrolled course${records.length === 1 ? "" : "s"}`}
          </p>
        </div>
        <Link className={styles.browse} href="/courses">
          Browse more courses <span aria-hidden="true">↗</span>
        </Link>
      </header>

      <div className={styles.filters} role="group" aria-label="Filter enrolled courses">
        {filters.map((option) => (
          <button
            key={option.value}
            className={styles.filter}
            type="button"
            data-active={filter === option.value}
            aria-pressed={filter === option.value}
            onClick={() => setFilter(option.value)}
          >
            {option.label}
            <span className={styles.filterCount}>{loading ? "–" : counts[option.value]}</span>
          </button>
        ))}
      </div>

      {error && (
        <div className={styles.message} role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <p className={styles.message} role="status">Loading your courses…</p>
      ) : visibleRecords.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.emptyIcon} aria-hidden="true">◎</span>
          <h2>
            {records.length === 0
              ? "No courses yet"
              : filter === "completed"
                ? "No completed courses yet"
                : "No active courses"}
          </h2>
          <p>
            {records.length === 0
              ? "Enroll in a course and it will appear here."
              : "Try another filter to see your enrolled courses."}
          </p>
          <Link className={styles.browse} href="/courses">
            Browse the full catalogue <span aria-hidden="true">↗</span>
          </Link>
        </div>
      ) : (
        <ul role="list" className={`${ui.rows} ${styles.grid}`}>
          {visibleRecords.map(({ course, enrollment }) => {
            const percent = progressPercent(enrollment);
            const isDone = isCourseCompleted(enrollment);
            const progressId = `my-course-progress-${course.id}`;
            const lessonHref = `/learn/${encodeURIComponent(course.id)}`;

            return (
              <li key={course.id} className={styles.course}>
                <div className={styles.courseTop}>
                  <span className={styles.courseLevel}>{course.level}</span>
                  <span className={`${styles.status} ${isDone ? styles.statusDone : ""}`}>
                    {isDone ? "Completed" : "Active"}
                  </span>
                </div>

                <h2 className={styles.courseTitle}>{course.title}</h2>

                <dl className={styles.meta}>
                  <div>
                    <dt>Enrolled</dt>
                    <dd>
                      <time dateTime={enrollment.enrolledAt ?? undefined}>
                        {formatEnrolledAt(enrollment.enrolledAt)}
                      </time>
                    </dd>
                  </div>
                  <div>
                    <dt>Status</dt>
                    <dd>{isDone ? "Completed" : "In progress"}</dd>
                  </div>
                </dl>

                <div className={styles.progressBlock}>
                  <div className={styles.progressHeading}>
                    <label htmlFor={progressId}>Course progress</label>
                    <span className={styles.percent}>{percent}%</span>
                  </div>
                  <progress
                    id={progressId}
                    className={`${ui.progress} ${styles.bar}`}
                    value={enrollment.completedActivities}
                    max={enrollment.totalActivities}
                  />
                  <p className={styles.progressNote}>
                    {enrollment.completedActivities} of {enrollment.totalActivities} activities completed
                  </p>
                </div>

                <div className={styles.actions}>
                  <Link
                    className={styles.action}
                    href={lessonHref}
                    aria-label={`${isDone ? "Review" : "Continue"}: ${course.title}`}
                  >
                    {isDone ? "Review" : "Continue"} <span aria-hidden="true">→</span>
                  </Link>
                  <Link className={styles.overviewLink} href={`/courses/${encodeURIComponent(course.id)}`}>
                    Course overview
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <nav aria-label="More learning" className={styles.footer}>
        <Link className={ui.link} href="/resources">
          View planned learning materials
        </Link>
      </nav>
    </div>
  );
}
