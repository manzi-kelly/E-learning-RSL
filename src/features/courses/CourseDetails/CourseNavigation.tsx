"use client";

import styles from "./CourseDetails.module.css";

export type CourseTab = "overview" | "curriculum" | "discussions";

const tabs: readonly { id: CourseTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "curriculum", label: "Curriculum" },
  { id: "discussions", label: "Discussions" },
];

export function CourseNavigation({
  active,
  onChange,
}: {
  active: CourseTab;
  onChange: (tab: CourseTab) => void;
}) {
  return (
    <nav className={styles.tabs} role="tablist" aria-label="Course sections">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          id={`course-tab-${tab.id}`}
          aria-controls={`course-panel-${tab.id}`}
          aria-selected={active === tab.id}
          data-active={active === tab.id}
          className={styles.tab}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
