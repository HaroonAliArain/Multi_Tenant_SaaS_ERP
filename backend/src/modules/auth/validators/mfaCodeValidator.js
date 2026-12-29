import { z } from "zod";

const mfaCodeSchema = z.object({
    code: z.string().trim().min(6).max(64),
});

export { mfaCodeSchema };
