"use client";

import Link from "next/link";
import styles from "./CourseLearning.module.css";

export function CourseTopBar({
  courseTitle,
  percent,
  discussionOpen,
  onMenu,
  onDiscussion,
}: {
  courseTitle: string;
  percent: number;
  discussionOpen: boolean;
  onMenu: () => void;
  onDiscussion: () => void;
}) {
  return (
    <header className={styles.topBar}>
      <div className={styles.topBarLeft}>
        <button
          type="button"
          className={styles.menuButton}
          onClick={onMenu}
          aria-label="Open course contents"
          aria-controls="course-learning-sidebar"
        >
          <span aria-hidden="true">☰</span>
        </button>
        <Link className={styles.backArrow} href="/student/courses" aria-label="Back to courses">
          <span aria-hidden="true">←</span>
        </Link>
        <span className={styles.topBarTitle}>{courseTitle}</span>
      </div>
      <div className={styles.topBarRight}>
        <span className={styles.percentPill}>{percent}% complete</span>
        <button
          type="button"
          className={styles.discussionButton}
          aria-label="Discussion"
          aria-expanded={discussionOpen}
          onClick={onDiscussion}
        >
          <span aria-hidden="true">◌</span>
          <span className={styles.discussionLabel}>Discussion</span>
        </button>
      </div>
    </header>
  );
}
