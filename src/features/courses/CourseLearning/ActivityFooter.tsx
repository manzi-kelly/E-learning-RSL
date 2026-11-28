"use client";

import { CourseDescription } from "../CourseDetails/CourseDescription";
import { activityKindLabels, type CourseActivity } from "../activityData";
import type { Course } from "../courseData";
import styles from "./CourseLearning.module.css";

export function ActivityFooter({
  course,
  activity,
  isComplete,
  saving,
  notice,
  error,
  onMarkComplete,
}: {
  course: Course;
  activity: CourseActivity;
  isComplete: boolean;
  saving: boolean;
  notice: string;
  error: string;
  onMarkComplete: () => void;
}) {
  return (
    <div className={styles.footer}>
      <div className={styles.footerLead}>
        <span className={styles.typePill}>{activityKindLabels[activity.kind]}</span>
        <h2 className={styles.footerTitle}>{activity.title}</h2>
        <button
          type="button"
          className={styles.completeButton}
          onClick={onMarkComplete}
          disabled={isComplete || saving}
        >
          {isComplete ? "Activity complete" : saving ? "Saving…" : "Mark activity complete"}
          {isComplete && <span aria-hidden="true">✓</span>}
        </button>
        <p className={styles.footerStatus} role="status" aria-live="polite">
          {notice}
        </p>
        {error && <p className={styles.footerError} role="alert">{error}</p>}
      </div>

      <div className={styles.footerSections}>
        <div className={styles.footerCard}>
          <CourseDescription course={course} />
        </div>
      </div>
    </div>
  );
}
