import type { CourseStateResponse } from "../types/courseState";
import styles from "./CourseSections.module.css";

export function CourseStats({ state }: { state?: CourseStateResponse }) {
  if (!state) return null;

  const rating = state.stats.averageRating;
  const items = [
    { label: "Modules", value: String(state.stats.moduleCount) },
    { label: "Enrolled learners", value: String(state.stats.enrolledLearners) },
    { label: "Reviews", value: String(state.stats.reviewCount) },
    {
      label: "Average rating",
      value: rating === null ? "No reviews yet" : `${rating.toFixed(1)} out of 5`,
    },
  ];

  return (
    <section className={styles.stats} aria-label="Course statistics">
      <h2>Course statistics</h2>
      <dl>
        {items.map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
