import { z } from "zod";

const updateTaskValidator = z.object({
    projectId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid project ID")
        .optional(),

    title: z
        .string()
        .trim()
        .min(1, "Task title cannot be empty")
        .optional(),

    description: z
        .string()
        .trim()
        .optional(),

    assigneeId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid assignee ID")
        .optional(),

    reporterId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid reporter ID")
        .optional(),

    sprintId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid sprint ID")
        .optional(),

    milestoneId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid milestone ID")
        .optional(),

    status: z
        .enum(["todo", "in_progress", "review", "done"])
        .optional(),

    priority: z
        .enum(["low", "medium", "high", "critical"])
        .optional(),

    dueDate: z
        .coerce
        .date()
        .optional(),

    estimatedHours: z
        .number()
        .min(0, "Estimated hours cannot be negative")
        .optional(),

    loggedHours: z
        .number()
        .min(0, "Logged hours cannot be negative")
        .optional(),

    tags: z
        .array(z.string().trim())
        .optional(),

    attachments: z
        .array(z.string().trim())
        .optional(),

    comments: z
        .array(
            z.object({
                userId: z
                    .string()
                    .regex(/^[0-9a-fA-F]{24}$/, "Invalid comment user ID"),

                message: z
                    .string()
                    .trim()
                    .min(1, "Comment message is required"),

                createdAt: z
                    .coerce
                    .date()
                    .optional(),
            })
        )
        .optional(),
});

export default updateTaskValidator;