import type { Course, CourseId } from "../courseData";

export type EnrollmentState = {
  enrolled: boolean;
  enrolledAt: string | null;
  completed: number;
  total: number;
  lastModule: number;
  assessmentCompleted: boolean;
  completedAll: boolean;
  hasReviewed: boolean;
  canReview: boolean;
};

export type CourseReview = {
  id: string;
  courseId: CourseId;
  learner: string;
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
