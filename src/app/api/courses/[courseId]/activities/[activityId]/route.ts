import { learnerIdFromRequest } from "@/src/features/auth/learnerIdentity";
import { completeCourseActivity } from "@/src/features/courses/server/courseStateStore";

type Context = { params: Promise<{ courseId: string; activityId: string }> };

const messages = {
  "not-found": "Course not found",
  "invalid-activity": "Activity not found in this course",
  "not-enrolled": "Enroll in this course before completing activities",
} as const;

/** Idempotent completion of one existing course activity. */
export async function POST(request: Request, { params }: Context) {
  const { courseId, activityId } = await params;
  const result = await completeCourseActivity(courseId, activityId, learnerIdFromRequest(request));

  if (!result.ok) {
    const status = result.reason === "not-found" ? 404 : result.reason === "not-enrolled" ? 403 : 400;
    return Response.json({ error: messages[result.reason] }, { status });
  }

  return Response.json({ enrollment: result.state.enrollment, state: result.state });
}
