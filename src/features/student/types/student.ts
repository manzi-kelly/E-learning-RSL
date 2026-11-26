import type { Course } from "@/src/features/courses/courseData";
import type { EnrollmentState } from "@/src/features/courses/types/courseState";

export type SampleEnrollment = {
  courseId: Course["id"];
  completed: number;
  total: number;
  assessment: "Not started" | "Sample attempt recorded";
};

/** A live enrollment joined with its course, used by the student workspace. */
export type StudentCourseRecord = {
  course: Course;
  enrollment: EnrollmentState;
};
