/**
 * Lightweight end-to-end verification for the unified course details system.
 * Run with: node scripts/verify-course-details.mjs [baseUrl]
 */
const baseUrl = process.argv[2] ?? process.env.BASE_URL ?? "http://localhost:3100";

const courses = ["beginner", "intermediate", "advanced", "carbon-markets"];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function getJson(path) {
  const response = await fetch(`${baseUrl}${path}`);
  const body = await response.json();
  return { response, body };
}

const details = new Map();

for (const courseId of courses) {
  const { response, body } = await getJson(`/api/courses/${courseId}`);
  assert(response.status === 200, `${courseId}: details API returned ${response.status}`);
  assert(body.course?.id === courseId, `${courseId}: wrong course returned`);
  assert(body.course.title?.length > 0, `${courseId}: missing title`);
  assert(body.course.description?.length > 0, `${courseId}: missing description`);
  assert(body.course.outcomes?.length > 0, `${courseId}: missing learning outcomes`);
  assert(body.course.modules?.length > 0, `${courseId}: missing modules`);
  assert(body.state?.stats?.activityCount > 0, `${courseId}: missing activity count`);
  assert(Array.isArray(body.benefits) && body.benefits.length > 0, `${courseId}: missing benefits`);
  assert(Array.isArray(body.discussions), `${courseId}: missing discussions`);
  assert(
    body.benefits.every((benefit) => benefit.label && benefit.description),
    `${courseId}: incomplete benefit payload`,
  );
  details.set(courseId, body);
  console.log(`✓ ${courseId}: ${body.course.title} (${body.state.stats.moduleCount} modules, ${body.state.stats.activityCount} activities)`);
}

const beginner = details.get("beginner");
const intermediate = details.get("intermediate");
const advanced = details.get("advanced");

assert(
  beginner.course.outcomes.join("|") !== intermediate.course.outcomes.join("|"),
  "Beginner and Intermediate share learning outcomes",
);
assert(
  beginner.course.outcomes.join("|") !== advanced.course.outcomes.join("|"),
  "Beginner and Advanced share learning outcomes",
);
assert(
  beginner.course.modules.every((module) => module.id.startsWith("beginner-")),
  "Beginner contains modules from another course",
);
assert(
  intermediate.course.modules.every((module) => module.id.startsWith("intermediate-")),
  "Intermediate contains modules from another course",
);
assert(
  advanced.course.modules.every((module) => module.id.startsWith("advanced-")),
  "Advanced contains modules from another course",
);
console.log("✓ Outcomes and curriculum IDs are course-specific");

const alias = await getJson("/api/courses/carbon-markets-and-pricing-under-article-6");
assert(alias.response.status === 200, `slug alias returned ${alias.response.status}`);
assert(alias.body.course.id === "carbon-markets", "slug alias resolved the wrong course");
console.log("✓ Slug alias resolves the same shared details page");

const missing = await getJson("/api/courses/does-not-exist");
assert(missing.response.status === 404, "Unknown course did not return 404");
console.log("✓ Unknown courses return 404");

assert(beginner.state.enrollment.enrolled === true, "Beginner sample enrollment was lost");
assert(beginner.state.enrollment.completed === 1, "Beginner sample progress was lost");
assert(intermediate.state.enrollment.completedAll === true, "Intermediate completion was lost");
assert(advanced.state.enrollment.enrolled === false, "Advanced should not be enrolled for the demo learner");
console.log("✓ Existing enrollment and progress records are intact");

const message = `Verification question ${Date.now()}`;
const post = await fetch(`${baseUrl}/api/courses/beginner/discussions`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ author: "Verification Learner", message }),
});
assert(post.status === 201, `Discussion post returned ${post.status}`);

const beginnerDiscussion = await getJson("/api/courses/beginner/discussions");
const intermediateDiscussion = await getJson("/api/courses/intermediate/discussions");
assert(
  beginnerDiscussion.body.discussions.some((item) => item.message === message),
  "Posted discussion is missing from its course",
);
assert(
  !intermediateDiscussion.body.discussions.some((item) => item.message === message),
  "Discussion leaked into another course",
);
console.log("✓ Discussions are course-specific");

for (const courseId of courses) {
  const response = await fetch(`${baseUrl}/courses/${courseId}`);
  assert(response.status === 200, `/courses/${courseId} returned ${response.status}`);
  const html = await response.text();
  assert(html.includes('name="viewport"'), `/courses/${courseId} is missing responsive viewport metadata`);
}
console.log("✓ All course detail routes render with responsive metadata");

console.log("All unified course details checks passed.");
