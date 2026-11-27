/**
 * Shared course catalog. Every course — current, newly added, or created by an
 * administrator later — is rendered by the same `/courses/[courseId]` page.
 */
export type CourseId = string;

export type CourseLessonKind = "reading" | "video" | "practice" | "assessment";

export type CourseLesson = {
  id: string;
  title: string;
  kind: CourseLessonKind;
};

export type CourseModule = {
  id: string;
  title: string;
  description: string;
  /** Lessons and activities belonging to this module only. */
  lessons: readonly CourseLesson[];
};

export type Course = {
  id: CourseId;
  /** Optional human-readable alias; both `id` and `slug` resolve the details page. */
  slug?: string;
  title: string;
  level: "Beginner" | "Intermediate" | "Advanced" | "Specialized";
  /** Optional explicit category. When absent, the catalog derives it from the title. */
  category?: string;
  objective: string;
  description: string;
  duration: string;
  weeklyCommitment: string;
  language: string;
  instructor: string | null;
  instructorProfile?: string | null;
  price: string | null;
  thumbnail: string;
  outcomes: readonly string[];
  modules: readonly CourseModule[];
};

/**
 * The classroom has one consistent lesson pattern. IDs are scoped to the
 * course so progress and curriculum items never collide between courses.
 */
function classroomModules(courseId: string): CourseModule[] {
  return [
    {
      id: `${courseId}-introduction`,
      title: "Introduction",
      description: "Learning objectives, supporting text and an orientation to the course.",
      lessons: [
        { id: `${courseId}-objectives`, title: "Learning objectives", kind: "reading" },
        { id: `${courseId}-orientation`, title: "Supporting text and orientation", kind: "reading" },
      ],
    },
    {
      id: `${courseId}-video-demonstration`,
      title: "Video demonstration",
      description: "A visual demonstration paired with captions and a written explanation.",
      lessons: [
        { id: `${courseId}-demonstration`, title: "Visual demonstration", kind: "video" },
        { id: `${courseId}-captions`, title: "Captions and written explanation", kind: "reading" },
      ],
    },
    {
      id: `${courseId}-review-and-assessment`,
      title: "Review and assessment",
      description: "A short review activity and the course assessment question.",
      lessons: [
        { id: `${courseId}-guided-practice`, title: "Guided practice", kind: "practice" },
        { id: `${courseId}-assessment`, title: "Assessment question", kind: "assessment" },
      ],
    },
  ];
}

const rslLanguage = "Rwanda Sign Language with English support";
const instructorPending = "Instructor profile will be published when confirmed.";

export const courses: readonly Course[] = [
  {
    id: "beginner",
    title: "Beginner Rwanda Sign Language",
    level: "Beginner",
    objective: "Build a foundation in everyday expressions and introductory sign language concepts.",
    description:
      "Start with the visual foundations of Rwanda Sign Language. Short demonstrations, written explanations and guided review help you practise everyday expressions at your own pace.",
    duration: "Self-paced",
    weeklyCommitment: "Flexible",
    language: rslLanguage,
    instructor: null,
    instructorProfile: instructorPending,
    price: null,
    thumbnail: "/courses/thumbnails/beginner.svg",
    outcomes: [
      "Recognise and use introductory everyday RSL expressions.",
      "Follow short visual demonstrations with captions and supporting text.",
      "Review foundational concepts through guided practice.",
    ],
    modules: classroomModules("beginner"),
  },
  {
    id: "intermediate",
    title: "Intermediate Rwanda Sign Language",
    level: "Intermediate",
    objective: "Develop vocabulary and conversational confidence through structured practice.",
    description:
      "Extend the vocabulary you already know and build confidence in everyday exchanges. Structured demonstrations and review activities connect signs to practical communication.",
    duration: "Self-paced",
    weeklyCommitment: "Flexible",
    language: rslLanguage,
    instructor: null,
    instructorProfile: instructorPending,
    price: null,
    thumbnail: "/courses/thumbnails/intermediate.svg",
    outcomes: [
      "Expand vocabulary for familiar everyday situations.",
      "Follow and respond to short visual conversations.",
      "Use structured practice to improve communication confidence.",
    ],
    modules: classroomModules("intermediate"),
  },
  {
    id: "advanced",
    title: "Advanced Rwanda Sign Language",
    level: "Advanced",
    objective: "Explore more complex communication situations and advanced learning topics.",
    description:
      "Work with more complex communication situations and refine your understanding through careful observation, captioned demonstrations and review.",
    duration: "Self-paced",
    weeklyCommitment: "Flexible",
    language: rslLanguage,
    instructor: null,
    instructorProfile: instructorPending,
    price: null,
    thumbnail: "/courses/thumbnails/advanced.svg",
    outcomes: [
      "Follow more complex signed communication situations.",
      "Connect advanced vocabulary with context and meaning.",
      "Review your understanding through guided assessment.",
    ],
    modules: classroomModules("advanced"),
  },
  {
    id: "parents-and-families",
    title: "RSL for Parents and Families",
    level: "Specialized",
    objective: "Support inclusive everyday communication among family members.",
    description:
      "A family-focused pathway for everyday inclusion. Learn how visual communication and simple signs can support understanding between family members.",
    duration: "Self-paced",
    weeklyCommitment: "Flexible",
    language: rslLanguage,
    instructor: null,
    instructorProfile: instructorPending,
    price: null,
    thumbnail: "/courses/thumbnails/parents-and-families.svg",
    outcomes: [
      "Use inclusive everyday signs with family members.",
      "Support visual understanding during routine interactions.",
      "Build confidence through short, practical review activities.",
    ],
    modules: classroomModules("parents-and-families"),
  },
  {
    id: "teachers-and-educators",
    title: "RSL for Teachers and Educators",
    level: "Specialized",
    objective: "Explore communication approaches relevant to inclusive education.",
    description:
      "Explore how visual communication and Rwanda Sign Language can support inclusive learning environments, with demonstrations and practical review.",
    duration: "Self-paced",
    weeklyCommitment: "Flexible",
    language: rslLanguage,
    instructor: null,
    instructorProfile: instructorPending,
    price: null,
    thumbnail: "/courses/thumbnails/teachers-and-educators.svg",
    outcomes: [
      "Describe communication approaches relevant to inclusive education.",
      "Use visual demonstrations to support learner understanding.",
      "Reflect on inclusive practice through guided review.",
    ],
    modules: classroomModules("teachers-and-educators"),
  },
  {
    id: "professionals",
    title: "RSL for Professionals",
    level: "Specialized",
    objective: "Explore accessible professional communication and workplace vocabulary.",
    description:
      "An accessible workplace pathway focused on professional vocabulary and visual communication strategies for more inclusive interactions.",
    duration: "Self-paced",
    weeklyCommitment: "Flexible",
    language: rslLanguage,
    instructor: null,
    instructorProfile: instructorPending,
    price: null,
    thumbnail: "/courses/thumbnails/professionals.svg",
    outcomes: [
      "Use accessible professional vocabulary in familiar workplace situations.",
      "Follow visual explanations without relying on audio.",
      "Review professional communication through practical activities.",
    ],
    modules: classroomModules("professionals"),
  },
  {
    id: "carbon-markets",
    slug: "carbon-markets-and-pricing-under-article-6",
    title: "Carbon Markets and Pricing under Article 6 of Paris Agreement",
    level: "Specialized",
    category: "Climate and policy",
    objective: "Introduce the principles of cooperative carbon markets and pricing under Article 6.",
    description:
      "An introductory pathway on carbon markets and pricing under Article 6 of the Paris Agreement. Course materials are being prepared; the details page, enrollment, progress tracking and course discussions are available now.",
    duration: "Self-paced",
    weeklyCommitment: "Flexible",
    language: "English with Rwanda Sign Language support",
    instructor: null,
    instructorProfile: instructorPending,
    price: null,
    thumbnail: "/courses/thumbnails/carbon-markets.svg",
    outcomes: [
      "Describe the purpose of cooperative approaches under Article 6.",
      "Recognise how carbon pricing and market mechanisms are used in climate policy.",
      "Review key terms and considerations for participation in carbon markets.",
    ],
    modules: classroomModules("carbon-markets"),
  },
];

/** Accepts either the stable course ID or an optional slug alias. */
export function findCourse(idOrSlug: string): Course | undefined {
  const value = idOrSlug.trim();
  return courses.find((course) => course.id === value || course.slug === value);
}

export function activityCount(course: Course): number {
  return course.modules.reduce((total, module) => total + module.lessons.length, 0);
}
