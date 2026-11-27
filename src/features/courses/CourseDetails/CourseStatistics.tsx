import type { Course } from "../courseData";
import type { CourseStats } from "../types/courseState";
import styles from "./CourseDetails.module.css";

/** Shared statistics strip. Values always come from the course state API. */
export function CourseStatistics({ course, stats }: { course: Course; stats: CourseStats }) {
  const items = [
    { label: "Enrolled learners", value: stats.enrolledLearners.toLocaleString() },
    { label: "Modules", value: String(stats.moduleCount) },
    { label: "Activities", value: String(stats.activityCount) },
    { label: "Course language", value: course.language },
  ];

  return (
    <dl className={styles.statsGrid} aria-label="Course statistics">
      {items.map((item) => (
        <div key={item.label} className={styles.stat}>
          <dt className={styles.statLabel}>{item.label}</dt>
          <dd className={styles.statValue}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
