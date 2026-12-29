import { z } from "zod";

const updateProjectValidator = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Project name cannot be empty")
        .optional(),

    description: z
        .string()
        .trim()
        .optional(),

    managerId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid manager ID")
        .optional(),

    clientId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid client ID")
        .optional(),

    teamMembers: z
        .array(z
            .string()
            .regex(/^[0-9a-fA-F]{24}$/, "Invalid team member ID"))
        .optional(),

    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    deadline: z.coerce.date().optional(),

    budget: z
        .number()
        .min(0, "Budget cannot be negative")
        .optional(),

    priority: z
        .enum(["low", "medium", "high", "critical"])
        .optional(),

    progress: z
        .number()
        .min(0, "Progress cannot be less than 0")
        .max(100, "Progress cannot be greater than 100")
        .optional(),

    tags: z
        .array(z.string().trim())
        .optional(),
})
    .refine((data) => {
        if (data.startDate && data.endDate) {
            return data.startDate <= data.endDate;
        }

        return true;
    },
        {
            message: "Start date cannot be after end date",
            path: ["endDate"],
        }
    )
    .refine((data) => {
        if (data.startDate && data.deadline) {
            return data.deadline >= data.startDate;
        }

        return true;
    },
        {
            message: "Deadline cannot be before start date",
            path: ["deadline"],
        }
    );

export default updateProjectValidator;