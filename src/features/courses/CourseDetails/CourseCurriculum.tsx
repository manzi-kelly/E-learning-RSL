import type { Course } from "../courseData";
import type { EnrollmentState } from "../types/courseState";
import styles from "./CourseDetails.module.css";

const kindLabels = {
  reading: "Reading",
  video: "Video",
  practice: "Practice",
  assessment: "Assessment",
} as const;

export function CourseCurriculum({
  course,
  enrollment,
}: {
  course: Course;
  enrollment?: EnrollmentState;
}) {
  const completed = enrollment?.enrolled ? enrollment.completed : 0;
  const currentIndex = enrollment?.enrolled ? enrollment.lastModule : -1;

  return (
    <section className={styles.sectionCard} aria-labelledby="curriculum-heading">
      <p className={styles.kicker}>Course curriculum</p>
      <h2 className={styles.sectionTitle} id="curriculum-heading">Modules and activities</h2>
      <p className={styles.body}>
        {course.modules.length} module{course.modules.length === 1 ? "" : "s"} · {course.modules.reduce((sum, module) => sum + module.lessons.length, 0)} activities in this course.
      </p>

      <ol className={styles.moduleList} role="list">
        {course.modules.map((module, index) => {
          const isComplete = index < completed;
          const isCurrent = index === currentIndex && !isComplete;
          const stateLabel = isComplete ? "Completed" : isCurrent ? "Current" : "Upcoming";

          return (
            <li key={module.id} className={styles.moduleItem} data-complete={isComplete}>
              <details>
                <summary className={styles.moduleSummary}>
                  <span className={styles.moduleIndex} aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className={styles.moduleBody}>
                    <span className={styles.moduleTitle}>{module.title}</span>
                    <span className={styles.moduleMeta}>{module.description}</span>
                  </span>
                  <span className={styles.moduleState}>{stateLabel}</span>
                </summary>
                <ul className={styles.lessonList} role="list">
                  {module.lessons.map((lesson) => (
                    <li key={lesson.id} className={styles.lessonItem}>
                      <span className={styles.lessonKind}>{kindLabels[lesson.kind]}</span>
                      <span>{lesson.title}</span>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
