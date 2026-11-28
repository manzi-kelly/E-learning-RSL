import { learnerIdFromRequest } from "@/src/features/auth/learnerIdentity";
import { updateCourseProgress } from "@/src/features/courses/server/courseStateStore";

type Context = { params: Promise<{ courseId: string }> };

const messages = {
  "not-found": "Course not found",
  "not-enrolled": "Enroll in this course before recording progress",
  "invalid-progress": "Invalid progress value",
} as const;

export async function POST(request: Request, { params }: Context) {
  const { courseId } = await params;

  let body: {
    viewed?: unknown;
    assessmentCompleted?: unknown;
    currentModule?: unknown;
    currentActivity?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const result = await updateCourseProgress(
    courseId,
    typeof body.viewed === "number" ? body.viewed : Number.NaN,
    body.assessmentCompleted === true,
    {
      currentModule: typeof body.currentModule === "number" ? body.currentModule : undefined,
      currentActivity: typeof body.currentActivity === "string" ? body.currentActivity : undefined,
      learnerId: learnerIdFromRequest(request),
    },
  );

  if (!result.ok) {
    const status = result.reason === "not-found" ? 404 : result.reason === "not-enrolled" ? 403 : 400;
    return Response.json({ error: messages[result.reason] }, { status });
  }

  return Response.json({ enrollment: result.state.enrollment, state: result.state });
}
