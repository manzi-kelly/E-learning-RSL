import type { Course } from "../courseData";
import styles from "./CourseDetails.module.css";

/** Renders only the learning outcomes already stored for this course. */
export function CourseLearningOutcomes({ course }: { course: Course }) {
  return (
    <section className={styles.section} aria-labelledby="outcomes-heading">
      <p className={styles.kicker}>Learning outcomes</p>
      <h2 className={styles.sectionTitle} id="outcomes-heading">What you’ll learn</h2>
      <ul className={styles.checkList} role="list">
        {course.outcomes.map((outcome, index) => (
          <li key={outcome}>
            <span className={styles.check} aria-hidden="true">✓</span>
            <span className={styles.outcomeIndex} aria-hidden="true">{index + 1}.</span>
            <span>{outcome}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
