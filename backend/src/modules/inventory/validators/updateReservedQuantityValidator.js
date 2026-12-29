import { z } from "zod";

const updateReservedQuantityValidator = z.object({
    reservedQuantity: z
        .number({
            required_error: "Reserved quantity is required",
            invalid_type_error: "Reserved quantity must be a number",
        })
        .min(0, "Reserved quantity cannot be negative"),
});

export default updateReservedQuantityValidator;
