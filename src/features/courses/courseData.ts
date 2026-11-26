export type CourseId =
  | "beginner"
  | "intermediate"
  | "advanced"
  | "parents-and-families"
  | "teachers-and-educators"
  | "professionals";

export type CourseModule = {
  id: string;
  title: string;
  description: string;
};

export type Course = {
  id: CourseId;
  title: string;
  level: "Beginner" | "Intermediate" | "Advanced" | "Specialized";
  objective: string;
  description: string;
  duration: string;
  weeklyCommitment: string;
  instructor: string | null;
  price: string | null;
  thumbnail: string;
  outcomes: readonly string[];
  modules: readonly CourseModule[];
};

const classroomModules = [
  {
    id: "introduction",
    title: "Introduction",
    description: "Learning objectives, supporting text and an orientation to the course.",
  },
  {
    id: "video-demonstration",
    title: "Video demonstration",
    description: "A visual demonstration paired with captions and a written explanation.",
  },
  {
    id: "review-and-assessment",
    title: "Review and assessment",
    description: "A short review activity and the course assessment question.",
  },
] as const;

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
    instructor: null,
    price: null,
    thumbnail: "/courses/thumbnails/beginner.svg",
    outcomes: [
      "Recognise and use introductory everyday RSL expressions.",
      "Follow short visual demonstrations with captions and supporting text.",
      "Review foundational concepts through guided practice.",
    ],
    modules: classroomModules,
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
    instructor: null,
    price: null,
    thumbnail: "/courses/thumbnails/intermediate.svg",
    outcomes: [
      "Expand vocabulary for familiar everyday situations.",
      "Follow and respond to short visual conversations.",
      "Use structured practice to improve communication confidence.",
    ],
    modules: classroomModules,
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
    instructor: null,
    price: null,
    thumbnail: "/courses/thumbnails/advanced.svg",
    outcomes: [
      "Follow more complex signed communication situations.",
      "Connect advanced vocabulary with context and meaning.",
      "Review your understanding through guided assessment.",
    ],
    modules: classroomModules,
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
    instructor: null,
    price: null,
    thumbnail: "/courses/thumbnails/parents-and-families.svg",
    outcomes: [
      "Use inclusive everyday signs with family members.",
      "Support visual understanding during routine interactions.",
      "Build confidence through short, practical review activities.",
    ],
    modules: classroomModules,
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
    instructor: null,
    price: null,
    thumbnail: "/courses/thumbnails/teachers-and-educators.svg",
    outcomes: [
      "Describe communication approaches relevant to inclusive education.",
      "Use visual demonstrations to support learner understanding.",
      "Reflect on inclusive practice through guided review.",
    ],
    modules: classroomModules,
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
    instructor: null,
    price: null,
    thumbnail: "/courses/thumbnails/professionals.svg",
    outcomes: [
      "Use accessible professional vocabulary in familiar workplace situations.",
      "Follow visual explanations without relying on audio.",
      "Review professional communication through practical activities.",
    ],
    modules: classroomModules,
  },
];

export function findCourse(id: string) {
  return courses.find((course) => course.id === id);
}
