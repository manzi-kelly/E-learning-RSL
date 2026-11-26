"use client";

import Link from "next/link";
import { percent, useStudentRecords } from "../useStudentRecords";
import ui from "../LearningContent.module.css";
import styles from "./MyCourses.module.css";

export default function MyCourses() {
  const { records, loading, error } = useStudentRecords();

  return (
    <div className={ui.page}>
      <header className={styles.header}>
        <h1>My Courses</h1>
        <p className={styles.intro}>
          Your enrolled courses stay here after you leave. Open a lesson to continue where you stopped.
        </p>
      </header>

      {error && <p role="alert">{error}</p>}

      {loading ? (
        <p role="status">Loading your courses…</p>
      ) : records.length === 0 ? (
        <div className={styles.empty}>
          <h2>No courses yet</h2>
          <p>Enroll in a course and it will appear here.</p>
          <Link className={`${ui.link} ${styles.primary}`} href="/courses">
            Browse the full catalogue
          </Link>
        </div>
      ) : (
        <ul role="list" className={`${ui.rows} ${styles.grid}`}>
          {records.map(({ course, enrollment }) => {
            const pct = percent(enrollment.completed, enrollment.total);
            const isDone = enrollment.total > 0 && enrollment.completed >= enrollment.total;
            const progressId = `course-progress-${course.id}`;

            return (
              <li key={course.id} className={styles.course}>
                <div className={styles.body}>
                  <div className={styles.titleRow}>
                    <h2>{course.title}</h2>
                    <span className={`${styles.badge} ${isDone ? styles.badgeDone : ""}`}>
                      {isDone ? "Completed" : "In progress"}
                    </span>
                  </div>

                  <p className={styles.objective}>{course.objective}</p>
                </div>

                <div className={styles.progressBlock}>
                  <label htmlFor={progressId}>
                    {enrollment.completed} of {enrollment.total} steps completed
                  </label>
                  <div className={styles.progressRow}>
                    <progress
                      id={progressId}
                      className={`${ui.progress} ${styles.bar}`}
                      value={enrollment.completed}
                      max={enrollment.total}
                    />
                    <span className={styles.pct} aria-hidden="true">
                      {pct}%
                    </span>
                  </div>
                </div>

                <div className={`${ui.actions} ${styles.actions}`}>
                  <Link
                    className={`${ui.link} ${styles.primary}`}
                    href={`/student?course=${course.id}`}
                    aria-label={`Continue Learning: ${course.title}`}
                  >
                    Continue Learning
                  </Link>
                  <Link
                    className={`${ui.link} ${styles.secondary}`}
                    href={`/courses/${course.id}`}
                    aria-label={`Course overview: ${course.title}`}
                  >
                    Course overview
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <nav aria-label="More learning" className={`${ui.actions} ${styles.footer}`}>
        <Link className={ui.link} href="/courses">
          Browse the full catalogue
        </Link>
        <Link className={ui.link} href="/resources">
          View planned learning materials
        </Link>
      </nav>
    </div>
  );
}
