import { z } from "zod";

const resetPasswordSchema = z.object({
    tenantId: z
        .string()
        .trim()
        .min(1, "Tenant ID is required"),

    email: z
        .string()
        .trim()
        .email("Invalid email address"),

    resetToken: z
        .string()
        .trim()
        .min(1, "Reset token is required"),

    newPassword: z
        .string()
        .min(8, "Password must be at least 8 characters"),
});

export { resetPasswordSchema };