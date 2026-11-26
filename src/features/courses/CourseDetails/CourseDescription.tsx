import type { Course } from "../courseData";
import styles from "./CourseSections.module.css";

export function CourseDescription({ course }: { course: Course }) {
  return (
    <section className={styles.section} aria-labelledby="description-heading">
      <p className={styles.kicker}>Course description</p>
      <h2 id="description-heading">About this course</h2>
      <p className={styles.body}>{course.description}</p>
      <p className={styles.note}>
        <strong>Course focus</strong> {course.objective}
      </p>
    </section>
  );
}
