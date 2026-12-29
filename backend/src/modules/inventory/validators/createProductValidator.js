import { z } from "zod";

const createProductValidator = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Product name is required"),

    description: z
        .string()
        .trim()
        .optional(),

    sku: z
        .string()
        .trim()
        .min(1, "SKU is required"),

    categoryId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid category ID"),

    warehouseId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid warehouse ID"),

    supplierId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid supplier ID"),

    unitPrice: z
        .number({ required_error: "Unit price is required" })
        .min(0, "Unit price cannot be negative"),

    costPrice: z
        .number({ required_error: "Cost price is required" })
        .min(0, "Cost price cannot be negative"),

    quantity: z
        .number()
        .min(0, "Quantity cannot be negative")
        .optional(),

    lowStockAlert: z
        .number()
        .min(0, "Low stock alert cannot be negative")
        .optional(),

    unit: z
        .string()
        .trim()
        .min(1, "Unit of measurement is required"),

    images: z
        .array(z.string().trim())
        .optional(),

    isActive: z
        .boolean()
        .optional(),
});

export default createProductValidator;
