import { z } from "zod";

const purchaseOrderItemInputValidator = z.object({
    productId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID"),

    quantity: z
        .number()
        .min(1, "Quantity must be at least 1"),

    unitCost: z
        .number()
        .min(0, "Unit cost cannot be negative"),
});

const updatePurchaseOrderValidator = z.object({
    supplierId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid supplier ID")
        .optional(),

    warehouseId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid warehouse ID")
        .optional(),

    orderNumber: z
        .string()
        .trim()
        .min(1, "Order number cannot be empty")
        .optional(),

    orderDate: z
        .string()
        .or(z.date())
        .optional(),

    expectedDate: z
        .string()
        .or(z.date())
        .optional(),

    status: z
        .enum(["draft", "pending", "approved", "received", "cancelled"], 
            { message: "Invalid purchase order status" }
        )
        .optional(),

    subtotal: z
        .number()
        .min(0, "Subtotal cannot be negative")
        .optional(),

    tax: z
        .number()
        .min(0, "Tax cannot be negative")
        .optional(),

    discount: z
        .number()
        .min(0, "Discount cannot be negative")
        .optional(),

    total: z
        .number()
        .min(0, "Total cannot be negative")
        .optional(),

    notes: z
        .string()
        .trim()
        .optional(),

    items: z
        .array(purchaseOrderItemInputValidator)
        .optional(),
});

export default updatePurchaseOrderValidator;
