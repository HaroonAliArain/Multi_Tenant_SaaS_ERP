import { z } from "zod";

const updatePurchaseOrderStatusValidator = z.object({
    status: z
        .enum(["draft", "pending", "approved", "received", "cancelled"], {
            required_error: "Status is required",
            message: "Invalid purchase order status",
        }),
});

export default updatePurchaseOrderStatusValidator;
