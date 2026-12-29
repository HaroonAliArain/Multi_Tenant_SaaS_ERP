import { z } from "zod";

const createPurchaseOrderItemValidator = z.object({
    purchaseOrderId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid purchase order ID"),

    productId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID"),

    quantity: z
        .number({ required_error: "Quantity is required" })
        .min(1, "Quantity must be at least 1"),

    unitCost: z
        .number({ required_error: "Unit cost is required" })
        .min(0, "Unit cost cannot be negative"),
});

export default createPurchaseOrderItemValidator;
