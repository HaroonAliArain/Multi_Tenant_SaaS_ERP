import { z } from "zod";

const createDesignationValidator = z.object({
    title: z
        .string()
        .trim()
        .min(1, "Designation title is required")
        .max(100, "Designation title must not exceed 100 characters"),

    departmentId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid department ID"),

    level: z
        .number()
        .int("Level must be an integer")
        .min(1, "Level must be at least 1"),
});

export default createDesignationValidator;