"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { learnerHeaders } from "@/src/features/auth/session";
import type {
  CourseDetailsResponse,
  CourseDiscussion,
  CourseStateResponse,
} from "../types/courseState";
import { CourseCurriculum } from "./CourseCurriculum";
import { CourseDiscussions } from "./CourseDiscussions";
import { CourseHeader } from "./CourseHeader";
import { CourseNavigation, type CourseTab } from "./CourseNavigation";
import { CourseOverview } from "./CourseOverview";
import styles from "./CourseDetails.module.css";

type LoadState =
  | { kind: "loading" }
  | { kind: "ready"; data: CourseDetailsResponse }
  | { kind: "missing" }
  | { kind: "error"; message: string };

/** The only course details page. Route param selects the data; UI is identical for all courses. */
export function CourseDetailsPage({ courseId }: { courseId: string }) {
  const [loaded, setLoaded] = useState<{ courseId: string; state: LoadState }>({
    courseId,
    state: { kind: "loading" },
  });
  const [tab, setTab] = useState<CourseTab>("overview");
  const [reloadKey, setReloadKey] = useState(0);
  const load = loaded.courseId === courseId ? loaded.state : { kind: "loading" } as const;

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/courses/${encodeURIComponent(courseId)}`, {
      signal: controller.signal,
      headers: learnerHeaders(),
    })
      .then(async (response) => {
        if (response.status === 404) return { kind: "missing" } as const;
        if (!response.ok) throw new Error("We could not load this course right now.");
        return { kind: "ready" as const, data: (await response.json()) as CourseDetailsResponse };
      })
      .then((result) => {
        if (!controller.signal.aborted) setLoaded({ courseId, state: result });
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setLoaded({
          courseId,
          state: {
            kind: "error",
            message: cause instanceof Error ? cause.message : "Course details are unavailable.",
          },
        });
      });

    return () => controller.abort();
  }, [courseId, reloadKey]);

  const applyState = useCallback((next: CourseStateResponse) => {
    setLoaded((current) =>
      current.state.kind === "ready"
        ? { ...current, state: { kind: "ready", data: { ...current.state.data, state: next } } }
        : current,
    );
  }, []);

  const applyDiscussion = useCallback((discussion: CourseDiscussion) => {
    setLoaded((current) =>
      current.state.kind === "ready"
        ? {
            ...current,
            state: {
              kind: "ready",
              data: {
                ...current.state.data,
                discussions: [discussion, ...current.state.data.discussions],
              },
            },
          }
        : current,
    );
  }, []);

  const breadcrumbs = (tone: "dark" | "light", title: string) => (
    <nav className={styles.breadcrumbs} data-tone={tone} aria-label="Breadcrumb">
      <Link href="/courses">Courses</Link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{title}</span>
    </nav>
  );

  if (load.kind === "loading") {
    return (
      <div className={styles.shell}>
        <div className={styles.hero}>
          <div className={styles.heroInner}>
            {breadcrumbs("dark", "Course details")}
            <div className={styles.loadingStatus} role="status">Loading course details…</div>
          </div>
        </div>
      </div>
    );
  }

  if (load.kind === "missing") {
    return (
      <div className={styles.shell}>
        <div className={styles.content}>
          <div className={styles.contentInner}>
            {breadcrumbs("light", "Course details")}
            <div className={styles.status} role="status">
              <h1>Course not found</h1>
              <p>This course is not available. Browse the course catalogue to find another pathway.</p>
              <p><Link className={styles.secondaryLink} href="/courses">View all courses</Link></p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (load.kind === "error") {
    return (
      <div className={styles.shell}>
        <div className={styles.content}>
          <div className={styles.contentInner}>
            {breadcrumbs("light", "Course details")}
            <div className={styles.status} role="alert">
              <h1>Course details are unavailable</h1>
              <p>{load.message}</p>
              <p>
                <button
                  className={styles.primaryButton}
                  type="button"
                  onClick={() => {
                    setLoaded({ courseId, state: { kind: "loading" } });
                    setReloadKey((key) => key + 1);
                  }}
                >
                  Try again
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { course, state, discussions, benefits } = load.data;
  const panelId = `course-panel-${tab}`;

  return (
    <div className={styles.shell}>
      <CourseHeader
        course={course}
        stats={state.stats}
        enrollment={state.enrollment}
        benefits={benefits}
      />

      <div className={styles.content}>
        <div className={styles.contentInner}>
          <CourseNavigation active={tab} onChange={setTab} />

          <div
            className={styles.panel}
            id={panelId}
            role="tabpanel"
            aria-labelledby={`course-tab-${tab}`}
            tabIndex={-1}
            key={tab}
          >
            {tab === "overview" && (
              <CourseOverview course={course} state={state} onSubmitted={applyState} />
            )}
            {tab === "curriculum" && (
              <CourseCurriculum course={course} enrollment={state.enrollment} />
            )}
            {tab === "discussions" && (
              <CourseDiscussions
                course={course}
                discussions={discussions}
                enrollment={state.enrollment}
                onPosted={applyDiscussion}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
