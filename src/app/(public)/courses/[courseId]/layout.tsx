import type { ReactNode } from "react";
import { courses } from "@/src/features/courses/courseData";

/** Both canonical IDs and optional slug aliases resolve the same details page. */
export function generateStaticParams() {
  return courses.flatMap((course) => {
    const ids = [course.id];
    if (course.slug) ids.push(course.slug);
    return ids.map((courseId) => ({ courseId }));
  });
}

export default function CourseLayout({ children }: { children: ReactNode }) {
  return children;
}
