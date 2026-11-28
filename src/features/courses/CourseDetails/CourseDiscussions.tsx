"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { learnerHeaders, useStudentSession } from "@/src/features/auth/session";
import type { Course } from "../courseData";
import type { CourseDiscussion, EnrollmentState } from "../types/courseState";
import styles from "./CourseDetails.module.css";

export function CourseDiscussions({
  course,
  discussions,
  enrollment,
  onPosted,
}: {
  course: Course;
  discussions: readonly CourseDiscussion[];
  enrollment?: EnrollmentState;
  onPosted: (discussion: CourseDiscussion) => void;
}) {
  const { signedIn, session } = useStudentSession();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim()) return;

    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/courses/${encodeURIComponent(course.id)}/discussions`, {
        method: "POST",
        headers: learnerHeaders({ "content-type": "application/json" }),
        body: JSON.stringify({ author: session?.email ?? "Learner", message }),
      });
      const payload = (await response.json()) as { discussion?: CourseDiscussion; error?: string };
      if (!response.ok || !payload.discussion) throw new Error(payload.error ?? "Could not post your question");

      onPosted(payload.discussion);
      setMessage("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not post your question");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className={styles.sectionCard} aria-labelledby="discussions-heading">
      <p className={styles.kicker}>Course discussions</p>
      <h2 className={styles.sectionTitle} id="discussions-heading">Discussion · {course.title}</h2>
      <p className={styles.body}>
        Questions and replies shown here belong only to this course.
      </p>

      {discussions.length === 0 ? (
        <p className={styles.empty}>No discussion posts for this course yet. Start the conversation below.</p>
      ) : (
        <ul className={styles.discussionList} role="list">
          {discussions.map((discussion) => (
            <li key={discussion.id} className={styles.discussionItem}>
              <div className={styles.discussionMeta}>
                <strong className={styles.discussionAuthor}>{discussion.author}</strong>
                <time
                  className={styles.discussionDate}
                  dateTime={discussion.createdAt}
                >
                  {new Intl.DateTimeFormat("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(new Date(discussion.createdAt))}
                </time>
              </div>
              <p className={styles.discussionMessage}>{discussion.message}</p>
            </li>
          ))}
        </ul>
      )}

      {!signedIn ? (
        <p className={styles.empty}>
          <Link className={styles.secondaryLink} href={`/auth?next=${encodeURIComponent(`/courses/${encodeURIComponent(course.id)}`)}`}>
            Sign in to join this discussion
          </Link>
        </p>
      ) : !enrollment?.enrolled ? (
        <p className={styles.empty}>Enroll in this course to post a question or reply.</p>
      ) : (
        <form className={styles.form} onSubmit={submit}>
          <label htmlFor={`discussion-message-${course.id}`}>
            Ask a question or share an answer
            <textarea
              id={`discussion-message-${course.id}`}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              maxLength={1200}
              required
              placeholder="Write a question about this course."
            />
          </label>
          <div className={styles.formActions}>
            <button className={styles.primaryButton} type="submit" disabled={pending || !message.trim()}>
              {pending ? "Posting…" : "Post to discussion"}
            </button>
            {error && <p className={styles.error} role="alert">{error}</p>}
          </div>
        </form>
      )}
    </section>
  );
}
