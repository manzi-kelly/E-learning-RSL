import { connection } from "next/server";
import { learnerIdFromRequest } from "@/src/features/auth/learnerIdentity";
import { getStudentCourseRecords } from "@/src/features/courses/server/courseStateStore";

export async function GET(request: Request) {
  await connection();
  const records = await getStudentCourseRecords(learnerIdFromRequest(request));
  return Response.json({ records });
}
