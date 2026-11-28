"use client";

import type { RefObject } from "react";
import { activityKindLabels, type CourseActivity } from "../activityData";
import { assessmentQuestions } from "../assessmentData";
import type { Course } from "../courseData";
import type { CourseSlide } from "./slides";
import styles from "./CourseLearning.module.css";

export function ActivityViewer({
  course,
  activity,
  slide,
  slideIndex,
  slideCount,
  headingRef,
  videoRef,
  captionUrl,
  answers,
  assessmentResult,
  isFullscreen,
  onFullscreen,
  onAnswer,
  onCheckAnswer,
  onVideoEnded,
}: {
  course: Course;
  activity: CourseActivity;
  slide: CourseSlide;
  slideIndex: number;
  slideCount: number;
  headingRef: RefObject<HTMLHeadingElement | null>;
  videoRef: RefObject<HTMLVideoElement | null>;
  captionUrl: string | null;
  answers: Readonly<Record<string, string>>;
  assessmentResult: string;
  isFullscreen: boolean;
  onFullscreen: () => void;
  onAnswer: (questionId: string, value: string) => void;
  onCheckAnswer: () => void;
  onVideoEnded: () => void;
}) {
  const question = slide.questionIndex === undefined ? undefined : assessmentQuestions[slide.questionIndex];
  const checkedCount = assessmentQuestions.filter((item) => Boolean(answers[item.id])).length;

  return (
    <section className={styles.viewer} aria-label="Activity viewer">
      <div className={styles.viewerHeader}>
        <div className={styles.viewerIdentity}>
          <span className={styles.courseBadge} aria-hidden="true">
            {course.level.charAt(0)}
          </span>
          <span className={styles.viewerLabel}>
            <span className={styles.viewerLabelCourse}>{course.title}</span>
            <span className={styles.viewerLabelMeta}>
              {activity.moduleTitle} · {activityKindLabels[activity.kind]}
            </span>
          </span>
          <h1 className={styles.viewerTitle} id="activity-heading" ref={headingRef} tabIndex={-1}>
            {activity.title}
          </h1>
        </div>
        <button type="button" className={styles.fullscreenButton} onClick={onFullscreen}>
          <span aria-hidden="true">⤢</span>
          {isFullscreen ? "Exit fullscreen" : "Fullscreen"}
        </button>
      </div>

      <div className={styles.stageArea}>
        <div className={styles.stage} aria-live="polite">
          {slide.kind === "intro" && (
            <div className={styles.introSlide}>
              <div className={styles.introCopy}>
                <p className={styles.stageEyebrow}>{slide.eyebrow}</p>
                <h2 className={styles.introTitle}>{slide.title}</h2>
                <p className={styles.introDescription}>{slide.description}</p>
                <dl className={styles.introFacts}>
                  <div>
                    <dt>Level</dt>
                    <dd>{slide.level}</dd>
                  </div>
                  <div>
                    <dt>Duration</dt>
                    <dd>{slide.duration}</dd>
                  </div>
                </dl>
              </div>
              <div className={styles.levelCard}>
                <span className={styles.levelCardLabel}>Course level</span>
                <strong className={styles.levelCardValue}>{slide.level}</strong>
                <span className={styles.levelCardFoot}>{course.title}</span>
              </div>
            </div>
          )}

          {slide.kind === "text" && (
            <div className={styles.textSlide}>
              <p className={styles.stageEyebrow}>{slide.eyebrow}</p>
              <h2 className={styles.stageTitle}>{slide.title}</h2>
              {slide.body && <p className={styles.stageBody}>{slide.body}</p>}
              {slide.bullets && slide.bullets.length > 0 && (
                <ul className={styles.stageList} role="list">
                  {slide.bullets.map((bullet, index) => (
                    <li key={`${slide.id}-bullet-${index}`}>
                      <span aria-hidden="true">◆</span> {bullet}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {slide.kind === "image" && (
            <figure className={styles.imageSlide}>
              <div className={styles.imageFrame}>
                {/* Thumbnails are local course assets, not copied reference branding. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={slide.imageSrc} alt={slide.imageAlt ?? ""} />
              </div>
              <figcaption>{slide.caption}</figcaption>
            </figure>
          )}

          {slide.kind === "video" && (
            <div className={styles.videoSlide}>
              <div className={styles.videoFrame}>
                <video
                  ref={videoRef}
                  className={styles.video}
                  muted
                  playsInline
                  preload="metadata"
                  poster={course.thumbnail}
                  onEnded={onVideoEnded}
                >
                  <source src="/video1.mp4" type="video/mp4" />
                  {captionUrl && (
                    <track kind="captions" src={captionUrl} srcLang="en" label="Captions" default />
                  )}
                </video>
              </div>
              <div className={styles.videoAside}>
                <p className={styles.stageEyebrow}>{slide.eyebrow}</p>
                <h2 className={styles.videoTitle}>{slide.title}</h2>
                {slide.body && <p className={styles.videoBody}>{slide.body}</p>}
                {slide.caption && (
                  <p className={styles.videoCaption}>
                    <strong>Caption</strong> {slide.caption}
                  </p>
                )}
                {slide.bullets && slide.bullets.length > 0 && (
                  <ul className={styles.transcript} role="list">
                    {slide.bullets.map((bullet, index) => (
                      <li key={`${slide.id}-transcript-${index}`}>{bullet}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {slide.kind === "quiz" && question && (
            <form className={styles.quizSlide} onSubmit={(event) => { event.preventDefault(); onCheckAnswer(); }}>
              <p className={styles.stageEyebrow}>{slide.eyebrow}</p>
              <h2 className={styles.stageTitle}>{question.prompt}</h2>
              <fieldset className={styles.quizOptions}>
                <legend className={styles.srOnly}>Choose an answer</legend>
                {question.answers.map((option) => (
                  <label key={option.value} className={styles.quizOption}>
                    <input
                      type="radio"
                      name={`learning-answer-${question.id}`}
                      value={option.value}
                      checked={answers[question.id] === option.value}
                      onChange={() => onAnswer(question.id, option.value)}
                    />
                    <span>{option.label}</span>
                  </label>
                ))}
              </fieldset>
              <div className={styles.quizActions}>
                <button type="submit" className={styles.quizSubmit} disabled={!answers[question.id]}>
                  Check answer
                </button>
                <span className={styles.quizCount}>
                  {checkedCount} of {assessmentQuestions.length} answered
                </span>
              </div>
              {assessmentResult && <p className={styles.quizResult} role="status">{assessmentResult}</p>}
            </form>
          )}
        </div>

        <span className={styles.slideCounter} aria-hidden="true">
          {slideIndex + 1} / {slideCount}
        </span>
      </div>
    </section>
  );
}
