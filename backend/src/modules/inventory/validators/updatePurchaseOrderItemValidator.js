import { z } from "zod";

const updatePurchaseOrderItemValidator = z.object({
    productId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID")
        .optional(),

    quantity: z
        .number()
        .min(1, "Quantity must be at least 1")
        .optional(),

    unitCost: z
        .number()
        .min(0, "Unit cost cannot be negative")
        .optional(),
});

export default updatePurchaseOrderItemValidator;
