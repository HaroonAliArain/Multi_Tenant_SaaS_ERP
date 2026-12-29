import { z } from "zod";

const updateProductValidator = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Product name cannot be empty")
        .optional(),

    description: z
        .string()
        .trim()
        .optional(),

    sku: z
        .string()
        .trim()
        .min(1, "SKU cannot be empty")
        .optional(),

    categoryId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid category ID")
        .optional(),

    warehouseId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid warehouse ID")
        .optional(),

    supplierId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid supplier ID")
        .optional(),

    unitPrice: z
        .number()
        .min(0, "Unit price cannot be negative")
        .optional(),

    costPrice: z
        .number()
        .min(0, "Cost price cannot be negative")
        .optional(),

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
        .min(1, "Unit of measurement cannot be empty")
        .optional(),

    images: z
        .array(z.string().trim())
        .optional(),

    isActive: z
        .boolean()
        .optional(),
});

export default updateProductValidator;
