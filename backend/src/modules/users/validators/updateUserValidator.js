import { z } from "zod";

const updateUserValidator = z.object({
    firstName: z
        .string()
        .trim()
        .min(1, "First name is required")
        .max(50, "First name must not exceed 50 characters")
        .optional(),

    lastName: z
        .string()
        .trim()
        .min(1, "Last name is required")
        .max(50, "Last name must not exceed 50 characters")
        .optional(),

    email: z
        .string()
        .trim()
        .email("Invalid email address")
        .max(255, "Email must not exceed 255 characters")
        .transform((value) => value.toLowerCase())
        .optional(),

    role: z
        .enum([
            "company_owner",
            "hr_manager",
            "project_manager",
            "employee",
        ])
        .optional(),
})
    .refine((data) => Object.keys(data).length > 0,
        {
            message: "At least one field is required",
        }
    );

export default updateUserValidator;