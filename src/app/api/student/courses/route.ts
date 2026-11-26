import { connection } from "next/server";
import { getStudentCourseRecords } from "@/src/features/courses/server/courseStateStore";

export async function GET() {
  await connection();
  const records = await getStudentCourseRecords();
  return Response.json({ records });
}
