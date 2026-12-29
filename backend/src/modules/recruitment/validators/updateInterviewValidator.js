import { z } from "zod";

const updateInterviewValidator = z.object({
    applicationId: z
        .string()
        .min(1, "Application ID is required")
        .optional(),

    interviewerId: z
        .string()
        .min(1, "Interviewer ID is required")
        .optional(),

    type: z
        .enum(["phone", "video", "in_person", "technical", "hr", "final"])
        .optional(),

    scheduledAt: z
        .string()
        .datetime("Invalid scheduled date")
        .optional(),

    duration: z
        .number()
        .min(1, "Duration must be at least 1 minute")
        .optional(),

    location: z
        .string()
        .trim()
        .optional(),

    meetingLink: z
        .string()
        .trim()
        .url("Invalid meeting link")
        .optional(),

    feedback: z
        .string()
        .trim()
        .optional(),

    rating: z
        .number()
        .min(1)
        .max(5)
        .optional(),

    notes: z
        .string()
        .trim()
        .optional(),
});

export default updateInterviewValidator;