import { z } from "zod";

const updateCategoryStatusValidator = z.object({
    isActive: z
        .boolean({ message: "isActive must be a boolean" }),
});

export default updateCategoryStatusValidator;