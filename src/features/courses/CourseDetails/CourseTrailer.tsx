import type { Course } from "../courseData";
import styles from "./CourseTrailer.module.css";

export function CourseTrailer({ course }: { course: Course }) {
  return (
    <section className={styles.card} aria-labelledby="trailer-heading">
      <div className={styles.heading}>
        <h2 id="trailer-heading">Course trailer</h2>
        <p>Same trailer for every RSL course · {course.title}</p>
      </div>
      <video
        className={styles.video}
        src="/video1.mp4"
        poster={course.thumbnail}
        controls
        playsInline
        preload="metadata"
        aria-label={`Trailer for ${course.title}`}
      >
        Your browser does not support the video element.
      </video>
      <p className={styles.caption}>
        This trailer is shared across courses and is separate from enrolled lesson materials.
      </p>
    </section>
  );
}
