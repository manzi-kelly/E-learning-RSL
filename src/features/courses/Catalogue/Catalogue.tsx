"use client";

import { useEffect, useMemo, useState } from "react";
import { learnerHeaders } from "@/src/features/auth/session";
import { CourseCard, type CourseEnrollmentView } from "../CourseCard/CourseCard";
import { courses as catalogCourses, type Course } from "../courseData";
import type { CourseStateResponse, CourseStats, EnrollmentState } from "../types/courseState";
import styles from "./Catalogue.module.css";

const LEVEL_OPTIONS: readonly { value: Course["level"] | "all"; label: string }[] = [
  { value: "all", label: "All Levels" },
  { value: "Beginner", label: "Beginner" },
  { value: "Intermediate", label: "Intermediate" },
  { value: "Advanced", label: "Advanced" },
  { value: "Specialized", label: "Specialized" },
];

type CourseStateInfo = {
  enrollment?: EnrollmentState;
  stats?: CourseStats;
};

/**
 * The current course model does not store a separate category, so categories
 * are derived from existing course data. A course with an explicit `category`
 * is also supported, which keeps the sidebar dynamic as new courses are added.
 */
function categoryFor(course: Course): string {
  const explicit = course.category?.trim();
  if (explicit) return explicit;

  const audience = course.title.match(/^RSL for\s+(.+)$/i)?.[1]?.trim();
  if (audience) return audience;

  const levelPrefix = new RegExp(`^${course.level}\\s+`, "i");
  return course.title.replace(levelPrefix, "").trim() || course.level;
}

function searchTextFor(course: Course): string {
  return [
    course.title,
    course.level,
    categoryFor(course),
    course.objective,
    course.description,
    course.duration,
    ...course.outcomes,
    ...course.modules.flatMap((module) => [module.title, module.description]),
  ]
    .join(" ")
    .toLocaleLowerCase();
}

/**
 * Personal enrollment status is kept separate from the total learner count.
 * It only appears when the current learner is actually enrolled.
 */
function personalEnrollmentStatus(
  enrollment: EnrollmentState | undefined,
  loaded: boolean,
): CourseEnrollmentView | undefined {
  if (!loaded || !enrollment?.enrolled) return undefined;
  if (enrollment.completedAll) return { label: "Completed", tone: "complete" };
  return { label: "Enrolled", tone: "active" };
}

export function Catalogue() {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<Course["level"] | "all">("all");
  const [category, setCategory] = useState("all");
  const [stateById, setStateById] = useState<Record<string, CourseStateInfo | undefined>>({});
  const [stateLoaded, setStateLoaded] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const categories = useMemo(
    () => Array.from(new Set(catalogCourses.map(categoryFor))).sort((a, b) => a.localeCompare(b)),
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    void Promise.all(
      catalogCourses.map(async (course) => {
        try {
          const response = await fetch(`/api/courses/${course.id}/state`, {
            signal: controller.signal,
            headers: learnerHeaders(),
          });
          if (!response.ok) return [course.id, undefined] as const;

          const payload = (await response.json()) as CourseStateResponse;
          return [
            course.id,
            { enrollment: payload.enrollment, stats: payload.stats },
          ] as const;
        } catch {
          return [course.id, undefined] as const;
        }
      }),
    ).then((entries) => {
      if (!active) return;
      setStateById(Object.fromEntries(entries));
      setStateLoaded(true);
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const hasFilters = normalizedQuery.length > 0 || level !== "all" || category !== "all";

  const activeFilterCount =
    (normalizedQuery ? 1 : 0) + (level !== "all" ? 1 : 0) + (category !== "all" ? 1 : 0);

  const visibleCourses = useMemo(
    () =>
      catalogCourses.filter((course) => {
        if (level !== "all" && course.level !== level) return false;
        if (category !== "all" && categoryFor(course) !== category) return false;
        if (!normalizedQuery) return true;
        return searchTextFor(course).includes(normalizedQuery);
      }),
    [category, level, normalizedQuery],
  );

  function clearFilters() {
    setQuery("");
    setLevel("all");
    setCategory("all");
  }

  function enrollmentCountFor(courseId: string): number | null | undefined {
    if (!stateLoaded) return undefined;
    return stateById[courseId]?.stats?.enrolledLearners ?? null;
  }

  const resultLabel = `${visibleCourses.length} ${visibleCourses.length === 1 ? "course" : "courses"} found`;

  return (
    <div className={styles.page}>
      <h1 className={styles.srOnly}>Courses and learning pathways</h1>

      <section className={styles.searchSection} aria-label="Course search">
        <div className={styles.searchInner}>
          <form
            className={styles.searchForm}
            role="search"
            aria-label="Search courses"
            onSubmit={(event) => {
              event.preventDefault();
              setQuery(query.trim());
            }}
          >
            <label className={styles.srOnly} htmlFor="course-search">
              Search by course name, topic, or keyword
            </label>
            <div className={styles.searchField}>
              <svg className={styles.searchIcon} viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle cx="8.75" cy="8.75" r="5.75" stroke="currentColor" strokeWidth="1.7" />
                <path d="m13 13 4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
              <input
                id="course-search"
                className={styles.searchInput}
                type="search"
                placeholder="Search by course name, topic, or keyword..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                autoComplete="off"
              />
            </div>
            <button className={styles.searchButton} type="submit">
              Search
            </button>
          </form>
        </div>
      </section>

      <section className={styles.levelSection} aria-label="Filter courses by level">
        <div className={styles.levelInner}>
          <span className={styles.levelLabel} id="level-filter-label">LEVEL:</span>
          <div className={styles.levelOptions} role="group" aria-labelledby="level-filter-label">
            {LEVEL_OPTIONS.map((option) => (
              <button
                key={option.value}
                className={styles.levelButton}
                type="button"
                data-active={level === option.value}
                aria-pressed={level === option.value}
                onClick={() => setLevel(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className={styles.contentShell}>
        <div className={styles.resultsHeader}>
          <p className={styles.resultCount} role="status" aria-live="polite">
            {resultLabel}
          </p>
          <div className={styles.headerActions}>
            <button
              className={styles.headerClear}
              type="button"
              onClick={clearFilters}
              disabled={!hasFilters}
            >
              Clear filters
            </button>
            <button
              className={styles.mobileFilterToggle}
              type="button"
              aria-controls="catalog-filters"
              aria-expanded={mobileFiltersOpen}
              onClick={() => setMobileFiltersOpen((open) => !open)}
            >
              Filters
              {activeFilterCount > 0 && (
                <span className={styles.filterCount}>{activeFilterCount}</span>
              )}
            </button>
          </div>
        </div>

        <div className={styles.layout}>
          <aside
            id="catalog-filters"
            className={styles.sidebar}
            data-open={mobileFiltersOpen}
            aria-label="Course filters"
          >
            <h2 className={styles.sidebarTitle}>Filters</h2>

            <fieldset className={styles.filterGroup}>
              <legend className={styles.filterLegend}>Category</legend>
              <div className={styles.filterList}>
                {[
                  { value: "all", label: "All Categories" },
                  ...categories.map((item) => ({ value: item, label: item })),
                ].map((option) => (
                  <label
                    key={option.value}
                    className={styles.filterOption}
                    data-active={category === option.value}
                  >
                    <input
                      type="radio"
                      name="course-category"
                      value={option.value}
                      checked={category === option.value}
                      onChange={() => setCategory(option.value)}
                    />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className={styles.filterGroup}>
              <legend className={styles.filterLegend}>Level</legend>
              <div className={styles.filterList}>
                {LEVEL_OPTIONS.map((option) => (
                  <label
                    key={option.value}
                    className={styles.filterOption}
                    data-active={level === option.value}
                  >
                    <input
                      type="radio"
                      name="course-level-filter"
                      value={option.value}
                      checked={level === option.value}
                      onChange={() => setLevel(option.value)}
                    />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <button
              className={styles.sidebarClear}
              type="button"
              onClick={clearFilters}
              disabled={!hasFilters}
            >
              Clear filters
            </button>
          </aside>

          <div className={styles.results}>
            {visibleCourses.length > 0 ? (
              <ul className={styles.grid} role="list">
                {visibleCourses.map((course) => (
                  <li key={course.id} className={styles.gridItem}>
                    <CourseCard
                      course={course}
                      enrollmentCount={enrollmentCountFor(course.id)}
                      personalStatus={personalEnrollmentStatus(
                        stateById[course.id]?.enrollment,
                        stateLoaded,
                      )}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <div className={styles.empty} role="status">
                <span className={styles.emptyIcon} aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.7" />
                    <path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  </svg>
                </span>
                <p className={styles.emptyText}>
                  No courses found. Try another search or clear your filters.
                </p>
                <button className={styles.emptyAction} type="button" onClick={clearFilters}>
                  Clear filters
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
