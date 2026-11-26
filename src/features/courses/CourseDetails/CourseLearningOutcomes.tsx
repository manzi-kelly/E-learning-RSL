import type { Course } from "../courseData";
import styles from "./CourseSections.module.css";

export function CourseLearningOutcomes({ course }: { course: Course }) {
  return (
    <section className={styles.section} aria-labelledby="outcomes-heading">
      <p className={styles.kicker}>Learning outcomes</p>
      <h2 id="outcomes-heading">What you will practise</h2>
      <ul className={styles.checkList} role="list">
        {course.outcomes.map((outcome) => (
          <li key={outcome}>
            <span className={styles.check} aria-hidden="true">✓</span>
            <span>{outcome}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
