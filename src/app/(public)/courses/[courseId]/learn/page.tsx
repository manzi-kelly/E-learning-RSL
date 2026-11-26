import { redirect } from "next/navigation";

/** The former standalone classroom step now opens inside the student dashboard. */
export default async function LearnPage({ params }: PageProps<"/courses/[courseId]/learn">) {
  const { courseId } = await params;
  redirect(`/student?course=${encodeURIComponent(courseId)}`);
}
