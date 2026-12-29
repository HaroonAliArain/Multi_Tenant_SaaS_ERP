import { z } from "zod";

const registerTenantValidator = z.object({
    companyName: z
        .string()
        .trim()
        .min(1, "Company name is required")
        .max(150, "Company name must not exceed 150 characters"),

    owner: z.object({
        firstName: z
            .string()
            .trim()
            .min(1, "Owner first name is required")
            .max(50, "Owner first name must not exceed 50 characters"),

        lastName: z
            .string()
            .trim()
            .min(1, "Owner last name is required")
            .max(50, "Owner last name must not exceed 50 characters"),

        email: z
            .string()
            .trim()
            .email("Owner email must be valid")
            .toLowerCase(),

        password: z
            .string()
            .min(8, "Owner password must be at least 8 characters long"),
    }),
});

export default registerTenantValidator;