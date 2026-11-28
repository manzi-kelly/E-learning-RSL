"use client";

import styles from "./CourseLearning.module.css";

export function SlideControls({
  slideIndex,
  slideCount,
  playing,
  hasNextActivity,
  onPrevious,
  onNext,
  onTogglePlay,
}: {
  slideIndex: number;
  slideCount: number;
  playing: boolean;
  hasNextActivity: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onTogglePlay: () => void;
}) {
  const progress = slideCount > 0 ? ((slideIndex + 1) / slideCount) * 100 : 0;
  const onLastSlide = slideIndex >= slideCount - 1;

  return (
    <div className={styles.slideControls}>
      <button
        type="button"
        className={styles.controlButton}
        onClick={onPrevious}
        disabled={slideIndex === 0}
      >
        <span aria-hidden="true">←</span> Previous
      </button>

      <div
        className={styles.slideProgress}
        role="progressbar"
        aria-label="Slide progress"
        aria-valuemin={1}
        aria-valuemax={Math.max(slideCount, 1)}
        aria-valuenow={slideIndex + 1}
      >
        <span style={{ width: `${progress}%` }} />
      </div>

      <button
        type="button"
        className={styles.playButton}
        onClick={onTogglePlay}
        aria-label={playing ? "Pause slides and video" : "Play slides and video"}
        aria-pressed={playing}
      >
        <span aria-hidden="true">{playing ? "❚❚" : "▶"}</span>
      </button>

      <button type="button" className={styles.nextButton} onClick={onNext}>
        {onLastSlide && hasNextActivity ? "Next activity" : "Next"}
        <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}
