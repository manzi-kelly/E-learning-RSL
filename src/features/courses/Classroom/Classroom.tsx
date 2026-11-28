"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { learnerHeaders } from "@/src/features/auth/session";
import type { Course } from "../courseData";
import { EnrollmentButton } from "../CourseDetails/EnrollmentButton";
import type { CourseStateResponse, EnrollmentState } from "../types/courseState";
import styles from "./Classroom.module.css";

const answers = [
  { value: "captions", label: "Look for captions and the written explanation." },
  { value: "audio", label: "Turn up the volume for spoken instructions." },
  { value: "skip", label: "Skip the explanation and move to the next lesson." },
] as const;

export function Classroom({ course }: { course: Course }) {
  const lessons = course.modules;
  const [loading, setLoading] = useState(true);
  const [enrollment, setEnrollment] = useState<EnrollmentState>();
  const [step, setStep] = useState(0);
  const [visited, setVisited] = useState<number[]>([0]);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState("");
  const [saveError, setSaveError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    fetch(`/api/courses/${course.id}/state`, { signal: controller.signal, headers: learnerHeaders() })
      .then((response) => (response.ok ? response.json() as Promise<CourseStateResponse> : Promise.reject()))
      .then((state) => {
        setEnrollment(state.enrollment);
        const completed = Math.min(state.enrollment.completed, lessons.length);
        setVisited(Array.from({ length: completed }, (_, index) => index));
      })
      .catch(() => setSaveError("We could not check your enrollment. Please try again."))
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [course.id, lessons.length]);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    heading.current?.focus();
  }, [step]);

  async function persist(viewedCount: number, assessmentCompleted: boolean) {
    const response = await fetch(`/api/courses/${course.id}/progress`, {
      method: "POST",
      headers: learnerHeaders({ "content-type": "application/json" }),
      body: JSON.stringify({ viewed: viewedCount, assessmentCompleted }),
    });
    const payload = (await response.json()) as CourseStateResponse & { error?: string };
    if (!response.ok) throw new Error(payload.error ?? "Progress could not be saved");
    setEnrollment(payload.enrollment);
    setSaveError("");
  }

  function navigate(next: number) {
    if (next < 0 || next >= lessons.length || next === step) return;
    const nextVisited = visited.includes(next) ? visited : [...visited, next];
    moveFocus.current = true;
    setStep(next);
    setVisited(nextVisited);
    void persist(nextVisited.length, false).catch((cause: unknown) => {
      setSaveError(cause instanceof Error ? cause.message : "Progress could not be saved");
    });
  }

  async function checkAnswer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!answer) return;
    const correct = answer === "captions";

    try {
      await persist(visited.length, true);
      setResult(
        correct
          ? "Assessment recorded. Captions and written explanations provide information without relying on sound."
          : "Assessment attempt recorded. Review the guidance and try the question again.",
      );
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Assessment could not be saved");
    }
  }

  const breadcrumbs = (
    <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
      <Link href="/courses">Courses</Link>
      <span aria-hidden="true">/</span>
      <Link href={`/courses/${course.id}`}>{course.title}</Link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">Classroom</span>
    </nav>
  );

  if (loading) {
    return (
      <div className={styles.shell}>
        {breadcrumbs}
        <p className={styles.status} role="status">Checking enrollment…</p>
      </div>
    );
  }

  if (!enrollment?.enrolled) {
    return (
      <div className={styles.shell}>
        {breadcrumbs}
        <section className={styles.gate}>
          <p className={styles.eyebrow}>Protected classroom</p>
          <h1>Enroll to continue</h1>
          <p>
            Course lessons and the assessment for <strong>{course.title}</strong> are available after enrollment.
          </p>
          <EnrollmentButton
            courseId={course.id}
            enrollment={enrollment}
            onEnrolled={(state) => setEnrollment(state.enrollment)}
          />
          <Link className={styles.secondary} href={`/courses/${course.id}`}>
            Back to course details
          </Link>
          {saveError && <p className={styles.error} role="alert">{saveError}</p>}
        </section>
      </div>
    );
  }

  const percent = Math.round((visited.length / lessons.length) * 100);
  const readyToReview = enrollment.completedAll && enrollment.assessmentCompleted;

  return (
    <div className={styles.shell}>
      {breadcrumbs}
      <header className={styles.intro}>
        <p className={styles.eyebrow}>RSL-ELP enrolled classroom</p>
        <h1 className={styles.title}>{course.title}</h1>
        <p className={styles.lead}>
          Your progress and assessment attempt are saved by the course API after each step.
        </p>
      </header>
      <div className={styles.classroom}>
        <div className={styles.sidebar}>
          <nav aria-label="Course modules">
            <h2>Modules</h2>
            <ol role="list">
              {lessons.map((lesson, index) => (
                <li key={lesson.id}>
                  <button type="button" aria-current={step === index ? "step" : undefined} onClick={() => navigate(index)}>
                    <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span> {lesson.title}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <div className={styles.progress}>
            <label htmlFor="course-progress">Course progress</label>
            <progress id="course-progress" max={lessons.length} value={visited.length} />
            <p aria-live="polite">{visited.length} of {lessons.length} modules viewed · {percent}%</p>
          </div>
          {readyToReview && (
            <Link className={styles.reviewLink} href={`/courses/${course.id}`}>
              Course complete · Add a review
            </Link>
          )}
          {saveError && <p className={styles.error} role="alert">{saveError}</p>}
        </div>

        <section className={styles.lesson} aria-labelledby="lesson-title">
          <p className={styles.eyebrow}>Module {step + 1} of {lessons.length}</p>
          <h2 id="lesson-title" tabIndex={-1} ref={heading}>{lessons[step].title}</h2>
          <p className={styles.lessonDescription}>{lessons[step].description}</p>

          {step === 0 && (
            <p className={styles.body}>
              This introduction shows the learning objectives and supporting text for the course. Use the module navigation to move through the classroom at your own pace.
            </p>
          )}

          {step === 1 && (
            <>
              <figure className={styles.media}>
                <div className={styles.mediaArt} aria-hidden="true" />
                <figcaption>Rwanda Sign Language visual demonstration · Written explanation and captions are shown alongside the lesson.</figcaption>
              </figure>
              <dl className={styles.transcript}>
                <div><dt>Captions</dt><dd>Captions accompany the approved demonstration.</dd></div>
                <div><dt>Written explanation</dt><dd>A written explanation accompanies the demonstration.</dd></div>
              </dl>
            </>
          )}

          {step === 2 && (
            <form onSubmit={checkAnswer} className={styles.quiz}>
              <fieldset>
                <legend>Assessment: How can you follow a lesson without relying on audio?</legend>
                {answers.map((option) => (
                  <label key={option.value}>
                    <input
                      type="radio"
                      name={`course-answer-${course.id}`}
                      value={option.value}
                      checked={answer === option.value}
                      required
                      onChange={() => { setAnswer(option.value); setResult(""); }}
                    />
                    {option.label}
                  </label>
                ))}
              </fieldset>
              <button type="submit" className={styles.action}>Check answer</button>
              {result && <p className={styles.result} role="status">{result}</p>}
            </form>
          )}

          <div className={styles.controls}>
            <button type="button" disabled={step === 0} onClick={() => navigate(step - 1)}>← Previous module</button>
            <button type="button" disabled={step === lessons.length - 1} onClick={() => navigate(step + 1)}>Next module →</button>
          </div>
        </section>
      </div>
    </div>
  );
}
