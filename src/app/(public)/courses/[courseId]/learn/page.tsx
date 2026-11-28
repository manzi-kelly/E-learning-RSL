import { redirect } from "next/navigation";

/** The learning view now lives outside the dashboard and public site chrome. */
export default async function LearnPage({ params }: PageProps<"/courses/[courseId]/learn">) {
  const { courseId } = await params;
  redirect(`/learn/${encodeURIComponent(courseId)}`);
}
