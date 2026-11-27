import { notFound } from "next/navigation";
import { findCourse } from "@/src/features/courses/courseData";
import { CourseDetailsPage } from "@/src/features/courses/CourseDetails/CourseDetailsPage";

export async function generateMetadata({ params }: PageProps<"/courses/[courseId]">) {
  const course = findCourse((await params).courseId);
  if (!course) notFound();
  return { title: `${course.title} | RSL-ELP` };
}

export default async function CoursePage({ params }: PageProps<"/courses/[courseId]">) {
  const { courseId } = await params;
  if (!findCourse(courseId)) notFound();
  return <CourseDetailsPage key={courseId} courseId={courseId} />;
}
