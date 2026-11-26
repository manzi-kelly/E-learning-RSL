export type AssessmentQuestion = {
  id: string;
  prompt: string;
  answers: readonly { value: string; label: string }[];
  correct: string;
  explanation: string;
};

/** Short, shared question set used in the dashboard lesson and Assessment page. */
export const assessmentQuestions: readonly AssessmentQuestion[] = [
  {
    id: "follow-without-audio",
    prompt: "How can you follow a lesson without relying on audio?",
    answers: [
      { value: "captions", label: "Look for captions and the written explanation." },
      { value: "audio", label: "Turn up the volume for spoken instructions." },
      { value: "skip", label: "Skip the explanation and move to the next lesson." },
    ],
    correct: "captions",
    explanation: "Captions and written explanations provide information without relying on sound.",
  },
  {
    id: "visual-demonstration",
    prompt: "What should you focus on during a visual demonstration?",
    answers: [
      { value: "hands", label: "Watch the signer's hands, face and body together." },
      { value: "background", label: "Look only at the background of the video." },
      { value: "notes", label: "Read your notes instead of watching the demonstration." },
    ],
    correct: "hands",
    explanation: "Meaning is carried by handshapes, movement, facial expressions and body position.",
  },
  {
    id: "practice",
    prompt: "What is the best way to build confidence with new signs?",
    answers: [
      { value: "review", label: "Review short demonstrations and practise them regularly." },
      { value: "once", label: "Watch each lesson only once and move on." },
      { value: "memorise", label: "Memorise vocabulary without looking at how signs are used." },
    ],
    correct: "review",
    explanation: "Short, regular review with visual examples helps you remember and use new signs.",
  },
];

export function scoreAssessment(answers: Readonly<Record<string, string>>): {
  score: number;
  total: number;
  explanations: string[];
} {
  const correct = assessmentQuestions.filter((question) => answers[question.id] === question.correct);

  return {
    score: correct.length,
    total: assessmentQuestions.length,
    explanations: correct.map((question) => question.explanation),
  };
}
