import { connection } from "next/server";
import { learnerIdFromRequest } from "@/src/features/auth/learnerIdentity";
import { findCourse } from "@/src/features/courses/courseData";
import { supportedBenefits } from "@/src/features/courses/server/courseBenefits";
import { getCourseDiscussions, getCourseState } from "@/src/features/courses/server/courseStateStore";
import type { CourseDetailsResponse } from "@/src/features/courses/types/courseState";

type Context = { params: Promise<{ courseId: string }> };

/** One dynamic endpoint backs the shared details page for every course. */
export async function GET(request: Request, { params }: Context) {
  await connection();
  const { courseId } = await params;
  const course = findCourse(courseId);
  const learnerId = learnerIdFromRequest(request);

  if (!course) return Response.json({ error: "Course not found" }, { status: 404 });

  const [state, discussions] = await Promise.all([
    getCourseState(course.id, learnerId),
    getCourseDiscussions(course.id),
  ]);

  if (!state || !discussions) return Response.json({ error: "Course not found" }, { status: 404 });

  const payload: CourseDetailsResponse = { course, state, discussions, benefits: supportedBenefits };
  return Response.json(payload);
}
