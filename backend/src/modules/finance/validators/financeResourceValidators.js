import { z } from "zod";

const item = z.object({
    description: z.string().trim().min(1).max(200),
    quantity: z.number().positive().finite(),
    unitPrice: z.number().min(0).finite(),
});
const commonInvoice = {
    invoiceNumber: z.string().trim().min(1).max(50),
    customerName: z.string().trim().min(1).max(150),
    customerEmail: z.string().trim().email().max(254),
    items: z.array(item).min(1).max(100),
    currency: z.string().trim().regex(/^[A-Za-z]{3}$/).optional(),
    tax: z.number().min(0).finite().optional(),
    issueDate: z.coerce.date(),
    dueDate: z.coerce.date(),
    notes: z.string().trim().max(2000).optional(),
};
export const createInvoiceValidator = z.object(commonInvoice).refine((data) => data.dueDate >= data.issueDate, {
    path: ["dueDate"], message: "Due date must not precede issue date",
});
export const updateInvoiceValidator = z.object({
    invoiceNumber: commonInvoice.invoiceNumber.optional(),
    customerName: commonInvoice.customerName.optional(),
    customerEmail: commonInvoice.customerEmail.optional(),
    items: commonInvoice.items.optional(),
    currency: commonInvoice.currency,
    tax: commonInvoice.tax,
    issueDate: commonInvoice.issueDate.optional(),
    dueDate: commonInvoice.dueDate.optional(),
    notes: commonInvoice.notes,
}).refine((data) => Object.keys(data).length > 0, "At least one field is required");

export const createExpenseValidator = z.object({
    category: z.string().trim().min(1).max(100),
    description: z.string().trim().min(1).max(500),
    amount: z.number().positive().finite(),
    currency: z.string().trim().regex(/^[A-Za-z]{3}$/).optional(),
    expenseDate: z.coerce.date(),
    paymentMethod: z.enum(["cash", "bank_transfer", "card", "cheque", "other"]),
    reference: z.string().trim().max(100).optional(),
    status: z.enum(["pending", "paid", "cancelled"]).optional(),
    notes: z.string().trim().max(2000).optional(),
});
export const updateExpenseValidator = createExpenseValidator.partial().refine((data) => Object.keys(data).length > 0, "At least one field is required");
