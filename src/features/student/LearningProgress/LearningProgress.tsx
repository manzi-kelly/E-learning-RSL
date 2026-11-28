"use client";

import Link from "next/link";
import { isCourseCompleted, progressPercent, useStudentRecords } from "../useStudentRecords";
import ui from "../LearningContent.module.css";
import styles from "./LearningProgress.module.css";

export default function LearningProgress() {
  const { records, loading, error } = useStudentRecords();

  const totalSteps = records.reduce((sum, record) => sum + record.enrollment.totalActivities, 0);
  const completedSteps = records.reduce((sum, record) => sum + record.enrollment.completedActivities, 0);
  const remainingSteps = Math.max(totalSteps - completedSteps, 0);
  const overall = progressPercent({ completedActivities: completedSteps, totalActivities: totalSteps });
  const inProgress = records.filter((record) => !isCourseCompleted(record.enrollment)).length;

  return (
    <div className={ui.page}>
      <header className={styles.header}>
        <h1>Learning Progress</h1>
        <p className={styles.intro}>
          Progress updates as you move through lessons in your student dashboard and stays saved here.
        </p>
      </header>

      {error && <p role="alert">{error}</p>}
      {loading && <p role="status">Loading your progress…</p>}

      <section aria-labelledby="progress-summary" className={styles.summary}>
        <h2 id="progress-summary" className={styles.visuallyHidden}>
          Overall summary
        </h2>
        <dl className={styles.stats}>
          <div className={styles.stat}>
            <dt>Overall completion</dt>
            <dd className={styles.statValue}>{overall}%</dd>
          </div>
          <div className={styles.stat}>
            <dt>Courses in progress</dt>
            <dd className={styles.statValue}>{inProgress}</dd>
          </div>
          <div className={styles.stat}>
            <dt>Activities completed</dt>
            <dd className={styles.statValue}>
              {completedSteps} <span className={styles.statOf}>of {totalSteps}</span>
            </dd>
          </div>
          <div className={styles.stat}>
            <dt>Activities remaining</dt>
            <dd className={styles.statValue}>{remainingSteps}</dd>
          </div>
        </dl>
      </section>

      <ul role="list" className={`${ui.rows} ${styles.list}`}>
        {records.map(({ course, enrollment }) => {
          const pct = progressPercent(enrollment);
          const remaining = Math.max(enrollment.totalActivities - enrollment.completedActivities, 0);
          const isDone = isCourseCompleted(enrollment);
          const progressId = `student-progress-${course.id}`;

          return (
            <li key={course.id} className={styles.record}>
              <div className={styles.recordHead}>
                <h2>{course.title}</h2>
                <span className={`${styles.badge} ${isDone ? styles.badgeDone : ""}`}>
                  {isDone ? "Completed" : "In progress"}
                </span>
              </div>

              <div className={styles.progressBlock}>
                <label htmlFor={progressId}>
                  {enrollment.completedActivities} of {enrollment.totalActivities} activities completed
                </label>
                <div className={styles.progressRow}>
                  <progress
                    id={progressId}
                    className={`${ui.progress} ${styles.bar}`}
                    value={enrollment.completedActivities}
                    max={enrollment.totalActivities}
                  />
                  <span className={styles.pct} aria-hidden="true">
                    {pct}%
                  </span>
                </div>
              </div>

              <dl className={styles.meta}>
                <div>
                  <dt>Remaining</dt>
                  <dd>{remaining} activities</dd>
                </div>
                <div>
                  <dt>Assessment</dt>
                  <dd>{enrollment.assessmentCompleted ? "Attempt recorded" : "Not started"}</dd>
                </div>
              </dl>

              <Link
                className={`${ui.link} ${styles.action}`}
                href={`/learn/${encodeURIComponent(course.id)}`}
                aria-label={`Open lesson: ${course.title}`}
              >
                Open lesson
              </Link>
            </li>
          );
        })}
      </ul>

      <p className={styles.hint}>
        Need a quiz? Open <Link href="/student/assessment">Assessment</Link> from the student dashboard.
      </p>
    </div>
  );
}
