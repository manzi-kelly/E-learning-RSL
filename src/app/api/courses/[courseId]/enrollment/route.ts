import { connection } from "next/server";
import {
  enrollInCourse,
  getCourseState,
} from "@/src/features/courses/server/courseStateStore";

type Context = { params: Promise<{ courseId: string }> };

export async function GET(_request: Request, { params }: Context) {
  await connection();
  const { courseId } = await params;
  const state = await getCourseState(courseId);

  if (!state) return Response.json({ error: "Course not found" }, { status: 404 });
  return Response.json({ enrollment: state.enrollment, stats: state.stats });
}

export async function POST(_request: Request, { params }: Context) {
  const { courseId } = await params;
  const state = await enrollInCourse(courseId);

  if (!state) return Response.json({ error: "Course not found" }, { status: 404 });
  return Response.json({ enrollment: state.enrollment, state });
}
