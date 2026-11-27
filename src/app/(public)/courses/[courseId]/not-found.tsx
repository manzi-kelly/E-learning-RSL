import Link from "next/link";

export default function CourseNotFound() {
  return (
    <main style={{ maxWidth: "52rem", margin: "5rem auto", padding: "0 1.5rem" }}>
      <h1>Course not found</h1>
      <p>We could not find the course you were looking for.</p>
      <Link href="/courses">Browse all courses</Link>
    </main>
  );
}
