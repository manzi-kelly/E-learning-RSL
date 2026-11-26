"use client";

import SectionMotion from "@/src/features/landing/SectionMotion";
import { CourseCard } from "../CourseCard/CourseCard";
import { courses } from "../courseData";
import styles from "./Catalogue.module.css";

export function Catalogue() {
  return (
    <div className={styles.shell}>
      <header className={styles.catalogueIntro}>
        <div>
          <p className={styles.eyebrow}>Rwanda Sign Language</p>
          <h1 className={styles.title}>Courses</h1>
        </div>
        <div className={styles.catalogueIntroAside}>
          <p className={styles.lead}>
            Browse every RSL course. Open a course to review its details, syllabus and enrollment status before you continue.
          </p>
          <p className={styles.catalogueMeta}>
            <span aria-hidden="true" className={styles.catalogueMetaDot} />
            {courses.length} pathways <span aria-hidden="true">·</span> Enrollment open
          </p>
        </div>
      </header>
      <SectionMotion>
        <ul className={styles.catalogueGrid} role="list">
          {courses.map((course, index) => (
            <li key={course.id} data-section-reveal>
              <CourseCard course={course} index={index} />
            </li>
          ))}
        </ul>
      </SectionMotion>
    </div>
  );
}
