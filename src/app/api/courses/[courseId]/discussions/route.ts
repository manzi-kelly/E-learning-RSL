import { connection } from "next/server";
import { learnerIdFromRequest } from "@/src/features/auth/learnerIdentity";
import { findCourse } from "@/src/features/courses/courseData";
import {
  addCourseDiscussion,
  getCourseDiscussions,
} from "@/src/features/courses/server/courseStateStore";

type Context = { params: Promise<{ courseId: string }> };

const messages = {
  "not-found": "Course not found",
  "not-enrolled": "Enroll in this course before joining its discussion",
  "invalid-author": "Enter a display name of 80 characters or fewer",
  "invalid-message": "Enter a discussion message of 1200 characters or fewer",
} as const;

export async function GET(request: Request, { params }: Context) {
  await connection();
  const { courseId } = await params;
  const discussions = await getCourseDiscussions(courseId);

  if (!discussions) return Response.json({ error: messages["not-found"] }, { status: 404 });
  return Response.json({ discussions });
}

export async function POST(request: Request, { params }: Context) {
  const { courseId } = await params;
  const course = findCourse(courseId);
  if (!course) return Response.json({ error: messages["not-found"] }, { status: 404 });

  let body: { author?: unknown; message?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const result = await addCourseDiscussion(
    course.id,
    typeof body.author === "string" ? body.author : "",
    typeof body.message === "string" ? body.message : "",
    learnerIdFromRequest(request),
  );

  if (!result.ok) {
    const status =
      result.reason === "not-found" ? 404 : result.reason === "not-enrolled" ? 403 : 400;
    return Response.json({ error: messages[result.reason] }, { status });
  }

  return Response.json({ discussion: result.discussion }, { status: 201 });
}
