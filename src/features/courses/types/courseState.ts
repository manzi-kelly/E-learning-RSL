import type { CourseId } from "../courseData";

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

export type CourseStats = {
  enrolledLearners: number;
  reviewCount: number;
  averageRating: number | null;
  moduleCount: number;
};

export type CourseStateResponse = {
  enrollment: EnrollmentState;
  stats: CourseStats;
  reviews: readonly CourseReview[];
};
