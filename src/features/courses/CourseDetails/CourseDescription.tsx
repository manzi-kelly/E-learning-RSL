import type { Course } from "../courseData";
import styles from "./CourseDetails.module.css";

/** Uses the course's own stored description and information without rewriting it. */
export function CourseDescription({ course }: { course: Course }) {
  const facts = [
    { label: "Level", value: course.level },
    { label: "Duration", value: course.duration },
    { label: "Weekly commitment", value: course.weeklyCommitment },
    { label: "Language", value: course.language },
  ].filter((fact) => Boolean(fact.value));

  return (
    <section className={styles.section} aria-labelledby="description-heading">
      <p className={styles.kicker}>Course description</p>
      <h2 className={styles.sectionTitle} id="description-heading">About this course</h2>
      <p className={styles.body}>{course.description}</p>
      <p className={styles.note}>
        <strong>Course focus</strong> {course.objective}
      </p>
      {facts.length > 0 && (
        <dl className={styles.summaryMeta} aria-label="Course information">
          {facts.map((fact) => (
            <div key={fact.label} className={styles.metaChip}>
              <dt className={styles.metaLabel}>{fact.label}</dt>
              <dd className={styles.metaValue}>{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
