import { connection } from "next/server";
import { getCourseState } from "@/src/features/courses/server/courseStateStore";

type Context = { params: Promise<{ courseId: string }> };

export async function GET(_request: Request, { params }: Context) {
  await connection();
  const { courseId } = await params;
  const state = await getCourseState(courseId);

  if (!state) return Response.json({ error: "Course not found" }, { status: 404 });
  return Response.json(state);
}
