import { z } from "zod";

const updateCategoryValidator = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Category name cannot be empty")
        .optional(),

    description: z
        .string()
        .trim()
        .optional(),

    isActive: z
        .boolean()
        .optional(),
});

export default updateCategoryValidator;