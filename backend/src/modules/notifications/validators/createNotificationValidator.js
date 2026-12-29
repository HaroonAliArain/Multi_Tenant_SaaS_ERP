import { z } from "zod";

const createNotificationValidator = z.object({
    userId: z.string().min(1, "User ID is required"),

    title: z
        .string()
        .trim()
        .min(1, "Title is required")
        .max(200, "Title cannot exceed 200 characters"),

    message: z
        .string()
        .trim()
        .min(1, "Message is required"),

    type: z.enum(["leave", "task", "payroll", "announcement", "system"]),

    referenceId: z.string().min(1).optional(),

    referenceType: z
        .string()
        .trim()
        .optional(),
});

export default createNotificationValidator;