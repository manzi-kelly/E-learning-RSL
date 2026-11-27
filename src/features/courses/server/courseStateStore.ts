import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { activityCount, courses, findCourse, type Course, type CourseId } from "../courseData";
import { learningRecords, studentName } from "@/src/features/student/data/mockStudentData";
import type { StudentCourseRecord } from "@/src/features/student/types/student";
import type {
  CourseDiscussion,
  CourseReview,
  CourseStateResponse,
  EnrollmentState,
} from "../types/courseState";

const DEMO_LEARNER_ID = "sample-student-02";
const DATA_DIRECTORY = join(process.cwd(), ".data");
const STORE_PATH = join(DATA_DIRECTORY, "course-experience.json");

type StoredEnrollment = {
  enrolled: boolean;
  enrolledAt: string | null;
  completed: number;
  total: number;
  lastModule: number;
  assessmentCompleted: boolean;
};

type Store = {
  enrollments: Partial<Record<CourseId, Record<string, StoredEnrollment>>>;
  reviews: CourseReview[];
  /** Course-scoped discussion posts. No seeded posts are created. */
  discussions: CourseDiscussion[];
};

function createSeedStore(): Store {
  const enrollments: Store["enrollments"] = {};

  for (const record of learningRecords) {
    enrollments[record.courseId] = {
      [DEMO_LEARNER_ID]: {
        enrolled: true,
        enrolledAt: null,
        completed: record.completed,
        total: record.total,
        lastModule: Math.min(Math.max(record.completed - 1, 0), Math.max(record.total - 1, 0)),
        assessmentCompleted: record.assessment !== "Not started",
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
    return {
      enrollments: parsed.enrollments ?? {},
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      discussions: Array.isArray(parsed.discussions) ? parsed.discussions : [],
    };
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
  };
}

function buildState(course: Course, store: Store): CourseStateResponse {
  const stored = store.enrollments[course.id]?.[DEMO_LEARNER_ID];
  const enrollmentRecord = stored ?? emptyEnrollment(course);
  const total = enrollmentRecord.total || course.modules.length;
  const reviews = store.reviews
    .filter((review) => review.courseId === course.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const hasReviewed = reviews.some((review) => review.learner === studentName);
  const completedAll = enrollmentRecord.enrolled && enrollmentRecord.completed >= total;

  const enrollment: EnrollmentState = {
    enrolled: enrollmentRecord.enrolled,
    enrolledAt: enrollmentRecord.enrolledAt,
    completed: Math.min(enrollmentRecord.completed, total),
    total,
    lastModule: Math.min(Math.max(enrollmentRecord.lastModule ?? 0, 0), Math.max(total - 1, 0)),
    assessmentCompleted: enrollmentRecord.assessmentCompleted,
    completedAll,
    hasReviewed,
    canReview: completedAll && enrollmentRecord.assessmentCompleted && !hasReviewed,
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

export async function getCourseState(courseId: string): Promise<CourseStateResponse | null> {
  const course = findCourse(courseId);
  if (!course) return null;
  const store = await readStore();
  return buildState(course, store);
}

/** All courses enrolled by the demo learner, for the student dashboard. */
export async function getStudentCourseRecords(): Promise<StudentCourseRecord[]> {
  const store = await readStore();

  return courses
    .filter((course) => Boolean(store.enrollments[course.id]?.[DEMO_LEARNER_ID]?.enrolled))
    .map((course) => ({ course, enrollment: buildState(course, store).enrollment }))
    .sort((a, b) =>
      (b.enrollment.enrolledAt ?? "").localeCompare(a.enrollment.enrolledAt ?? "") ||
      a.course.title.localeCompare(b.course.title),
    );
}

export async function enrollInCourse(courseId: string): Promise<CourseStateResponse | null> {
  const course = findCourse(courseId);
  if (!course) return null;

  return withStore((store) => {
    const byLearner = store.enrollments[course.id] ?? {};
    if (!isEnrolled(byLearner[DEMO_LEARNER_ID])) {
      byLearner[DEMO_LEARNER_ID] = {
        enrolled: true,
        enrolledAt: new Date().toISOString(),
        completed: 0,
        total: course.modules.length,
        lastModule: 0,
        assessmentCompleted: false,
      };
      store.enrollments[course.id] = byLearner;
    }
    return buildState(course, store);
  });
}

export async function updateCourseProgress(
  courseId: string,
  viewed: number,
  assessmentCompleted: boolean,
  currentModule?: number,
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

  return withStore((store) => {
    const byLearner = store.enrollments[course.id] ?? {};
    const record = byLearner[DEMO_LEARNER_ID];
    if (!isEnrolled(record)) return { ok: false, reason: "not-enrolled" } as const;

    record.completed = Math.max(record.completed, viewed);
    record.total = course.modules.length;
    record.lastModule =
      currentModule ?? Math.min(Math.max(viewed - 1, 0), Math.max(course.modules.length - 1, 0));
    record.assessmentCompleted = record.assessmentCompleted || assessmentCompleted;
    store.enrollments[course.id] = byLearner;

    return { ok: true, state: buildState(course, store) } as const;
  });
}

export async function addCourseReview(
  courseId: string,
  rating: number,
  comment: string | null,
): Promise<
  | { ok: true; state: CourseStateResponse; review: CourseReview }
  | { ok: false; reason: "not-found" | "not-enrolled" | "not-complete" | "duplicate" | "invalid-rating" | "invalid-comment" }
> {
  const course = findCourse(courseId);
  if (!course) return { ok: false, reason: "not-found" };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, reason: "invalid-rating" };
  }
  if (comment !== null && comment.length > 1200) {
    return { ok: false, reason: "invalid-comment" };
  }

  return withStore((store) => {
    const state = buildState(course, store);
    if (!state.enrollment.enrolled) return { ok: false, reason: "not-enrolled" } as const;
    if (!state.enrollment.completedAll || !state.enrollment.assessmentCompleted) {
      return { ok: false, reason: "not-complete" } as const;
    }
    if (state.enrollment.hasReviewed) return { ok: false, reason: "duplicate" } as const;

    const review: CourseReview = {
      id: `review-${course.id}-${DEMO_LEARNER_ID}`,
      courseId: course.id,
      learner: studentName,
      rating,
      comment: comment?.trim() ? comment.trim() : null,
      createdAt: new Date().toISOString(),
    };
    store.reviews.push(review);

    return { ok: true, state: buildState(course, store), review } as const;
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
    if (!store.enrollments[course.id]?.[DEMO_LEARNER_ID]?.enrolled) {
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
