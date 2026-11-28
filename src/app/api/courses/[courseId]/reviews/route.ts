import { connection } from "next/server";
import { learnerIdFromRequest } from "@/src/features/auth/learnerIdentity";
import {
  addCourseReview,
  getCourseState,
} from "@/src/features/courses/server/courseStateStore";

type Context = { params: Promise<{ courseId: string }> };

const messages = {
  "not-found": "Course not found",
  "not-enrolled": "Enroll in this course before submitting feedback",
  "not-complete": "Complete this course before submitting feedback",
  duplicate: "You have already submitted feedback for this course",
  "invalid-rating": "Rating must be a whole number from 1 to 5",
  "invalid-comment": "Feedback must be between 1 and 1200 characters",
} as const;

export async function GET(request: Request, { params }: Context) {
  await connection();
  const { courseId } = await params;
  const state = await getCourseState(courseId, learnerIdFromRequest(request));

  if (!state) return Response.json({ error: "Course not found" }, { status: 404 });
  return Response.json({ reviews: state.reviews, stats: state.stats });
}

export async function POST(request: Request, { params }: Context) {
  const { courseId } = await params;

  let body: { rating?: unknown; comment?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (body.comment !== undefined && typeof body.comment !== "string") {
    return Response.json({ error: messages["invalid-comment"] }, { status: 400 });
  }

  const result = await addCourseReview(
    courseId,
    typeof body.rating === "number" ? body.rating : Number.NaN,
    typeof body.comment === "string" ? body.comment : null,
    learnerIdFromRequest(request),
  );

  if (!result.ok) {
    const status =
      result.reason === "not-found"
        ? 404
        : result.reason === "duplicate"
          ? 409
          : result.reason === "invalid-rating" || result.reason === "invalid-comment"
            ? 400
            : 403;
    return Response.json({ error: messages[result.reason] }, { status });
  }

  return Response.json({ review: result.review, state: result.state }, { status: 201 });
}
