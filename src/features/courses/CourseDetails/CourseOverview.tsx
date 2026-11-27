import type { Course } from "../courseData";
import type { CourseStateResponse } from "../types/courseState";
import { CourseDescription } from "./CourseDescription";
import { CourseLearningOutcomes } from "./CourseLearningOutcomes";
import { CourseReviews } from "./CourseReviews";
import styles from "./CourseDetails.module.css";

export function CourseOverview({
  course,
  state,
  onReviewed,
}: {
  course: Course;
  state: CourseStateResponse;
  onReviewed: (state: CourseStateResponse) => void;
}) {
  return (
    <div className={styles.overviewGrid}>
      <div className={styles.sectionCard}>
        <CourseLearningOutcomes course={course} />
        <CourseDescription course={course} />
        <CourseReviews course={course} state={state} onReviewed={onReviewed} />
      </div>
    </div>
  );
}
