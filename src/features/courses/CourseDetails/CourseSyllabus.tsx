import type { Course } from "../courseData";
import styles from "./CourseSections.module.css";

export function CourseSyllabus({ course }: { course: Course }) {
  return (
    <section className={styles.section} aria-labelledby="syllabus-heading">
      <p className={styles.kicker}>Course syllabus</p>
      <h2 id="syllabus-heading">Module preview</h2>
      <ol className={styles.moduleList} role="list">
        {course.modules.map((module, index) => (
          <li key={module.id}>
            <span className={styles.moduleNumber} aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div>
              <h3>{module.title}</h3>
              <p>{module.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
