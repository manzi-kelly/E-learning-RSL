/**
 * Turns the course's own curriculum into presentation slides. No course,
 * learner or marketing copy is invented here: every value comes from the
 * shared course catalog or the existing assessment question set.
 */
import { activityKindLabels, type CourseActivity } from "../activityData";
import { assessmentQuestions } from "../assessmentData";
import type { Course } from "../courseData";

export type CourseSlideKind = "intro" | "text" | "image" | "video" | "quiz";

export type CourseSlide = {
  id: string;
  kind: CourseSlideKind;
  eyebrow: string;
  title: string;
  description?: string;
  body?: string;
  bullets?: readonly string[];
  caption?: string;
  imageSrc?: string;
  imageAlt?: string;
  level?: string;
  duration?: string;
  questionIndex?: number;
};

export function buildSlides(course: Course, activity: CourseActivity): readonly CourseSlide[] {
  const slides: CourseSlide[] = [
    {
      id: `${activity.id}-intro`,
      kind: "intro",
      eyebrow: `${activityKindLabels[activity.kind]} · ${activity.moduleTitle}`,
      title: activity.title,
      description: activity.moduleDescription,
      level: course.level,
      duration: course.duration,
    },
    {
      id: `${activity.id}-module`,
      kind: "text",
      eyebrow: `${activity.moduleTitle} · ${activityKindLabels[activity.kind]}`,
      title: activity.moduleTitle,
      body: activity.moduleDescription,
      bullets: course.outcomes.slice(0, 2),
    },
  ];

  if (activity.kind === "video") {
    slides.push({
      id: `${activity.id}-video`,
      kind: "video",
      eyebrow: activity.moduleTitle,
      title: activity.title,
      body: course.description,
      caption: activity.moduleDescription,
      bullets: course.outcomes,
    });
  } else if (activity.kind === "assessment") {
    slides.push({
      id: `${activity.id}-review`,
      kind: "text",
      eyebrow: course.level,
      title: course.objective,
      body: course.description,
      bullets: course.outcomes,
    });
    assessmentQuestions.forEach((question, index) => {
      slides.push({
        id: `${activity.id}-question-${question.id}`,
        kind: "quiz",
        eyebrow: `Assessment · ${index + 1} of ${assessmentQuestions.length}`,
        title: question.prompt,
        questionIndex: index,
      });
    });
  } else {
    slides.push({
      id: `${activity.id}-visual`,
      kind: "image",
      eyebrow: activity.moduleTitle,
      title: activity.title,
      caption: activity.moduleDescription,
      imageSrc: course.thumbnail,
      imageAlt: `${activity.title} — ${course.title}`,
    });
  }

  slides.push({
    id: `${activity.id}-apply`,
    kind: "text",
    eyebrow: course.level,
    title: course.objective,
    body: course.description,
    bullets: course.outcomes.slice(-2),
  });

  return slides;
}
