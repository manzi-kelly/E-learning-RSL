"use client";

import { useState, type FormEvent } from "react";
import { learnerHeaders } from "@/src/features/auth/session";
import type { Course } from "../courseData";
import type { CourseStateResponse, EnrollmentState } from "../types/courseState";
import styles from "./CourseDetails.module.css";

export function CourseFeedback({
  course,
  enrollment,
  onSubmitted,
}: {
  course: Course;
  enrollment: EnrollmentState;
  onSubmitted: (state: CourseStateResponse) => void;
}) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submitFeedback(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch(`/api/courses/${encodeURIComponent(course.id)}/reviews`, {
        method: "POST",
        headers: learnerHeaders({ "content-type": "application/json" }),
        body: JSON.stringify({ rating, comment: comment.trim() }),
      });
      const payload = (await response.json()) as CourseStateResponse & {
        error?: string;
        state?: CourseStateResponse;
      };
      if (!response.ok || !payload.state) {
        throw new Error(payload.error ?? "Your feedback could not be saved");
      }

      onSubmitted(payload.state);
      setRating(0);
      setComment("");
      setMessage("Thank you. Your feedback has been submitted.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your feedback could not be saved");
    } finally {
      setPending(false);
    }
  }

  if (!enrollment.completedAll) return null;

  const commentId = `feedback-comment-${course.id}`;

  if (enrollment.hasReviewed) {
    return (
      <section className={styles.section} aria-labelledby="feedback-heading">
        <p className={styles.kicker}>Course feedback</p>
        <h2 className={styles.sectionTitle} id="feedback-heading">Thank you</h2>
        <p className={styles.empty}>
          {message || "You have already submitted feedback for this course. Thank you for helping us improve it."}
        </p>
      </section>
    );
  }

  return (
    <section className={styles.section} aria-labelledby="feedback-heading">
      <p className={styles.kicker}>Course feedback</p>
      <h2 className={styles.sectionTitle} id="feedback-heading">How was this course?</h2>
      <p className={styles.body}>
        You have completed this course. Share your experience in English to help us improve future lessons.
      </p>

      <form className={styles.form} onSubmit={submitFeedback}>
        <fieldset disabled={pending}>
          <legend className={styles.srOnly}>Submit course feedback</legend>
          <fieldset className={styles.ratingFieldset}>
            <legend>Your rating</legend>
            <span className={styles.ratingInput}>
              {[1, 2, 3, 4, 5].map((value) => (
                <label key={value}>
                  <input
                    type="radio"
                    name={`feedback-rating-${course.id}`}
                    value={value}
                    checked={rating === value}
                    onChange={() => setRating(value)}
                    required
                  />
                  <span aria-hidden="true">★</span>
                  <span className={styles.srOnly}>{value} star{value === 1 ? "" : "s"}</span>
                </label>
              ))}
            </span>
          </fieldset>
          <label htmlFor={commentId}>
            Your feedback
            <textarea
              id={commentId}
              value={comment}
              required
              maxLength={1200}
              rows={4}
              placeholder="What was useful? What should we improve?"
              onChange={(event) => setComment(event.target.value)}
            />
          </label>
          <div className={styles.formActions}>
            <button
              className={styles.primaryButton}
              type="submit"
              disabled={pending || rating === 0 || !comment.trim()}
            >
              {pending ? "Submitting…" : "Submit feedback"}
            </button>
            {error && <p className={styles.error} role="alert">{error}</p>}
            {message && <p className={styles.enrollmentNote} role="status">{message}</p>}
          </div>
        </fieldset>
      </form>
    </section>
  );
}
