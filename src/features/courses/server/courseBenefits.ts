import type { CourseBenefit } from "../types/courseState";

/**
 * Platform-wide benefits only. Certificates are still demo previews and no
 * payment processing is connected, so neither is advertised as available.
 */
export const supportedBenefits: readonly CourseBenefit[] = [
  {
    id: "lifetime-access",
    label: "Full lifetime access",
    description: "Enrolled courses stay available in your student dashboard.",
  },
  {
    id: "all-devices",
    label: "Access on all devices",
    description: "The same responsive classroom works on desktop, tablet and mobile.",
  },
  {
    id: "community-forum",
    label: "Community forum access",
    description: "Ask and answer questions in this course’s discussion tab.",
  },
];
