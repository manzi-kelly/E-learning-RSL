import { Suspense } from "react";
import Overview from "@/src/features/student/Overview/Overview";
import DashboardContent from "@/src/features/student/DashboardContent/DashboardContent";

export const metadata = { title: "Overview" };

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Loading your dashboard…</p>}>
      <DashboardContent>
        <Overview />
      </DashboardContent>
    </Suspense>
  );
}
