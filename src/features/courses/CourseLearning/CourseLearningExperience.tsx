"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SESSION_EVENT, learnerHeaders } from "@/src/features/auth/session";
import {
  firstIncompleteActivityId,
  notifyCourseProgress,
  progressPercent,
} from "@/src/features/student/useStudentRecords";
import { courseActivities, findCourseActivity } from "../activityData";
import { assessmentQuestions, scoreAssessment } from "../assessmentData";
import type { Course } from "../courseData";
import { CourseDiscussions } from "../CourseDetails/CourseDiscussions";
import type {
  CourseDiscussion,
  CourseStateResponse,
  EnrollmentState,
} from "../types/courseState";
import { ActivityFooter } from "./ActivityFooter";
import { ActivityViewer } from "./ActivityViewer";
import { CourseSidebar } from "./CourseSidebar";
import { CourseTopBar } from "./CourseTopBar";
import { SlideControls } from "./SlideControls";
import { buildSlides } from "./slides";
import styles from "./CourseLearning.module.css";

type ProgressPayload = CourseStateResponse & {
  enrollment?: EnrollmentState;
  state?: CourseStateResponse;
  error?: string;
};

function vttTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `00:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}.000`;
}

export function CourseLearningExperience({ course }: { course: Course }) {
  const activities = useMemo(() => courseActivities(course), [course]);
  const activityIds = useMemo(() => activities.map((activity) => activity.id), [activities]);

  const [state, setState] = useState<CourseStateResponse>();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [activeId, setActiveId] = useState(activityIds[0] ?? "");
  const [slideIndex, setSlideIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [assessmentResult, setAssessmentResult] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [discussionOpen, setDiscussionOpen] = useState(false);
  const [discussions, setDiscussions] = useState<readonly CourseDiscussion[]>([]);
  const [discussionsLoaded, setDiscussionsLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const stageFrameRef = useRef<HTMLDivElement>(null);
  const discussionCloseRef = useRef<HTMLButtonElement>(null);
  const focusHeading = useRef(false);

  const activity = findCourseActivity(course, activeId) ?? activities[0];
  const slides = useMemo(() => (activity ? buildSlides(course, activity) : []), [course, activity]);
  const activeIndex = activities.findIndex((item) => item.id === activity?.id);
  const nextActivity = activities[activeIndex + 1];
  const enrollment = state?.enrollment;
  const percent = enrollment ? progressPercent(enrollment) : 0;
  const isComplete = Boolean(enrollment?.completedActivityIds.includes(activity?.id ?? ""));
  const currentSlide = slides[slideIndex] ?? slides[0];
  const captionUrl = useMemo(() => {
    if (!slides.some((slide) => slide.kind === "video")) return null;
    const lines = [course.title, course.description, ...course.outcomes];
    const cues = lines
      .map((line, index) => `${vttTime(index * 5)} --> ${vttTime(index * 5 + 5)}\n${line}`)
      .join("\n\n");
    return `data:text/vtt;charset=utf-8,${encodeURIComponent(`WEBVTT\n\n${cues}\n`)}`;
  }, [course, slides]);

  function applyPayload(payload: ProgressPayload) {
    if (payload.state) {
      setState(payload.state);
    } else if (payload.enrollment) {
      setState((current) => (current ? { ...current, enrollment: payload.enrollment! } : current));
    }
  }

  async function recordPosition(id: string) {
    const target = findCourseActivity(course, id);
    if (!target) return;

    try {
      const response = await fetch(`/api/courses/${encodeURIComponent(course.id)}/progress`, {
        method: "POST",
        headers: learnerHeaders({ "content-type": "application/json" }),
        body: JSON.stringify({
          viewed: enrollment?.completed ?? 0,
          currentModule: target.moduleIndex,
          currentActivity: id,
          assessmentCompleted: enrollment?.assessmentCompleted ?? false,
        }),
      });
      const payload = (await response.json()) as ProgressPayload;
      if (!response.ok) throw new Error(payload.error ?? "Your position could not be saved");
      applyPayload(payload);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your position could not be saved");
    }
  }

  function openActivity(id: string) {
    if (!findCourseActivity(course, id) || id === activeId) return;
    focusHeading.current = true;
    setActiveId(id);
    setSlideIndex(0);
    setPlaying(false);
    setAnswers({});
    setAssessmentResult("");
    setNotice("");
    setError("");
    videoRef.current?.pause();
    void recordPosition(id);
  }

  function goPrevious() {
    if (slideIndex > 0) {
      setPlaying(false);
      videoRef.current?.pause();
      setSlideIndex((index) => index - 1);
    }
  }

  function goNext() {
    if (slideIndex < slides.length - 1) {
      setSlideIndex((index) => index + 1);
      return;
    }
    if (nextActivity) openActivity(nextActivity.id);
  }

  function togglePlay() {
    const next = !playing;
    if (videoRef.current) {
      if (next && currentSlide?.kind === "video") {
        void videoRef.current.play().catch(() => undefined);
      } else {
        videoRef.current.pause();
      }
    }
    setPlaying(next);
  }

  async function markComplete() {
    if (!activity || saving || isComplete) return;
    setSaving(true);
    setNotice("");
    setError("");

    try {
      const response = await fetch(
        `/api/courses/${encodeURIComponent(course.id)}/activities/${encodeURIComponent(activity.id)}`,
        { method: "POST", headers: learnerHeaders() },
      );
      const payload = (await response.json()) as ProgressPayload;
      if (!response.ok) throw new Error(payload.error ?? "Completion could not be saved");
      applyPayload(payload);
      setNotice("Activity marked complete.");
      notifyCourseProgress();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Completion could not be saved");
    } finally {
      setSaving(false);
    }
  }

  function checkAnswer() {
    if (Object.keys(answers).length < assessmentQuestions.length) {
      setAssessmentResult("Answer every question to save your assessment.");
      return;
    }

    const outcome = scoreAssessment(answers);
    setSaving(true);
    setError("");

    void (async () => {
      try {
        const response = await fetch(`/api/courses/${encodeURIComponent(course.id)}/progress`, {
          method: "POST",
          headers: learnerHeaders({ "content-type": "application/json" }),
          body: JSON.stringify({
            viewed: enrollment?.completed ?? 0,
            currentModule: activity?.moduleIndex ?? 0,
            currentActivity: activeId,
            assessmentCompleted: true,
          }),
        });
        const payload = (await response.json()) as ProgressPayload;
        if (!response.ok) throw new Error(payload.error ?? "Assessment could not be saved");
        applyPayload(payload);
        setAssessmentResult(
          `Assessment saved: ${outcome.score} of ${outcome.total} correct. ${outcome.explanations[0] ?? ""}`,
        );
        notifyCourseProgress();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Assessment could not be saved");
      } finally {
        setSaving(false);
      }
    })();
  }

  function onAnswer(questionId: string, value: string) {
    setAnswers((current) => ({ ...current, [questionId]: value }));
    setAssessmentResult("");
  }

  function onVideoEnded() {
    if (playing && slideIndex < slides.length - 1) {
      setSlideIndex((index) => index + 1);
    } else {
      setPlaying(false);
    }
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await stageFrameRef.current?.requestFullscreen();
      }
    } catch {
      setError("Fullscreen could not be opened.");
    }
  }

  async function openDiscussion() {
    const next = !discussionOpen;
    setDiscussionOpen(next);
    if (!next || discussionsLoaded) return;

    try {
      const response = await fetch(`/api/courses/${encodeURIComponent(course.id)}/discussions`, {
        headers: learnerHeaders(),
      });
      if (!response.ok) throw new Error("Could not load the discussion");
      const payload = (await response.json()) as { discussions: readonly CourseDiscussion[] };
      setDiscussions(payload.discussions);
      setDiscussionsLoaded(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load the discussion");
    }
  }

  function postDiscussion(discussion: CourseDiscussion) {
    setDiscussions((current) => [discussion, ...current]);
  }

  const goPreviousRef = useRef(goPrevious);
  const goNextRef = useRef(goNext);
  const togglePlayRef = useRef(togglePlay);
  useEffect(() => {
    goPreviousRef.current = goPrevious;
    goNextRef.current = goNext;
    togglePlayRef.current = togglePlay;
  });

  useEffect(() => {
    const controller = new AbortController();

    fetch(`/api/courses/${encodeURIComponent(course.id)}/state`, {
      signal: controller.signal,
      headers: learnerHeaders(),
    })
      .then((response) =>
        response.ok
          ? (response.json() as Promise<CourseStateResponse>)
          : Promise.reject(new Error("We could not open this course right now.")),
      )
      .then((payload) => {
        setState(payload);
        const startId = firstIncompleteActivityId(payload.enrollment, activityIds) ?? activityIds[0] ?? "";
        setActiveId(startId);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(cause instanceof Error ? cause.message : "We could not open this course right now.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [course.id, activityIds, reloadKey]);

  useEffect(() => {
    const sync = () => {
      setLoading(true);
      setReloadKey((key) => key + 1);
    };
    window.addEventListener(SESSION_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SESSION_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (focusHeading.current) {
      focusHeading.current = false;
      headingRef.current?.focus();
    }
  }, [activeId]);

  useEffect(() => {
    if (currentSlide?.kind !== "video") videoRef.current?.pause();
  }, [currentSlide?.kind]);

  useEffect(() => {
    if (!playing || reduceMotion || slideIndex >= slides.length - 1) return;
    const delay = currentSlide?.kind === "video" ? 10000 : 14000;
    const timer = window.setTimeout(() => {
      setSlideIndex((index) => Math.min(index + 1, slides.length - 1));
      if (slideIndex >= slides.length - 2) setPlaying(false);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [playing, reduceMotion, slideIndex, slides.length, currentSlide?.kind]);

  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement === stageFrameRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    if (discussionOpen) discussionCloseRef.current?.focus();
  }, [discussionOpen]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;

      if (event.key === "Escape") {
        setSidebarOpen(false);
        setDiscussionOpen(false);
        return;
      }
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (target?.closest("button, a, summary")) return;

      if (event.key === "ArrowRight") {
        event.preventDefault();
        goNextRef.current();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPreviousRef.current();
      } else if (event.key === " ") {
        event.preventDefault();
        togglePlayRef.current();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (loading) {
    return (
      <div className={styles.shell}>
        <p className={styles.status} role="status">Opening your course…</p>
      </div>
    );
  }

  if (loadError || !enrollment) {
    return (
      <div className={styles.shell}>
        <div className={styles.gate}>
          <h1>Course unavailable</h1>
          <p>{loadError || "We could not load this course right now."}</p>
          <button type="button" className={styles.gateButton} onClick={() => setReloadKey((key) => key + 1)}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!enrollment.enrolled) {
    return (
      <div className={styles.shell}>
        <div className={styles.gate}>
          <h1>Enroll to open this course</h1>
          <p>Lessons for {course.title} become available after enrollment.</p>
          <a className={styles.gateButton} href={`/courses/${encodeURIComponent(course.id)}`}>
            View course
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.shell}>
      <CourseSidebar
        course={course}
        activities={activities}
        enrollment={enrollment}
        activeId={activeId}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onSelect={openActivity}
      />

      <div className={styles.main}>
        <CourseTopBar
          courseTitle={course.title}
          percent={percent}
          discussionOpen={discussionOpen}
          onMenu={() => setSidebarOpen(true)}
          onDiscussion={() => void openDiscussion()}
        />

        {state && activity && currentSlide && (
          <main className={styles.content} id="course-learning-content">
            <div className={styles.stageFrame} ref={stageFrameRef}>
            <ActivityViewer
              course={course}
              activity={activity}
              slide={currentSlide}
              slideIndex={slideIndex}
              slideCount={slides.length}
              headingRef={headingRef}
              videoRef={videoRef}
              captionUrl={captionUrl}
              answers={answers}
              assessmentResult={assessmentResult}
              isFullscreen={isFullscreen}
              onFullscreen={() => void toggleFullscreen()}
              onAnswer={onAnswer}
              onCheckAnswer={checkAnswer}
              onVideoEnded={onVideoEnded}
            />

            <SlideControls
              slideIndex={slideIndex}
              slideCount={slides.length}
              playing={playing}
              hasNextActivity={Boolean(nextActivity)}
              onPrevious={goPrevious}
              onNext={goNext}
              onTogglePlay={togglePlay}
            />
            </div>

            <ActivityFooter
              course={course}
              activity={activity}
              isComplete={isComplete}
              saving={saving}
              notice={notice}
              error={error}
              onMarkComplete={() => void markComplete()}
            />
          </main>
        )}
      </div>

      {discussionOpen && (
        <div
          className={styles.discussionLayer}
          role="dialog"
          aria-modal="true"
          aria-labelledby="learning-discussion-title"
        >
          <button
            type="button"
            className={styles.discussionScrim}
            aria-label="Close discussion"
            onClick={() => setDiscussionOpen(false)}
          />
          <div className={styles.discussionPanel}>
            <div className={styles.discussionHead}>
              <h2 id="learning-discussion-title">Discussion · {course.title}</h2>
              <button
                type="button"
                ref={discussionCloseRef}
                className={styles.discussionClose}
                onClick={() => setDiscussionOpen(false)}
                aria-label="Close discussion"
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <CourseDiscussions
              course={course}
              discussions={discussions}
              enrollment={enrollment}
              onPosted={postDiscussion}
            />
          </div>
        </div>
      )}
    </div>
  );
}
