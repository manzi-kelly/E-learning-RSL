import { Suspense } from "react";
import Assessment from "@/src/features/student/Assessment/Assessment";

export const metadata = { title: "Assessment" };

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Loading assessment…</p>}>
      <Assessment />
    </Suspense>
  );
}
