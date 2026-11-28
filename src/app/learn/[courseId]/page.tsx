import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CourseLearningExperience } from "@/src/features/courses/CourseLearning/CourseLearningExperience";
import styles from "@/src/features/courses/CourseLearning/CourseLearning.module.css";
import { courses, findCourse } from "@/src/features/courses/courseData";

type Props = { params: Promise<{ courseId: string }> };

/** One full-screen learning route for every current and future course. */
export function generateStaticParams() {
  return courses.map((course) => ({ courseId: course.id }));
}

export async function generateMetadata({ params }: Props) {
  const course = findCourse((await params).courseId);
  if (!course) notFound();
  return { title: `${course.title} · Learning | RSL-ELP` };
}

export default function CourseLearningPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <div className={styles.shell}>
          <p className={styles.status} role="status">Opening your course…</p>
        </div>
      }
    >
      <CourseLearningRoute params={params} />
    </Suspense>
  );
}

async function CourseLearningRoute({ params }: Props) {
  const { courseId } = await params;
  const course = findCourse(courseId);
  if (!course) notFound();
  return <CourseLearningExperience course={course} />;
}
