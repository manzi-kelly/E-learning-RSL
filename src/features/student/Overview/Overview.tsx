"use client";

import Link from "next/link";
import { studentName } from "../data/mockStudentData";
import { isCourseCompleted, progressPercent, useStudentRecords } from "../useStudentRecords";
import ui from "../LearningContent.module.css";
import styles from "./Overview.module.css";

export default function Overview() {
  const { records, loading, error } = useStudentRecords();

  const next = records.find((record) => !isCourseCompleted(record.enrollment));
  const completed = records.reduce((sum, record) => sum + record.enrollment.completedActivities, 0);
  const total = records.reduce((sum, record) => sum + record.enrollment.totalActivities, 0);
  const overall = progressPercent({ completedActivities: completed, totalActivities: total });

  return (
    <div className={ui.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Your learning</p>
        <h1>Welcome, {studentName}</h1>
        <p className={styles.intro}>Continue a lesson or start a new course from your dashboard.</p>
      </header>

      <dl className={styles.summary}>
        <div>
          <dt>Course enrollments</dt>
          <dd>{records.length}</dd>
        </div>
        <div>
          <dt>Activities completed</dt>
          <dd>
            {completed} of {total}
          </dd>
        </div>
      </dl>

      <div className={styles.overall}>
        <label htmlFor="overall-progress">Overall progress across your courses</label>
        <div className={styles.progressRow}>
          <progress
            id="overall-progress"
            className={`${ui.progress} ${styles.bar}`}
            value={completed}
            max={total || 1}
          />
          <span className={styles.pct} aria-hidden="true">
            {overall}%
          </span>
        </div>
      </div>

      {error && <p role="alert">{error}</p>}

      <section className={`${ui.section} ${styles.continue}`} aria-labelledby="continue-heading">
        <h2 id="continue-heading">Continue learning</h2>
        {loading ? (
          <p className={styles.empty} role="status">Loading your courses…</p>
        ) : next ? (
          <div className={styles.next}>
            <div className={styles.nextBody}>
              <h3>{next.course.title}</h3>
              <p>
                {Math.max(next.enrollment.totalActivities - next.enrollment.completedActivities, 0)} activities
                remaining.
              </p>
              <label htmlFor="next-progress">
                {next.enrollment.completedActivities} of {next.enrollment.totalActivities} activities completed
              </label>
              <progress
                id="next-progress"
                className={`${ui.progress} ${styles.bar}`}
                value={next.enrollment.completedActivities}
                max={next.enrollment.totalActivities}
              />
            </div>
            <Link
              className={`${ui.link} ${styles.primary}`}
              href={`/learn/${encodeURIComponent(next.course.id)}`}
            >
              Open lesson <span aria-hidden="true">↗</span>
            </Link>
          </div>
        ) : (
          <p className={styles.empty}>
            {records.length === 0
              ? "You have no courses yet. Browse the catalogue to enroll."
              : "You have finished every enrolled course. Great work!"}
          </p>
        )}
      </section>

      <nav aria-label="Student pages" className={styles.shortcuts}>
        <Link className={`${ui.link} ${styles.shortcut}`} href="/student/courses">
          <span className={styles.shortcutTitle}>View My Courses</span>
          <span className={styles.shortcutText}>Browse your enrollments and open a lesson.</span>
        </Link>
        <Link className={`${ui.link} ${styles.shortcut}`} href="/student/assessment">
          <span className={styles.shortcutTitle}>View Assessments</span>
          <span className={styles.shortcutText}>See and complete your course assessments.</span>
        </Link>
      </nav>
    </div>
  );
}
