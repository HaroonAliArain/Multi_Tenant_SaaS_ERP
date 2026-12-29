import { z } from "zod";

const updateStockValidator = z.object({
    quantity: z
        .number()
        .min(0, "Quantity cannot be negative")
        .optional(),

    reservedQuantity: z
        .number()
        .min(0, "Reserved quantity cannot be negative")
        .optional(),
});

export default updateStockValidator;
