import { z } from "zod";

const updateJobOpeningValidator = z
    .object({
        title: z.string()
        .trim()
        .min(1, "Job title is required")
        .optional(),

        departmentId: z
            .string()
            .regex(/^[0-9a-fA-F]{24}$/, "Invalid department ID")
            .optional(),

        designationId: z
            .string()
            .regex(/^[0-9a-fA-F]{24}$/, "Invalid designation ID")
            .optional(),

        description: z
            .string()
            .trim()
            .min(1, "Job description is required")
            .optional(),

        requirements: z
            .string()
            .trim()
            .min(1, "Job requirements are required")
            .optional(),

        employmentType: z
            .enum(["full_time", "part_time", "contract", "internship", "temporary"])
            .optional(),

        location: z.string().trim().min(1, "Job location is required").optional(),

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
            .min(1, "At least one vacancy is required")
            .optional(),

        applicationDeadline: z
            .string()
            .datetime("Invalid application deadline")
            .optional(),
    })
    .refine(
        (data) => data.salaryMin === undefined || data.salaryMax === undefined || data.salaryMin <= data.salaryMax,
        {
            message: "Minimum salary cannot be greater than maximum salary",
            path: ["salaryMin"],
        }
    );

export default updateJobOpeningValidator;