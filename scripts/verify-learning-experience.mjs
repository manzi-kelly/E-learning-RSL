/**
 * Smoke test for the student learning experience APIs.
 * Usage: node scripts/verify-learning-experience.mjs [baseUrl]
 * Default base URL: http://localhost:3100
 */
const base = process.argv[2] ?? "http://localhost:3100";
const unique = Date.now().toString(36);
const learnerA = `verify-a-${unique}@rsl.test`;
const learnerB = `verify-b-${unique}@rsl.test`;
const courseId = "professionals";

function headers(email) {
  return {
    "content-type": "application/json",
    ...(email ? { "x-rsl-learner": email } : {}),
  };
}

async function request(path, { method = "GET", email, body } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: headers(email),
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await response.json();
  return { status: response.status, data };
}

function check(condition, message) {
  if (!condition) throw new Error(message);
  console.log(`PASS  ${message}`);
}

function percent(completed, total) {
  return total > 0 ? Math.round((completed / total) * 100) : 0;
}

const details = await request(`/api/courses/${courseId}`);
check(details.status === 200, "course details endpoint responds");
const activities = details.data.course.modules.flatMap((module) => module.lessons.map((lesson) => lesson.id));
check(activities.length === 6, "existing course activities are available");

// Demo learner: module-based seed data converts to activity-based progress.
const seeded = await request(`/api/courses/beginner/state`, { email: "student@rsl.test" });
check(seeded.data.enrollment.completedActivities === 2, "seeded module progress converts to 2 of 6 activities");
check(seeded.data.enrollment.totalActivities === 6, "progress uses all existing activities as the total");

// A newly enrolled learner has no progress and appears in My Courses.
const beforeEnroll = await request(`/api/courses/${courseId}/state`, { email: learnerA });
check(!beforeEnroll.data.enrollment.enrolled, "new learner starts unenrolled");

const enrolled = await request(`/api/courses/${courseId}/enrollment`, { method: "POST", email: learnerA, body: {} });
check(enrolled.status === 200 && enrolled.data.enrollment.enrolled, "enrollment succeeds");
check(enrolled.data.enrollment.completedActivities === 0, "new enrollment has 0 completed activities");
check(enrolled.data.enrollment.enrolledAt !== null, "enrollment date is recorded");

const myCourses = await request("/api/student/courses", { email: learnerA });
check(
  myCourses.data.records.some((record) => record.course.id === courseId),
  "newly enrolled course appears in My Courses",
);

// Opening an activity only records the position.
const opened = await request(`/api/courses/${courseId}/progress`, {
  method: "POST",
  email: learnerA,
  body: { viewed: 0, currentModule: 0, currentActivity: activities[1], assessmentCompleted: false },
});
check(opened.data.enrollment.completedActivities === 0, "opening an activity does not complete it");
check(opened.data.enrollment.lastActivity === activities[1], "last accessed activity is saved for resume");

// Explicit completion is idempotent and updates progress immediately.
const completedOne = await request(`/api/courses/${courseId}/activities/${activities[0]}`, {
  method: "POST",
  email: learnerA,
});
check(completedOne.status === 200, "marking an activity complete succeeds");
check(completedOne.data.enrollment.completedActivities === 1, "completed activity count increments");
check(
  percent(completedOne.data.enrollment.completedActivities, completedOne.data.enrollment.totalActivities) === 17,
  "progress is completed activities divided by total activities",
);

const duplicate = await request(`/api/courses/${courseId}/activities/${activities[0]}`, {
  method: "POST",
  email: learnerA,
});
check(duplicate.data.enrollment.completedActivities === 1, "duplicate completion is ignored");

const moved = await request(`/api/courses/${courseId}/progress`, {
  method: "POST",
  email: learnerA,
  body: { viewed: 0, currentModule: 1, currentActivity: activities[2], assessmentCompleted: false },
});
check(moved.data.enrollment.completedActivities === 1, "navigation between activities does not mark them complete");
check(moved.data.enrollment.lastActivity === activities[2], "current activity follows navigation");

// Finishing every activity completes the course and switches My Courses to review state.
for (const activityId of activities.slice(1)) {
  const result = await request(`/api/courses/${courseId}/activities/${activityId}`, {
    method: "POST",
    email: learnerA,
  });
  check(result.status === 200, `completed activity ${activityId}`);
}
const finished = await request(`/api/courses/${courseId}/state`, { email: learnerA });
check(finished.data.enrollment.completedActivities === activities.length, "all activities are complete");
check(percent(finished.data.enrollment.completedActivities, finished.data.enrollment.totalActivities) === 100, "finished course shows 100%");
check(finished.data.enrollment.completedAll, "finished course has completed status");

const finishedCourses = await request("/api/student/courses", { email: learnerA });
const finishedRecord = finishedCourses.data.records.find((record) => record.course.id === courseId);
check(finishedRecord?.enrollment.completedAll, "dashboard reflects the completed course");

// Progress is independent per learner, including after a fresh state read.
const otherLearner = await request(`/api/courses/${courseId}/state`, { email: learnerB });
check(otherLearner.data.enrollment.completedActivities === 0, "a second learner has independent progress");
check(!otherLearner.data.enrollment.enrolled, "a second learner is not enrolled by another student's action");

// Error handling.
check(
  (await request(`/api/courses/${courseId}/activities/not-an-activity`, { method: "POST", email: learnerA })).status === 400,
  "unknown activity returns 400",
);
check(
  (await request(`/api/courses/${courseId}/activities/${activities[0]}`, { method: "POST", email: learnerB })).status === 403,
  "completing an unenrolled course returns 403",
);
check(
  (await request(`/api/courses/missing-course/state`)).status === 404,
  "unknown course returns 404",
);
check(
  (await request(`/api/courses/${courseId}/progress`, { method: "POST", email: learnerA, body: { viewed: 99 } })).status === 400,
  "invalid progress value returns 400",
);

console.log("\nAll learning experience API checks passed.");
