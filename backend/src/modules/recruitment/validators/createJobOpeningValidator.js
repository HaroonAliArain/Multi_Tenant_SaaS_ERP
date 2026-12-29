import { z } from "zod";

const createJobOpeningValidator = z.object({
    title: z
        .string()
        .trim()
        .min(1, "Job title is required"),

    departmentId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid department ID"),

    designationId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid designation ID"),

    description: z
        .string()
        .trim()
        .min(1, "Job description is required"),

    requirements: z
        .string()
        .trim()
        .min(1, "Job requirements are required"),

    employmentType: z.enum(["full_time", "part_time", "contract", "internship", "temporary"]),

    location: z
        .string()
        .trim()
        .min(1, "Job location is required"),

    salaryMin: z
        .number()
        .min(0, "Minimum salary cannot be negative")
        .optional(),

    salaryMax: z
        .number()
        .min(0, "Maximum salary cannot be negative")
        .optional(),

    vacancies: z
        .number()
        .int("Vacancies must be a whole number")
        .min(1, "At least one vacancy is required"),

    status: z
        .enum(["draft", "open", "paused", "closed"])
        .optional(),

    applicationDeadline: z
        .string()
        .datetime("Invalid application deadline")
        .optional(),
});

export default createJobOpeningValidator;