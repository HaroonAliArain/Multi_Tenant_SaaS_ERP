import { z } from "zod";

const updateNotificationValidator = z.object({
    title: z
        .string()
        .trim()
        .min(1, "Title is required")
        .max(200, "Title cannot exceed 200 characters")
        .optional(),

    message: z
        .string()
        .trim()
        .min(1, "Message is required")
        .optional(),

    type: z
        .enum(["leave", "task", "payroll", "announcement", "system"])
        .optional(),

    referenceId: z
        .string()
        .min(1, "Reference ID is required")
        .optional(),

    referenceType: z
        .string()
        .trim()
        .optional(),
});

export default updateNotificationValidator;