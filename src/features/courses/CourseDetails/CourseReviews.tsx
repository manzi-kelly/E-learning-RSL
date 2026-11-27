"use client";

import { useState, type FormEvent } from "react";
import type { Course } from "../courseData";
import type { CourseStateResponse } from "../types/courseState";
import styles from "./CourseDetails.module.css";

function Stars({ rating }: { rating: number }) {
  return (
    <span className={styles.stars} aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <span key={value} className={value <= rating ? styles.starOn : styles.starOff} aria-hidden="true">
          ★
        </span>
      ))}
    </span>
  );
}

export function CourseReviews({
  course,
  state,
  onReviewed,
}: {
  course: Course;
  state: CourseStateResponse;
  onReviewed: (state: CourseStateResponse) => void;
}) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  const enrollment = state.enrollment;
  const reviews = state.reviews;
  const eligibilityMessage = !enrollment.enrolled
    ? "Enrol and complete this course to leave a review."
    : !enrollment.completedAll
      ? "Complete every module to leave a review."
      : !enrollment.assessmentCompleted
        ? "Complete the assessment to leave a review."
        : null;

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");

    try {
      const response = await fetch(`/api/courses/${encodeURIComponent(course.id)}/reviews`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });
      const payload = (await response.json()) as CourseStateResponse & {
        error?: string;
        state?: CourseStateResponse;
      };
      if (!response.ok || !payload.state) throw new Error(payload.error ?? "Your review could not be saved");

      onReviewed(payload.state);
      setRating(0);
      setComment("");
      setMessage("Thank you. Your review has been published.");
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Your review could not be saved");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className={styles.section} aria-labelledby="reviews-heading">
      <p className={styles.kicker}>Course reviews</p>
      <h2 className={styles.sectionTitle} id="reviews-heading">Learner feedback</h2>

      {reviews.length > 0 && state.stats.averageRating !== null ? (
        <div className={styles.reviewSummary}>
          <Stars rating={Math.round(state.stats.averageRating)} />
          <span className={styles.reviewAverage}>
            {state.stats.averageRating.toFixed(1)} out of 5 · {reviews.length} review{reviews.length === 1 ? "" : "s"}
          </span>
        </div>
      ) : (
        <p className={styles.empty}>No reviews have been submitted for this course yet.</p>
      )}

      {reviews.length > 0 && (
        <ul className={styles.reviewList} role="list">
          {reviews.map((review) => (
            <li key={review.id} className={styles.reviewItem}>
              <div className={styles.reviewTop}>
                <strong>{review.learner}</strong>
                <Stars rating={review.rating} />
              </div>
              <p className={styles.reviewDate}>
                {new Intl.DateTimeFormat("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                }).format(new Date(review.createdAt))}
              </p>
              {review.comment && <p className={styles.reviewComment}>{review.comment}</p>}
            </li>
          ))}
        </ul>
      )}

      {enrollment.hasReviewed ? (
        <p className={styles.empty}>You have already reviewed this course. Thank you for your feedback.</p>
      ) : eligibilityMessage ? (
        <p className={styles.empty}>{eligibilityMessage}</p>
      ) : (
        <form className={styles.form} onSubmit={submitReview}>
          <fieldset disabled={pending}>
            <legend className={styles.srOnly}>Leave a review</legend>
            <fieldset className={styles.ratingFieldset}>
              <legend>Your rating</legend>
              <span className={styles.ratingInput}>
                {[1, 2, 3, 4, 5].map((value) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name={`rating-${course.id}`}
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
            <label htmlFor={`review-comment-${course.id}`}>
              Written review (optional)
              <textarea
                id={`review-comment-${course.id}`}
                value={comment}
                maxLength={1200}
                rows={4}
                placeholder="Share what was useful about this course."
                onChange={(event) => setComment(event.target.value)}
              />
            </label>
            <div className={styles.formActions}>
              <button className={styles.primaryButton} type="submit" disabled={pending || rating === 0}>
                {pending ? "Publishing…" : "Publish review"}
              </button>
              {message && <p className={styles.enrollmentNote} role="status">{message}</p>}
            </div>
          </fieldset>
        </form>
      )}
    </section>
  );
}
