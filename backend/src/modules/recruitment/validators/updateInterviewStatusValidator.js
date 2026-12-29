import { z } from "zod";

const updateInterviewStatusValidator = z.object({
    status: z.enum(["scheduled", "completed", "cancelled", "rescheduled"]),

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

export default updateInterviewStatusValidator;