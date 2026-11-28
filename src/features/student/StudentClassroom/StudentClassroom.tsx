"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { activityKindLabels, courseActivities, findCourseActivity } from "@/src/features/courses/activityData";
import { assessmentQuestions, scoreAssessment } from "@/src/features/courses/assessmentData";
import type { Course } from "@/src/features/courses/courseData";
import type { CourseStateResponse, EnrollmentState } from "@/src/features/courses/types/courseState";
import { learnerHeaders } from "@/src/features/auth/session";
import { notifyCourseProgress, progressPercent, resumeActivityId } from "../useStudentRecords";
import ui from "../LearningContent.module.css";
import styles from "./StudentClassroom.module.css";

export default function StudentClassroom({ course }: { course: Course }) {
  const activities = useMemo(() => courseActivities(course), [course]);
  const activityIds = useMemo(() => activities.map((activity) => activity.id), [activities]);
  const searchParams = useSearchParams();
  const activityParam = searchParams.get("activity");

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [enrollment, setEnrollment] = useState<EnrollmentState>();
  const [activeId, setActiveId] = useState(activityIds[0] ?? "");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const panel = useRef<HTMLElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    fetch(`/api/courses/${course.id}/state`, {
      signal: controller.signal,
      headers: learnerHeaders(),
    })
      .then((response) =>
        response.ok
          ? (response.json() as Promise<CourseStateResponse>)
          : Promise.reject(new Error("We could not check your enrollment. Please try again.")),
      )
      .then((state) => {
        setEnrollment(state.enrollment);
        const resumeId = resumeActivityId(state.enrollment, activityIds);
        setActiveId(
          activityParam && activityIds.includes(activityParam)
            ? activityParam
            : resumeId ?? activityIds[0] ?? "",
        );
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(cause instanceof Error ? cause.message : "We could not check your enrollment. Please try again.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [course.id, activityIds, reloadKey, activityParam]);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    heading.current?.focus();
  }, [activeId]);

  function applyResponse(response: Response, payload: CourseStateResponse & { error?: string }): EnrollmentState {
    if (!response.ok) throw new Error(payload.error ?? "Progress could not be saved");
    return payload.enrollment;
  }

  /** Moving to an activity records where the learner stopped; it never completes it. */
  async function openActivity(id: string) {
    if (saving || !findCourseActivity(course, id) || id === activeId) return;
    const activity = findCourseActivity(course, id)!;

    setSaving(true);
    setSaveError("");
    setNotice("");
    setResult("");
    moveFocus.current = true;
    setActiveId(id);

    try {
      const response = await fetch(`/api/courses/${course.id}/progress`, {
        method: "POST",
        headers: learnerHeaders({ "content-type": "application/json" }),
        body: JSON.stringify({
          viewed: enrollment?.completedModules ?? 0,
          currentModule: activity.moduleIndex,
          currentActivity: id,
          assessmentCompleted: false,
        }),
      });
      const payload = (await response.json()) as CourseStateResponse & { error?: string };
      setEnrollment(applyResponse(response, payload));
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Your position could not be saved");
    } finally {
      setSaving(false);
    }
  }

  async function markComplete() {
    const activity = findCourseActivity(course, activeId);
    if (!activity || saving || enrollment?.completedActivityIds.includes(activity.id)) return;

    setSaving(true);
    setSaveError("");
    setNotice("");
    try {
      const response = await fetch(
        `/api/courses/${course.id}/activities/${encodeURIComponent(activity.id)}`,
        {
          method: "POST",
          headers: learnerHeaders(),
        },
      );
      const payload = (await response.json()) as CourseStateResponse & { error?: string };
      const nextEnrollment = applyResponse(response, payload);
      setEnrollment(nextEnrollment);
      setNotice("Activity marked complete.");
      notifyCourseProgress();
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Completion could not be saved");
    } finally {
      setSaving(false);
    }
  }

  async function submitAssessment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!enrollment || Object.keys(answers).length < assessmentQuestions.length) return;
    const outcome = scoreAssessment(answers);
    const activity = findCourseActivity(course, activeId);

    setSaving(true);
    setSaveError("");
    setNotice("");
    try {
      const response = await fetch(`/api/courses/${course.id}/progress`, {
        method: "POST",
        headers: learnerHeaders({ "content-type": "application/json" }),
        body: JSON.stringify({
          viewed: enrollment.completedModules,
          currentModule: activity?.moduleIndex ?? 0,
          currentActivity: activeId,
          assessmentCompleted: true,
        }),
      });
      const payload = (await response.json()) as CourseStateResponse & { error?: string };
      setEnrollment(applyResponse(response, payload));
      setResult(
        `Assessment saved: ${outcome.score} of ${outcome.total} correct. ${outcome.explanations[0] ?? ""}`,
      );
      notifyCourseProgress();
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Assessment could not be saved");
    } finally {
      setSaving(false);
    }
  }

  function retry() {
    setLoadError("");
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  function enterFullscreen() {
    if (!panel.current?.requestFullscreen) {
      setSaveError("Fullscreen is unavailable in this browser.");
      return;
    }
    void panel.current.requestFullscreen().catch(() => {
      setSaveError("Fullscreen could not be opened.");
    });
  }

  if (loading) {
    return (
      <div className={ui.page}>
        <p className={styles.status} role="status">Opening your course…</p>
      </div>
    );
  }

  const backLink = (
    <Link className={styles.back} href="/student/courses">
      ← Back to courses
    </Link>
  );

  if (loadError || !enrollment) {
    return (
      <div className={ui.page}>
        {backLink}
        <div className={styles.gate}>
          <p className={styles.eyebrow}>Student dashboard</p>
          <h1>Course unavailable</h1>
          <p>{loadError || "We could not load this course right now."}</p>
          <button
            type="button"
            className={styles.primary}
            onClick={retry}
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!enrollment.enrolled) {
    return (
      <div className={ui.page}>
        {backLink}
        <div className={styles.gate}>
          <p className={styles.eyebrow}>Student dashboard</p>
          <h1>Enroll to open this course</h1>
          <p>Lessons for <strong>{course.title}</strong> become available after enrollment.</p>
          <Link className={styles.primary} href={`/courses/${course.id}`}>
            View course and enroll <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>
    );
  }

  const activity = findCourseActivity(course, activeId) ?? activities[0];
  const completedIds = new Set(enrollment.completedActivityIds);
  const isComplete = completedIds.has(activity.id);
  const percent = progressPercent(enrollment);
  const activeIndex = activities.findIndex((item) => item.id === activity.id);
  const previous = activities[activeIndex - 1];
  const next = activities[activeIndex + 1];
  const isAssessment = activity.kind === "assessment";

  return (
    <div className={ui.page}>
      <nav className={styles.crumbs} aria-label="Breadcrumb">
        {backLink}
        <span aria-hidden="true">/</span>
        <span aria-current="page">{course.title}</span>
      </nav>

      <header className={styles.header}>
        <p className={styles.eyebrow}>Course learning</p>
        <h1>{course.title}</h1>
        <div className={styles.overview} aria-label="Course progress">
          <div className={styles.overviewNumber}>
            <strong>{percent}%</strong>
            <span>Overall progress</span>
          </div>
          <div className={styles.overviewCount}>
            <strong>
              {enrollment.completedActivities} of {enrollment.totalActivities} activities
            </strong>
            <span>Completed activities</span>
          </div>
          <div className={styles.overviewBar}>
            <label htmlFor="course-learning-progress">Progress bar</label>
            <progress
              id="course-learning-progress"
              className={ui.progress}
              value={enrollment.completedActivities}
              max={enrollment.totalActivities}
            />
          </div>
        </div>
      </header>

      <div className={styles.grid}>
        <aside className={styles.sidebar} aria-label="Course activities">
          <div className={styles.sidebarHead}>
            <h2>Course content</h2>
            <p>{enrollment.totalActivities} activities across {course.modules.length} modules</p>
          </div>

          {course.modules.map((module, moduleIndex) => {
            const moduleActivities = activities.filter((item) => item.moduleIndex === moduleIndex);

            return (
              <section key={module.id} className={styles.module}>
                <div className={styles.moduleHeader}>
                  <h3>Module {moduleIndex + 1}: {module.title}</h3>
                  <p className={styles.moduleMeta}>
                    {moduleActivities.length} {moduleActivities.length === 1 ? "activity" : "activities"}
                  </p>
                  <p className={styles.moduleDescription}>{module.description}</p>
                </div>
                <ol className={styles.activityList} role="list">
                  {moduleActivities.map((item) => {
                    const done = completedIds.has(item.id);
                    const current = item.id === activity.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          className={styles.activityButton}
                          data-state={done ? "done" : current ? "current" : "pending"}
                          aria-current={current ? "step" : undefined}
                          onClick={() => void openActivity(item.id)}
                          disabled={saving}
                        >
                          <span className={styles.activityNumber} aria-hidden="true">{item.number}</span>
                          <span className={styles.activityInfo}>
                            <span className={styles.activityTitle}>{item.title}</span>
                            <span className={styles.activityMeta}>
                              {activityKindLabels[item.kind]} · {course.duration}
                            </span>
                          </span>
                          <span className={styles.activityState}>
                            {done ? "Completed" : current ? "Current" : "Pending"}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}

          <div className={styles.sidebarLinks}>
            <Link href={`/student/assessment?course=${course.id}`}>
              Open assessment <span aria-hidden="true">↗</span>
            </Link>
            <Link href={`/courses/${course.id}`}>
              Course discussion <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </aside>

        <section className={styles.lesson} aria-labelledby="activity-title" ref={panel}>
          <div className={styles.lessonHead}>
            <p className={styles.eyebrow}>
              Activity {activity.number} of {activities.length} · {activity.moduleTitle}
            </p>
            <button type="button" className={styles.toolbarButton} onClick={enterFullscreen}>
              Fullscreen <span aria-hidden="true">⤢</span>
            </button>
          </div>

          <h2 id="activity-title" tabIndex={-1} ref={heading}>{activity.title}</h2>
          <p className={styles.lessonDescription}>{activity.moduleDescription}</p>

          <dl className={styles.activityDetails}>
            <div><dt>Type</dt><dd>{activityKindLabels[activity.kind]}</dd></div>
            <div><dt>Duration</dt><dd>{course.duration}</dd></div>
            <div><dt>Status</dt><dd>{isComplete ? "Completed" : "Not completed"}</dd></div>
          </dl>

          {activity.moduleIndex === 0 && (
            <p className={styles.body}>
              This introduction shows the learning objectives and supporting text for the course. Use the
              module navigation to move through the lesson at your own pace.
            </p>
          )}

          {activity.moduleIndex === 1 && (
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

          {!isAssessment && activity.moduleIndex > 1 && <p className={styles.body}>{course.description}</p>}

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
              <button type="submit" className={styles.secondary} disabled={saving}>
                Save assessment
              </button>
              {result && <p className={styles.result} role="status">{result}</p>}
            </form>
          )}

          <div className={styles.controls}>
            <button
              type="button"
              onClick={() => {
                if (previous) void openActivity(previous.id);
              }}
              disabled={!previous || saving}
            >
              ← Previous activity
            </button>
            <button
              type="button"
              className={styles.primary}
              onClick={() => void markComplete()}
              disabled={isComplete || saving}
            >
              {isComplete ? "Activity completed" : saving ? "Saving…" : "Mark activity complete"}
            </button>
            <button
              type="button"
              onClick={() => {
                if (next) void openActivity(next.id);
              }}
              disabled={!next || saving}
            >
              Next activity →
            </button>
          </div>

          {notice && <p className={styles.notice} role="status">{notice}</p>}
          {saveError && <p className={styles.error} role="alert">{saveError}</p>}
        </section>
      </div>
    </div>
  );
}
