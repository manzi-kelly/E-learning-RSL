import type { CourseBenefit } from "../types/courseState";
import styles from "./CourseDetails.module.css";

/** Only benefits returned by the backend are rendered. */
export function CourseBenefits({ benefits }: { benefits: readonly CourseBenefit[] }) {
  if (benefits.length === 0) return null;

  return (
    <ul className={styles.benefits} aria-label="Course benefits">
      {benefits.map((benefit) => (
        <li
          key={benefit.id}
          className={styles.benefit}
          title={benefit.description}
          aria-label={`${benefit.label}. ${benefit.description}`}
        >
          <span className={styles.benefitIcon} aria-hidden="true">✓</span>
          <div>
            <p className={styles.benefitLabel}>{benefit.label}</p>
            <span className={styles.srOnly}>{benefit.description}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
