import { z } from "zod";

const updatePayrollValidator = z.object({
    month: z
        .number()
        .int()
        .min(1, "Month must be between 1 and 12")
        .max(12, "Month must be between 1 and 12")
        .optional(),

    year: z
        .number()
        .int()
        .min(2000, "Year must be 2000 or later")
        .optional(),

    basicSalary: z
        .number()
        .min(0, "Basic salary cannot be negative")
        .optional(),

    allowances: z
        .number()
        .min(0, "Allowances cannot be negative")
        .optional(),

    deductions: z
        .number()
        .min(0, "Deductions cannot be negative")
        .optional(),

    overtimePay: z
        .number()
        .min(0, "Overtime pay cannot be negative")
        .optional(),

    totalDaysWorked: z
        .number()
        .min(0, "Total days worked cannot be negative")
        .optional(),

    totalLeaves: z
        .number()
        .min(0, "Total leaves cannot be negative")
        .optional(),
})
    .refine((data) => Object.keys(data).length > 0,
        { message: "At least one field is required" }
    );

export default updatePayrollValidator;