import { z } from "zod";

const updateUserStatusValidator = z.object({
    isActive: z.boolean(),
});

export default updateUserStatusValidator;