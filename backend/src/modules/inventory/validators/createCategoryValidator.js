import { z } from "zod";

const createCategoryValidator = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Category name is required"),

    description: z
        .string()
        .trim()
        .optional(),

    isActive: z
        .boolean()
        .optional(),
});

export default createCategoryValidator;