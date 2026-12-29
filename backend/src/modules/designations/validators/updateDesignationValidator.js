import { z } from "zod";

const updateDesignationValidator = z.object({
    title: z
        .string()
        .trim()
        .min(1, "Designation title is required")
        .max(100, "Designation title must not exceed 100 characters")
        .optional(),

    departmentId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid department ID")
        .optional(),

    level: z
        .number()
        .int("Level must be an integer")
        .min(1, "Level must be at least 1")
        .optional(),
})
    .refine((data) => data.title !== undefined || data.departmentId !== undefined || data.level !== undefined,
        { message: "At least one field is required for update" });

export default updateDesignationValidator;