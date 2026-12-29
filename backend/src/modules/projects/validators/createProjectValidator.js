import { z } from "zod";

const createProjectValidator = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Project name is required"),

    description: z
        .string()
        .trim()
        .optional(),

    managerId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid manager ID"),

    clientId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid client ID"),

    teamMembers: z
        .array(z
            .string()
            .regex(/^[0-9a-fA-F]{24}$/, "Invalid team member ID")
        )
        .optional()
        .default([]),

    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    deadline: z.coerce.date(),

    budget: z
        .number()
        .min(0, "Budget cannot be negative"),

    status: z
        .enum(["planning", "active", "on_hold", "completed", "cancelled"])
        .optional()
        .default("planning"),

    priority: z
        .enum(["low", "medium", "high", "critical"])
        .optional()
        .default("medium"),

    progress: z
        .number()
        .min(0, "Progress cannot be less than 0")
        .max(100, "Progress cannot be greater than 100")
        .optional()
        .default(0),

    tags: z
        .array(z.string().trim())
        .optional()
        .default([]),
})
    .refine((data) => data.startDate <= data.endDate,
        {
            message: "Start date cannot be after end date",
            path: ["endDate"],
        }
    )
    .refine((data) => data.deadline >= data.startDate,
        {
            message: "Deadline cannot be before start date",
            path: ["deadline"],
        }
    );

export default createProjectValidator;