
import { z } from "zod";

const createFinanceTransactionValidator = z.object({
    type: z.enum(
        ["income", "expense"],
        { message: "Invalid transaction type" }
    ),

    category: z
        .string()
        .trim()
        .min(1, "Category is required"),

    description: z
        .string()
        .trim()
        .optional(),

    amount: z
        .number()
        .positive("Amount must be greater than 0"),

    currency: z
        .string()
        .trim()
        .min(1, "Currency is required")
        .max(3, "Currency must be 3 characters or less")
        .optional(),

    transactionDate: z
        .coerce
        .date(),

    paymentMethod: z
        .enum(["cash", "bank_transfer", "card", "cheque", "other"],
            { message: "Invalid payment method" }
        ),

    reference: z
        .string()
        .trim()
        .optional(),

    status: z
        .enum(["pending", "completed", "cancelled"],
            { message: "Invalid transaction status" }
        )
        .optional(),

    account: z
        .string()
        .trim()
        .optional(),

    relatedEntity: z.object({
        type: z.enum(["payroll", "project", "customer", "invoice", "other"]),

        id: z
            .string()
            .regex(/^[0-9a-fA-F]{24}$/, "Invalid related entity ID"),
    })
        .optional(),

    notes: z
        .string()
        .trim()
        .optional(),
});

export default createFinanceTransactionValidator;