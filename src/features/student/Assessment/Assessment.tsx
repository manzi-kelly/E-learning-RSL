"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { learnerHeaders } from "@/src/features/auth/session";
import { assessmentQuestions, scoreAssessment } from "@/src/features/courses/assessmentData";
import type { CourseStateResponse } from "@/src/features/courses/types/courseState";
import { useStudentRecords } from "../useStudentRecords";
import ui from "../LearningContent.module.css";
import styles from "./Assessment.module.css";

type AnswerState = {
  courseId: string;
  answers: Record<string, string>;
  result: string;
  saveError: string;
};

const emptyAnswers = (courseId: string): AnswerState => ({
  courseId,
  answers: {},
  result: "",
  saveError: "",
});

export default function Assessment() {
  const { records, loading, error, refresh } = useStudentRecords();
  const courseParam = useSearchParams().get("course");
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [answerState, setAnswerState] = useState<AnswerState>(emptyAnswers(""));
  const [saving, setSaving] = useState(false);

  const selectedId =
    records.find((record) => record.course.id === chosenId)?.course.id ??
    records.find((record) => record.course.id === courseParam)?.course.id ??
    records[0]?.course.id ??
    "";
  const selected = records.find((record) => record.course.id === selectedId);
  const active = answerState.courseId === selectedId ? answerState : emptyAnswers(selectedId);

  function chooseCourse(id: string) {
    setChosenId(id);
    setAnswerState(emptyAnswers(id));
  }

  function setAnswer(questionId: string, value: string) {
    const base = active.answers;
    setAnswerState({
      courseId: selectedId,
      answers: { ...base, [questionId]: value },
      result: "",
      saveError: "",
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || Object.keys(active.answers).length < assessmentQuestions.length) return;
    const outcome = scoreAssessment(active.answers);
    setSaving(true);
    setAnswerState((current) => ({ ...current, saveError: "" }));

    try {
      const response = await fetch(`/api/courses/${selected.course.id}/progress`, {
        method: "POST",
        headers: learnerHeaders({ "content-type": "application/json" }),
        body: JSON.stringify({
          viewed: selected.enrollment.completedModules,
          currentModule: selected.enrollment.lastModule,
          assessmentCompleted: true,
        }),
      });
      const payload = (await response.json()) as CourseStateResponse & { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Assessment could not be saved");
      await refresh();
      setAnswerState({
        courseId: selectedId,
        answers: active.answers,
        result: `Attempt recorded: ${outcome.score} of ${outcome.total} correct. ${outcome.explanations[0] ?? ""}`,
        saveError: "",
      });
    } catch (cause) {
      setAnswerState({
        courseId: selectedId,
        answers: active.answers,
        result: "",
        saveError: cause instanceof Error ? cause.message : "Assessment could not be saved",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={ui.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Student dashboard · Assessment</p>
        <h1>Assessment</h1>
        <p className={styles.intro}>
          Complete the short assessment for an enrolled course. Your attempt is saved in your learning
          record and can be retaken at any time.
        </p>
      </header>

      {error && <p role="alert">{error}</p>}
      {loading && <p role="status">Loading your assessments…</p>}

      {!loading && records.length === 0 ? (
        <div className={styles.empty}>
          <h2>No courses yet</h2>
          <p>Enroll in a course to see its assessment here.</p>
          <Link className={`${ui.link} ${styles.primary}`} href="/courses">
            Browse the catalogue
          </Link>
        </div>
      ) : (
        <div className={styles.layout}>
          <aside className={styles.courses} aria-label="Choose a course">
            <h2>Your courses</h2>
            <ul role="list">
              {records.map(({ course, enrollment }) => (
                <li key={course.id}>
                  <button
                    type="button"
                    aria-pressed={selectedId === course.id}
                    onClick={() => chooseCourse(course.id)}
                  >
                    <span className={styles.courseTitle}>{course.title}</span>
                    <span className={styles.courseStatus}>
                      {enrollment.assessmentCompleted ? "Attempt recorded" : "Not started"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <section className={styles.panel} aria-labelledby="assessment-title">
            {selected ? (
              <>
                <div className={styles.panelHead}>
                  <div>
                    <p className={styles.eyebrow}>{selected.course.level} · {selected.course.modules.length} modules</p>
                    <h2 id="assessment-title">{selected.course.title}</h2>
                  </div>
                  <span className={styles.badge}>
                    {selected.enrollment.assessmentCompleted ? "Attempt recorded" : "Not started"}
                  </span>
                </div>

                <form className={styles.quiz} onSubmit={submit}>
                  {assessmentQuestions.map((question, index) => (
                    <fieldset key={question.id}>
                      <legend>
                        <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span> {question.prompt}
                      </legend>
                      {question.answers.map((option) => (
                        <label key={option.value}>
                          <input
                            type="radio"
                            name={`assessment-${question.id}`}
                            value={option.value}
                            checked={active.answers[question.id] === option.value}
                            required
                            onChange={() => setAnswer(question.id, option.value)}
                          />
                          {option.label}
                        </label>
                      ))}
                    </fieldset>
                  ))}

                  <div className={styles.actions}>
                    <button type="submit" className={styles.primary} disabled={saving}>
                      {saving ? "Saving…" : "Submit assessment"}
                    </button>
                    <Link className={styles.secondary} href={`/learn/${encodeURIComponent(selected.course.id)}`}>
                      Back to lesson
                    </Link>
                  </div>

                  {active.saveError && <p className={styles.error} role="alert">{active.saveError}</p>}
                  {active.result && <p className={styles.result} role="status">{active.result}</p>}
                </form>
              </>
            ) : (
              <p className={styles.emptyText}>Select a course to see its assessment.</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
