import { z } from "zod";

const updateFinanceTransactionStatusValidator = z.object({
    status: z.enum(
        ["pending", "completed", "cancelled"],
        { message: "Invalid finance transaction status" }
    ),
});

export default updateFinanceTransactionStatusValidator;