/**
 * A flat view of the existing course activities. Course content is never
 * copied or rewritten here — activities are the lessons already declared on
 * each module, with their module context attached for the learning UI.
 */
import type { Course, CourseLesson } from "./courseData";

export type CourseActivity = CourseLesson & {
  moduleId: string;
  moduleTitle: string;
  moduleDescription: string;
  moduleIndex: number;
  /** Zero-based position across the whole course. */
  index: number;
  /** One-based position shown in numbered activity lists. */
  number: number;
};

export const activityKindLabels = {
  reading: "Reading",
  video: "Video",
  practice: "Practice",
  assessment: "Assessment",
} as const;

export function courseActivities(course: Course): readonly CourseActivity[] {
  let number = 1;

  return course.modules.flatMap((module, moduleIndex) =>
    module.lessons.map((lesson) => {
      const activity: CourseActivity = {
        ...lesson,
        moduleId: module.id,
        moduleTitle: module.title,
        moduleDescription: module.description,
        moduleIndex,
        index: number - 1,
        number,
      };
      number += 1;
      return activity;
    }),
  );
}

export function findCourseActivity(
  course: Course,
  activityId: string | null | undefined,
): CourseActivity | undefined {
  if (!activityId) return undefined;
  return courseActivities(course).find((activity) => activity.id === activityId);
}
