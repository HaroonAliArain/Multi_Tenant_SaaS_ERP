import { z } from "zod";

const refreshTokenSchema = z.object({
    refreshToken: z
        .string()
        .trim()
        .min(1, "Refresh token is required"),
});

export { refreshTokenSchema };