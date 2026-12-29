import { z } from "zod";

const updateDesignationStatusValidator = z.object({
    isActive: z.boolean({
        error: "isActive must be a boolean",
    }),
});

export default updateDesignationStatusValidator;