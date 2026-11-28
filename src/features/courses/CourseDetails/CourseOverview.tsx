import type { Course } from "../courseData";
import type { CourseStateResponse } from "../types/courseState";
import { CourseDescription } from "./CourseDescription";
import { CourseLearningOutcomes } from "./CourseLearningOutcomes";
import { CourseFeedback } from "./CourseFeedback";
import styles from "./CourseDetails.module.css";

export function CourseOverview({
  course,
  state,
  onSubmitted,
}: {
  course: Course;
  state: CourseStateResponse;
  onSubmitted: (state: CourseStateResponse) => void;
}) {
  return (
    <div className={styles.overviewGrid}>
      <div className={styles.sectionCard}>
        <CourseLearningOutcomes course={course} />
        <CourseDescription course={course} />
        <CourseFeedback course={course} enrollment={state.enrollment} onSubmitted={onSubmitted} />
      </div>
    </div>
  );
}
