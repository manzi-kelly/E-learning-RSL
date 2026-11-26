"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { assessmentQuestions, scoreAssessment } from "@/src/features/courses/assessmentData";
import type { Course } from "@/src/features/courses/courseData";
import type { CourseStateResponse, EnrollmentState } from "@/src/features/courses/types/courseState";
import ui from "../LearningContent.module.css";
import styles from "./StudentClassroom.module.css";

export default function StudentClassroom({ course }: { course: Course }) {
  const lessons = course.modules;
  const [loading, setLoading] = useState(true);
  const [enrollment, setEnrollment] = useState<EnrollmentState>();
  const [step, setStep] = useState(0);
  const [visited, setVisited] = useState<number[]>([0]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState("");
  const [saveError, setSaveError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    fetch(`/api/courses/${course.id}/state`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() as Promise<CourseStateResponse> : Promise.reject()))
      .then((state) => {
        setEnrollment(state.enrollment);
        const completed = Math.min(state.enrollment.completed, lessons.length);
        setVisited(Array.from({ length: completed }, (_, index) => index));
        setStep(Math.min(state.enrollment.lastModule, lessons.length - 1));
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

  async function persist(viewedCount: number, current: number, assessmentCompleted: boolean) {
    const response = await fetch(`/api/courses/${course.id}/progress`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        viewed: viewedCount,
        currentModule: current,
        assessmentCompleted,
      }),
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
    void persist(nextVisited.length, next, false).catch((cause: unknown) => {
      setSaveError(cause instanceof Error ? cause.message : "Progress could not be saved");
    });
  }

  async function submitAssessment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (Object.keys(answers).length < assessmentQuestions.length) return;
    const outcome = scoreAssessment(answers);

    try {
      await persist(visited.length, step, true);
      setResult(
        `Assessment saved: ${outcome.score} of ${outcome.total} correct. ${outcome.explanations[0] ?? ""}`,
      );
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Assessment could not be saved");
    }
  }

  if (loading) {
    return (
      <div className={ui.page}>
        <p className={styles.status} role="status">Opening your lesson…</p>
      </div>
    );
  }

  if (!enrollment?.enrolled) {
    return (
      <div className={ui.page}>
        <div className={styles.gate}>
          <p className={styles.eyebrow}>Student dashboard</p>
          <h1>Enroll to open this lesson</h1>
          <p>Lessons for <strong>{course.title}</strong> become available after enrollment.</p>
          <Link className={styles.primary} href={`/courses/${course.id}`}>
            View course and enroll <span aria-hidden="true">↗</span>
          </Link>
          {saveError && <p className={styles.error} role="alert">{saveError}</p>}
        </div>
      </div>
    );
  }

  const lesson = lessons[step] ?? lessons[0];
  const percent = Math.round((visited.length / lessons.length) * 100);
  const isAssessment = step === lessons.length - 1;

  return (
    <div className={ui.page}>
      <nav className={styles.crumbs} aria-label="Breadcrumb">
        <Link href="/student">Student dashboard</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{course.title}</span>
      </nav>

      <header className={styles.header}>
        <p className={styles.eyebrow}>Your lesson · saved as you go</p>
        <h1>{course.title}</h1>
        <p className={styles.lead}>
          Pick up where you left off. Your progress is saved in your student dashboard, so you can return
          from My Courses at any time.
        </p>
      </header>

      <div className={styles.grid}>
        <aside className={styles.sidebar} aria-label="Course modules">
          <h2>Modules</h2>
          <ol role="list">
            {lessons.map((item, index) => (
              <li key={item.id}>
                <button
                  type="button"
                  aria-current={step === index ? "step" : undefined}
                  onClick={() => navigate(index)}
                >
                  <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span> {item.title}
                </button>
              </li>
            ))}
          </ol>

          <div className={styles.progress}>
            <label htmlFor="dashboard-course-progress">Course progress</label>
            <progress id="dashboard-course-progress" max={lessons.length} value={visited.length} />
            <p aria-live="polite">{visited.length} of {lessons.length} modules viewed · {percent}%</p>
          </div>

          <Link className={styles.secondaryLink} href={`/student/assessment?course=${course.id}`}>
            Open assessment <span aria-hidden="true">↗</span>
          </Link>
          {saveError && <p className={styles.error} role="alert">{saveError}</p>}
        </aside>

        <section className={styles.lesson} aria-labelledby="dashboard-lesson-title">
          <p className={styles.eyebrow}>Module {step + 1} of {lessons.length}</p>
          <h2 id="dashboard-lesson-title" tabIndex={-1} ref={heading}>{lesson.title}</h2>
          <p className={styles.lessonDescription}>{lesson.description}</p>

          {step === 0 && (
            <p className={styles.body}>
              This introduction shows the learning objectives and supporting text for the course. Use the
              module navigation to move through the lesson at your own pace.
            </p>
          )}

          {step > 0 && !isAssessment && (
            <>
              <figure className={styles.media}>
                <div className={styles.mediaArt} aria-hidden="true" />
                <figcaption>
                  Rwanda Sign Language visual demonstration · Captions and a written explanation accompany
                  the lesson.
                </figcaption>
              </figure>
              <dl className={styles.transcript}>
                <div><dt>Captions</dt><dd>Captions accompany the approved demonstration.</dd></div>
                <div><dt>Written explanation</dt><dd>A written explanation accompanies the demonstration.</dd></div>
              </dl>
            </>
          )}

          {isAssessment && (
            <form className={styles.quiz} onSubmit={submitAssessment}>
              <h3>Assessment</h3>
              {assessmentQuestions.map((question) => (
                <fieldset key={question.id}>
                  <legend>{question.prompt}</legend>
                  {question.answers.map((option) => (
                    <label key={option.value}>
                      <input
                        type="radio"
                        name={`student-answer-${question.id}`}
                        value={option.value}
                        checked={answers[question.id] === option.value}
                        required
                        onChange={() => {
                          setAnswers((current) => ({ ...current, [question.id]: option.value }));
                          setResult("");
                        }}
                      />
                      {option.label}
                    </label>
                  ))}
                </fieldset>
              ))}
              <button type="submit" className={styles.primary}>Save assessment</button>
              {result && <p className={styles.result} role="status">{result}</p>}
            </form>
          )}

          <div className={styles.controls}>
            <button type="button" disabled={step === 0} onClick={() => navigate(step - 1)}>
              ← Previous module
            </button>
            <button type="button" disabled={step === lessons.length - 1} onClick={() => navigate(step + 1)}>
              Next module →
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
