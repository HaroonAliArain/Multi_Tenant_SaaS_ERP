import { z } from "zod";

const createInterviewValidator = z.object({
    applicationId: z
        .string()
        .min(1, "Application ID is required"),

    interviewerId: z
        .string()
        .min(1, "Interviewer ID is required"),

    type: z
        .enum([ "phone", "video", "in_person", "technical", "hr", "final"]),

    scheduledAt: z
        .string()
        .datetime("Invalid scheduled date"),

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

    status: z
        .enum(["scheduled", "completed", "cancelled", "rescheduled"])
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

export default createInterviewValidator;