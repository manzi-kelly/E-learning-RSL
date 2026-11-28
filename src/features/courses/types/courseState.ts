import type { Course, CourseId } from "../courseData";

export type EnrollmentState = {
  enrolled: boolean;
  enrolledAt: string | null;
  /** Module counts, retained for the existing curriculum and assessment views. */
  completed: number;
  total: number;
  lastModule: number;
  /** Activity counts and IDs drive course progress across the student workspace. */
  completedActivities: number;
  totalActivities: number;
  completedActivityIds: readonly string[];
  /** Last activity the learner opened or completed, used to resume a course. */
  lastActivity: string | null;
  completedModules: number;
  totalModules: number;
  assessmentCompleted: boolean;
  completedAll: boolean;
  hasReviewed: boolean;
  canReview: boolean;
};

export type CourseReview = {
  id: string;
  courseId: CourseId;
  learner: string;
  /** Present on new reviews so each student's review state stays independent. */
  learnerId?: string;
  rating: number;
  comment: string | null;
  createdAt: string;
};

export type CourseDiscussion = {
  id: string;
  courseId: CourseId;
  author: string;
  message: string;
  createdAt: string;
};

export type CourseBenefit = {
  id: string;
  label: string;
  description: string;
};

export type CourseStats = {
  enrolledLearners: number;
  reviewCount: number;
  averageRating: number | null;
  moduleCount: number;
  activityCount: number;
};

export type CourseStateResponse = {
  enrollment: EnrollmentState;
  stats: CourseStats;
  reviews: readonly CourseReview[];
};

/** Single payload used by the shared CourseDetailsPage for every course. */
export type CourseDetailsResponse = {
  course: Course;
  state: CourseStateResponse;
  discussions: readonly CourseDiscussion[];
  benefits: readonly CourseBenefit[];
};
