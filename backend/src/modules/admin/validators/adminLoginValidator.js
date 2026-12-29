import { z } from "zod";

const adminLoginValidator = z.object({
    email: z
        .string()
        .trim()
        .email("Admin email must be valid")
        .toLowerCase(),

    password: z
        .string()
        .min(8, "Admin password must be at least 8 characters long"),
});

export default adminLoginValidator;