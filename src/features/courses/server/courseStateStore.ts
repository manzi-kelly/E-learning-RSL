import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { DEMO_LEARNER_ID } from "@/src/features/auth/learnerIdentity";
import { courseActivities, findCourseActivity } from "../activityData";
import { activityCount, courses, findCourse, type Course, type CourseId } from "../courseData";
import { learningRecords, studentName } from "@/src/features/student/data/mockStudentData";
import type { StudentCourseRecord } from "@/src/features/student/types/student";
import type {
  CourseDiscussion,
  CourseReview,
  CourseStateResponse,
  EnrollmentState,
} from "../types/courseState";

const DATA_DIRECTORY = join(process.cwd(), ".data");
const STORE_PATH = join(DATA_DIRECTORY, "course-experience.json");

type StoredEnrollment = {
  enrolled: boolean;
  enrolledAt: string | null;
  /** Module count, retained for existing curriculum/assessment callers. */
  completed: number;
  total: number;
  lastModule: number;
  assessmentCompleted: boolean;
  /** Activity IDs; optional so existing store files are migrated on read. */
  completedActivities?: string[];
  lastActivity?: string | null;
};

type Store = {
  enrollments: Partial<Record<CourseId, Record<string, StoredEnrollment>>>;
  reviews: CourseReview[];
  /** Course-scoped discussion posts. No seeded posts are created. */
  discussions: CourseDiscussion[];
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/** A module is complete when each of its existing activities is complete. */
function fullyCompletedModuleCount(course: Course, completedIds: Iterable<string>): number {
  const ids = new Set(completedIds);
  return course.modules.reduce(
    (total, module) =>
      total + (module.lessons.length > 0 && module.lessons.every((lesson) => ids.has(lesson.id)) ? 1 : 0),
    0,
  );
}

/** Fills in activity state for records written before activity tracking existed. */
function normalizeStoredEnrollment(
  record: Partial<StoredEnrollment> | undefined,
  course: Course,
): StoredEnrollment {
  const total = course.modules.length;
  const activities = courseActivities(course);
  const activityIds = activities.map((activity) => activity.id);
  const storedModules = Number.isInteger(record?.completed) ? (record?.completed as number) : 0;
  const moduleCount = clamp(storedModules, 0, total);

  const storedActivityIds = Array.isArray(record?.completedActivities)
    ? (record.completedActivities as string[]).filter(
        (id): id is string => typeof id === "string" && activityIds.includes(id),
      )
    : activities.filter((activity) => activity.moduleIndex < moduleCount).map((activity) => activity.id);

  const completedActivities = Array.from(new Set(storedActivityIds));
  const lastActivity =
    typeof record?.lastActivity === "string" && activityIds.includes(record.lastActivity)
      ? record.lastActivity
      : null;

  return {
    enrolled: Boolean(record?.enrolled),
    enrolledAt: typeof record?.enrolledAt === "string" ? record.enrolledAt : null,
    completed: Math.max(moduleCount, fullyCompletedModuleCount(course, completedActivities)),
    total,
    lastModule: clamp(Number.isInteger(record?.lastModule) ? (record?.lastModule as number) : 0, 0, total - 1),
    assessmentCompleted: Boolean(record?.assessmentCompleted),
    completedActivities,
    lastActivity,
  };
}

function normalizeStore(parsed: Store): Store {
  const enrollments: Store["enrollments"] = {};

  for (const [courseId, byLearner] of Object.entries(parsed.enrollments ?? {})) {
    const course = findCourse(courseId);
    if (!course || !byLearner) continue;

    enrollments[course.id] = Object.fromEntries(
      Object.entries(byLearner).map(([learnerId, record]) => [
        learnerId,
        normalizeStoredEnrollment(record, course),
      ]),
    );
  }

  return {
    enrollments,
    reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
    discussions: Array.isArray(parsed.discussions) ? parsed.discussions : [],
  };
}

function createSeedStore(): Store {
  const enrollments: Store["enrollments"] = {};

  for (const record of learningRecords) {
    const activities = courseActivities(record.course).filter(
      (activity) => activity.moduleIndex < record.completed,
    );
    enrollments[record.courseId] = {
      [DEMO_LEARNER_ID]: {
        enrolled: true,
        enrolledAt: null,
        completed: record.completed,
        total: record.total,
        lastModule: clamp(record.completed - 1, 0, Math.max(record.total - 1, 0)),
        assessmentCompleted: record.assessment !== "Not started",
        completedActivities: activities.map((activity) => activity.id),
        lastActivity: courseActivities(record.course).find(
          (activity) => activity.moduleIndex >= record.completed,
        )?.id ?? null,
      },
    };
  }

  return { enrollments, reviews: [], discussions: [] };
}

async function readStore(): Promise<Store> {
  try {
    const contents = await readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(contents) as Store;
    if (!parsed || typeof parsed !== "object") return createSeedStore();
    return normalizeStore(parsed);
  } catch {
    return createSeedStore();
  }
}

async function writeStore(store: Store): Promise<void> {
  await mkdir(DATA_DIRECTORY, { recursive: true });
  const temporaryPath = `${STORE_PATH}.${process.pid}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(store, null, 2), "utf8");
  await rename(temporaryPath, STORE_PATH);
}

let writeQueue: Promise<unknown> = Promise.resolve();

function withStore<T>(mutate: (store: Store) => T | Promise<T>): Promise<T> {
  const run = async () => {
    const store = await readStore();
    const result = await mutate(store);
    await writeStore(store);
    return result;
  };

  const next = writeQueue.then(run, run);
  writeQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function emptyEnrollment(course: Course): StoredEnrollment {
  return {
    enrolled: false,
    enrolledAt: null,
    completed: 0,
    total: course.modules.length,
    lastModule: 0,
    assessmentCompleted: false,
    completedActivities: [],
    lastActivity: null,
  };
}

function buildState(course: Course, store: Store, learnerId: string): CourseStateResponse {
  const enrollmentRecord = normalizeStoredEnrollment(store.enrollments[course.id]?.[learnerId], course);
  const activities = courseActivities(course);
  const activityIds = activities.map((activity) => activity.id);
  const completedActivityIds = enrollmentRecord.completedActivities ?? [];
  const reviews = store.reviews
    .filter((review) => review.courseId === course.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const hasReviewed = reviews.some((review) =>
    review.learnerId ? review.learnerId === learnerId : review.learner === studentName && learnerId === DEMO_LEARNER_ID,
  );
  const completedAll =
    enrollmentRecord.enrolled && activityIds.length > 0 && completedActivityIds.length >= activityIds.length;

  const enrollment: EnrollmentState = {
    enrolled: enrollmentRecord.enrolled,
    enrolledAt: enrollmentRecord.enrolledAt,
    completed: Math.min(enrollmentRecord.completed, course.modules.length),
    total: course.modules.length,
    lastModule: clamp(enrollmentRecord.lastModule, 0, Math.max(course.modules.length - 1, 0)),
    completedActivities: completedActivityIds.length,
    totalActivities: activityIds.length,
    completedActivityIds,
    lastActivity:
      enrollmentRecord.lastActivity && activityIds.includes(enrollmentRecord.lastActivity)
        ? enrollmentRecord.lastActivity
        : null,
    completedModules: Math.min(enrollmentRecord.completed, course.modules.length),
    totalModules: course.modules.length,
    assessmentCompleted: enrollmentRecord.assessmentCompleted,
    completedAll,
    hasReviewed,
    canReview: completedAll && !hasReviewed,
  };

  const averageRating = reviews.length
    ? Math.round((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length) * 10) / 10
    : null;

  return {
    enrollment,
    stats: {
      enrolledLearners: Object.values(store.enrollments[course.id] ?? {}).filter(isEnrolled).length,
      reviewCount: reviews.length,
      averageRating,
      moduleCount: course.modules.length,
      activityCount: activityCount(course),
    },
    reviews,
  };
}

function isEnrolled(record: StoredEnrollment | undefined): record is StoredEnrollment {
  return Boolean(record?.enrolled);
}

export async function getCourseState(
  courseId: string,
  learnerId: string = DEMO_LEARNER_ID,
): Promise<CourseStateResponse | null> {
  const course = findCourse(courseId);
  if (!course) return null;
  const store = await readStore();
  return buildState(course, store, learnerId);
}

/** All courses enrolled by one learner, for the student dashboard. */
export async function getStudentCourseRecords(
  learnerId: string = DEMO_LEARNER_ID,
): Promise<StudentCourseRecord[]> {
  const store = await readStore();

  return courses
    .filter((course) => Boolean(store.enrollments[course.id]?.[learnerId]?.enrolled))
    .map((course) => ({ course, enrollment: buildState(course, store, learnerId).enrollment }))
    .sort((a, b) =>
      (b.enrollment.enrolledAt ?? "").localeCompare(a.enrollment.enrolledAt ?? "") ||
      a.course.title.localeCompare(b.course.title),
    );
}

export async function enrollInCourse(
  courseId: string,
  learnerId: string = DEMO_LEARNER_ID,
): Promise<CourseStateResponse | null> {
  const course = findCourse(courseId);
  if (!course) return null;

  return withStore((store) => {
    const byLearner = store.enrollments[course.id] ?? {};
    if (!isEnrolled(byLearner[learnerId])) {
      byLearner[learnerId] = {
        ...emptyEnrollment(course),
        enrolled: true,
        enrolledAt: new Date().toISOString(),
      };
      store.enrollments[course.id] = byLearner;
    }
    return buildState(course, store, learnerId);
  });
}

export type ProgressUpdate = {
  currentModule?: number;
  /** Records where the learner stopped without marking the activity complete. */
  currentActivity?: string;
  learnerId?: string;
};

export async function updateCourseProgress(
  courseId: string,
  viewed: number,
  assessmentCompleted: boolean,
  { currentModule, currentActivity, learnerId = DEMO_LEARNER_ID }: ProgressUpdate = {},
): Promise<
  | { ok: true; state: CourseStateResponse }
  | { ok: false; reason: "not-found" | "not-enrolled" | "invalid-progress" }
> {
  const course = findCourse(courseId);
  if (!course) return { ok: false, reason: "not-found" };
  if (!Number.isInteger(viewed) || viewed < 0 || viewed > course.modules.length) {
    return { ok: false, reason: "invalid-progress" };
  }
  if (
    currentModule !== undefined &&
    (!Number.isInteger(currentModule) || currentModule < 0 || currentModule >= course.modules.length)
  ) {
    return { ok: false, reason: "invalid-progress" };
  }
  if (currentActivity !== undefined && !findCourseActivity(course, currentActivity)) {
    return { ok: false, reason: "invalid-progress" };
  }

  return withStore((store) => {
    const byLearner = store.enrollments[course.id] ?? {};
    const record = byLearner[learnerId];
    if (!isEnrolled(record)) return { ok: false, reason: "not-enrolled" } as const;

    const ids = new Set(record.completedActivities ?? []);
    // Legacy callers mark a whole module complete when they move past it.
    if (viewed > record.completed) {
      for (const activity of courseActivities(course)) {
        if (activity.moduleIndex >= record.completed && activity.moduleIndex < viewed) {
          ids.add(activity.id);
        }
      }
    }

    record.completedActivities = [...ids];
    record.completed = Math.max(record.completed, viewed, fullyCompletedModuleCount(course, ids));
    record.total = course.modules.length;
    record.lastModule =
      currentModule ?? clamp(viewed - 1, 0, Math.max(course.modules.length - 1, 0));
    if (currentActivity !== undefined) record.lastActivity = currentActivity;
    record.assessmentCompleted = record.assessmentCompleted || assessmentCompleted;
    store.enrollments[course.id] = byLearner;

    return { ok: true, state: buildState(course, store, learnerId) } as const;
  });
}

/**
 * Marks one existing activity complete. The operation is idempotent: opening
 * or re-completing an activity never creates a second completion record.
 */
export async function completeCourseActivity(
  courseId: string,
  activityId: string,
  learnerId: string = DEMO_LEARNER_ID,
): Promise<
  | { ok: true; state: CourseStateResponse }
  | { ok: false; reason: "not-found" | "invalid-activity" | "not-enrolled" }
> {
  const course = findCourse(courseId);
  if (!course) return { ok: false, reason: "not-found" };
  const activity = findCourseActivity(course, activityId);
  if (!activity) return { ok: false, reason: "invalid-activity" };

  return withStore((store) => {
    const byLearner = store.enrollments[course.id] ?? {};
    const record = byLearner[learnerId];
    if (!isEnrolled(record)) return { ok: false, reason: "not-enrolled" } as const;

    const ids = new Set(record.completedActivities ?? []);
    ids.add(activity.id);
    record.completedActivities = [...ids];
    record.lastActivity = activity.id;
    record.lastModule = activity.moduleIndex;
    record.completed = Math.max(record.completed, fullyCompletedModuleCount(course, ids));
    store.enrollments[course.id] = byLearner;

    return { ok: true, state: buildState(course, store, learnerId) } as const;
  });
}

export async function addCourseReview(
  courseId: string,
  rating: number,
  comment: string | null,
  learnerId: string = DEMO_LEARNER_ID,
): Promise<
  | { ok: true; state: CourseStateResponse; review: CourseReview }
  | { ok: false; reason: "not-found" | "not-enrolled" | "not-complete" | "duplicate" | "invalid-rating" | "invalid-comment" }
> {
  const course = findCourse(courseId);
  if (!course) return { ok: false, reason: "not-found" };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, reason: "invalid-rating" };
  }
  if (comment === null || !comment.trim() || comment.length > 1200) {
    return { ok: false, reason: "invalid-comment" };
  }

  return withStore((store) => {
    const state = buildState(course, store, learnerId);
    if (!state.enrollment.enrolled) return { ok: false, reason: "not-enrolled" } as const;
    if (!state.enrollment.completedAll) {
      return { ok: false, reason: "not-complete" } as const;
    }
    if (state.enrollment.hasReviewed) return { ok: false, reason: "duplicate" } as const;

    const review: CourseReview = {
      id: `review-${course.id}-${learnerId}`,
      courseId: course.id,
      learner: studentName,
      learnerId,
      rating,
      comment: comment?.trim() ? comment.trim() : null,
      createdAt: new Date().toISOString(),
    };
    store.reviews.push(review);

    return { ok: true, state: buildState(course, store, learnerId), review } as const;
  });
}

/** Discussion posts are always filtered by the canonical course ID. */
export async function getCourseDiscussions(courseIdOrSlug: string): Promise<CourseDiscussion[] | null> {
  const course = findCourse(courseIdOrSlug);
  if (!course) return null;

  const store = await readStore();
  return store.discussions
    .filter((discussion) => discussion.courseId === course.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addCourseDiscussion(
  courseIdOrSlug: string,
  author: string,
  message: string,
  learnerId: string = DEMO_LEARNER_ID,
): Promise<
  | { ok: true; discussion: CourseDiscussion }
  | { ok: false; reason: "not-found" | "not-enrolled" | "invalid-author" | "invalid-message" }
> {
  const course = findCourse(courseIdOrSlug);
  if (!course) return { ok: false, reason: "not-found" };

  const cleanAuthor = author.trim();
  const cleanMessage = message.trim();
  if (!cleanAuthor || cleanAuthor.length > 80) return { ok: false, reason: "invalid-author" };
  if (!cleanMessage || cleanMessage.length > 1200) return { ok: false, reason: "invalid-message" };

  return withStore((store) => {
    if (!store.enrollments[course.id]?.[learnerId]?.enrolled) {
      return { ok: false, reason: "not-enrolled" } as const;
    }

    const discussion: CourseDiscussion = {
      id: `discussion-${course.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      courseId: course.id,
      author: cleanAuthor,
      message: cleanMessage,
      createdAt: new Date().toISOString(),
    };
    store.discussions.push(discussion);
    return { ok: true, discussion } as const;
  });
}

export const courseIds = courses.map((course) => course.id);
