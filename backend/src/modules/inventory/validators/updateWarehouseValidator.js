import { z } from "zod";

const updateWarehouseValidator = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Warehouse name cannot be empty")
        .optional(),

    code: z
        .string()
        .trim()
        .min(1, "Warehouse code cannot be empty")
        .optional(),

    address: z
        .string()
        .trim()
        .optional(),

    managerId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid manager ID")
        .optional(),

    isActive: z
        .boolean()
        .optional(),
});

export default updateWarehouseValidator;