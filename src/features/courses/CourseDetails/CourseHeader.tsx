import type { Course } from "../courseData";
import type { CourseBenefit, CourseStats, EnrollmentState } from "../types/courseState";
import { CourseBenefits } from "./CourseBenefits";
import { CourseEnrollment } from "./CourseEnrollment";
import { CourseStatistics } from "./CourseStatistics";
import styles from "./CourseDetails.module.css";

/** The shared hero. Every value comes from the selected course's API payload. */
export function CourseHeader({
  course,
  stats,
  enrollment,
  benefits,
}: {
  course: Course;
  stats: CourseStats;
  enrollment?: EnrollmentState;
  benefits: readonly CourseBenefit[];
}) {
  const price = course.price?.trim() ? course.price : "$0.00";

  return (
    <header className={styles.hero}>
      <div className={styles.heroInner}>
        <div className={styles.heroGrid}>
          <div>
            <p className={styles.eyebrow}>{course.level} · Course details</p>
            <h1 className={styles.title}>{course.title}</h1>
            <p className={styles.lead}>{course.description}</p>

            <CourseStatistics course={course} stats={stats} />

            <div className={styles.instructor}>
              <span className={styles.instructorAvatar} aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="8" r="3.4" stroke="currentColor" strokeWidth="1.7" />
                  <path
                    d="M4.75 20c.55-3.7 3.5-6 7.25-6s6.7 2.3 7.25 6"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <div className={styles.instructorBody}>
                <span className={styles.priceLabel}>Instructor</span>
                <p className={styles.instructorName}>{course.instructor ?? "To be announced"}</p>
                <p className={styles.instructorProfile}>
                  {course.instructorProfile ?? "Instructor profile will be published when confirmed."}
                </p>
              </div>
            </div>
          </div>

          <aside className={styles.heroCard} aria-label="Course access">
            <div className={styles.priceBlock}>
              <span className={styles.priceLabel}>Course price</span>
              <p className={styles.priceValue}>{price}</p>
            </div>
            <div className={styles.enrollmentWrap}>
              <CourseEnrollment course={course} enrollment={enrollment} />
            </div>
            <CourseBenefits benefits={benefits} />
          </aside>
        </div>
      </div>
    </header>
  );
}
