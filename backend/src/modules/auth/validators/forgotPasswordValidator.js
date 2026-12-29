import { z } from "zod";

const forgotPasswordSchema = z.object({
    tenantId: z
        .string()
        .trim()
        .min(1, "Tenant ID is required"),

    email: z
        .string()
        .trim()
        .email("Invalid email address"),
});

export { forgotPasswordSchema };