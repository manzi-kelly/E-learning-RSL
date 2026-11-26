"use client";

import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { findCourse } from "@/src/features/courses/courseData";
import StudentClassroom from "../StudentClassroom/StudentClassroom";

/** Keeps the student overview server-rendered while opening a selected lesson in place. */
export default function DashboardContent({ children }: { children: ReactNode }) {
  const courseParam = useSearchParams().get("course");
  const course = courseParam ? findCourse(courseParam) : undefined;

  if (course) return <StudentClassroom course={course} />;
  return <>{children}</>;
}
