import { z } from "zod";

const updateDealValidator = z.object({
    title: z
        .string()
        .trim()
        .min(1, "Deal title is required")
        .optional(),

    customerId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid customer ID")
        .optional(),

    assignedTo: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid assigned user ID")
        .optional(),

    value: z
        .number()
        .min(0, "Deal value cannot be negative")
        .optional(),

    currency: z
        .string()
        .trim()
        .min(1, "Currency is required")
        .optional(),

    stage: z
        .enum(
            ["new", "contacted", "proposal", "negotiation", "won", "lost"],
            { message: "Invalid deal stage" }
        )
        .optional(),

    expectedCloseDate: z
        .string()
        .datetime({ message: "Invalid expected close date" })
        .optional(),

    probability: z
        .number()
        .min(0, "Probability cannot be less than 0")
        .max(100, "Probability cannot be greater than 100")
        .optional(),

    notes: z
        .string()
        .trim()
        .optional(),
});

export default updateDealValidator;