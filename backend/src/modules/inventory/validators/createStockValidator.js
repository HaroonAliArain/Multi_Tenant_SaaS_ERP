import { z } from "zod";

const createStockValidator = z.object({
    productId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID"),

    warehouseId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid warehouse ID"),

    quantity: z
        .number()
        .min(0, "Quantity cannot be negative")
        .optional(),

    reservedQuantity: z
        .number()
        .min(0, "Reserved quantity cannot be negative")
        .optional(),
});

export default createStockValidator;
