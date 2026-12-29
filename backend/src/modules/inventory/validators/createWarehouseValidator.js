import { z } from "zod";

const createWarehouseValidator = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Warehouse name is required"),

    code: z
        .string()
        .trim()
        .min(1, "Warehouse code is required"),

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

export default createWarehouseValidator;