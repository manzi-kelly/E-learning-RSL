import type { ReactNode } from "react";
import type { Course } from "../courseData";
import styles from "./CourseHero.module.css";

export function CourseHero({ course, children }: { course: Course; children?: ReactNode }) {
  const facts = [
    { label: "Level", value: course.level },
    { label: "Duration", value: course.duration },
    { label: "Weekly commitment", value: course.weeklyCommitment },
    { label: "Modules", value: String(course.modules.length) },
    { label: "Instructor", value: course.instructor ?? "To be announced" },
    { label: "Price", value: course.price ?? "Not published" },
  ];

  return (
    <header className={styles.hero}>
      <p className={styles.eyebrow}>RSL-ELP · Course details</p>
      <h1 className={styles.title}>{course.title}</h1>
      <p className={styles.lead}>{course.description}</p>
      <dl className={styles.facts}>
        {facts.map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
      {children && <div className={styles.actions}>{children}</div>}
    </header>
  );
}
