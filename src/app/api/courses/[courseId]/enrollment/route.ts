import { connection } from "next/server";
import { learnerIdFromRequest } from "@/src/features/auth/learnerIdentity";
import {
  enrollInCourse,
  getCourseState,
} from "@/src/features/courses/server/courseStateStore";

type Context = { params: Promise<{ courseId: string }> };

export async function GET(request: Request, { params }: Context) {
  await connection();
  const { courseId } = await params;
  const learnerId = learnerIdFromRequest(request);
  const state = await getCourseState(courseId, learnerId);

  if (!state) return Response.json({ error: "Course not found" }, { status: 404 });
  return Response.json({ enrollment: state.enrollment, stats: state.stats });
}

export async function POST(request: Request, { params }: Context) {
  const { courseId } = await params;
  const state = await enrollInCourse(courseId, learnerIdFromRequest(request));

  if (!state) return Response.json({ error: "Course not found" }, { status: 404 });
  return Response.json({ enrollment: state.enrollment, state });
}
