"use client";

import Link from "next/link";
import { activityKindLabels, type CourseActivity } from "../activityData";
import type { Course } from "../courseData";
import type { EnrollmentState } from "../types/courseState";
import styles from "./CourseLearning.module.css";

const kindIcons: Record<CourseActivity["kind"], string> = {
  reading: "▤",
  video: "▶",
  practice: "◎",
  assessment: "?",
};

export function CourseSidebar({
  course,
  activities,
  enrollment,
  activeId,
  open,
  onClose,
  onSelect,
}: {
  course: Course;
  activities: readonly CourseActivity[];
  enrollment: EnrollmentState;
  activeId: string;
  open: boolean;
  onClose: () => void;
  onSelect: (id: string) => void;
}) {
  const completed = new Set(enrollment.completedActivityIds);
  const percent = enrollment.totalActivities
    ? Math.round((enrollment.completedActivities / enrollment.totalActivities) * 100)
    : 0;
  const activeModuleIndex = activities.find((activity) => activity.id === activeId)?.moduleIndex ?? 0;
  const activeModuleId = course.modules[activeModuleIndex]?.id ?? "";

  return (
    <>
      <button
        type="button"
        className={styles.sidebarScrim}
        data-open={open}
        tabIndex={open ? 0 : -1}
        aria-label="Close course contents"
        onClick={onClose}
      />
      <aside
        id="course-learning-sidebar"
        className={styles.sidebar}
        data-open={open}
        aria-label="Course contents"
      >
        <div className={styles.sidebarTop}>
          <div className={styles.sidebarTopRow}>
            <Link className={styles.backLink} href="/student/courses" onClick={onClose}>
              <span aria-hidden="true">←</span> Back to courses
            </Link>
            <button type="button" className={styles.sidebarClose} onClick={onClose} aria-label="Close course contents">
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <h2 className={styles.sidebarCourseTitle}>{course.title}</h2>
          <div className={styles.sidebarProgressText} aria-live="polite">
            <span>
              {enrollment.completedActivities} of {enrollment.totalActivities} activities
            </span>
            <strong>{percent}%</strong>
          </div>
          <div
            className={styles.sidebarProgressTrack}
            role="progressbar"
            aria-label="Course completion"
            aria-valuemin={0}
            aria-valuemax={enrollment.totalActivities || 1}
            aria-valuenow={enrollment.completedActivities}
          >
            <span style={{ width: `${percent}%` }} />
          </div>
        </div>

        {/* Remount on activity change so the module containing it starts open. */}
        <nav className={styles.sidebarNav} aria-label="Modules and activities" key={activeModuleId}>
          {course.modules.map((module, moduleIndex) => {
            const moduleActivities = activities.filter((activity) => activity.moduleIndex === moduleIndex);

            return (
              <details
                className={styles.module}
                key={module.id}
                ref={(node) => {
                  if (node && node.dataset.learningReady !== "true") {
                    node.open = module.id === activeModuleId;
                    node.dataset.learningReady = "true";
                  }
                }}
              >
                <summary className={styles.moduleToggle}>
                  <span className={styles.moduleNumber} aria-hidden="true">
                    {moduleIndex + 1}
                  </span>
                  <span className={styles.moduleName}>{module.title}</span>
                  <span className={styles.moduleCount}>
                    {moduleActivities.length} {moduleActivities.length === 1 ? "activity" : "activities"}
                  </span>
                  <span className={styles.moduleChevron} aria-hidden="true">
                    ⌄
                  </span>
                </summary>

                <ol className={styles.activityList} role="list">
                  {moduleActivities.map((activity) => {
                    const done = completed.has(activity.id);
                    const current = activity.id === activeId;
                    const kindLabel = activityKindLabels[activity.kind];

                    return (
                      <li key={activity.id}>
                        <button
                          type="button"
                          className={styles.activityRow}
                          data-current={current}
                          aria-current={current ? "step" : undefined}
                          onClick={() => {
                            onSelect(activity.id);
                            onClose();
                          }}
                        >
                          <span className={styles.activityNumber} data-done={done}>
                            {done ? (
                              <>
                                <span aria-hidden="true">✓</span>
                                <span className={styles.srOnly}>Completed</span>
                              </>
                            ) : (
                              activity.number
                            )}
                          </span>
                          <span className={styles.activityCopy}>
                            <span className={styles.activityRowTitle}>{activity.title}</span>
                            <span className={styles.activityRowMeta}>
                              {course.duration} · {kindLabel}
                            </span>
                          </span>
                          <span className={styles.activityTypeIcon} aria-hidden="true" title={kindLabel}>
                            {kindIcons[activity.kind]}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </details>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
