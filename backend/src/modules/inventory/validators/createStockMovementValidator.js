import { z } from "zod";

const createStockMovementValidator = z.object({
    productId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID"),

    warehouseId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid warehouse ID"),

    type: z
        .enum(["purchase", "sale", "return", "adjustment", "transfer_in", "transfer_out"], 
            { message: "Invalid movement type" }
        ),

    quantity: z
        .number({ required_error: "Quantity is required" })
        .positive("Quantity must be greater than zero"),

    referenceType: z
        .enum(["purchase_order", "sale", "return", "transfer", "manual"], 
            { message: "Invalid reference type" }
        )
        .optional(),

    referenceId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid reference ID")
        .optional(),

    notes: z
        .string()
        .trim()
        .optional(),
});

export default createStockMovementValidator;
