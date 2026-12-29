import { z } from "zod";

const updateFollowUpValidator = z.object({
    customerId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid customer ID")
        .optional(),

    dealId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid deal ID")
        .optional(),

    assignedTo: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid assigned user ID")
        .optional(),

    type: z
        .enum(
            ["call", "meeting", "email", "whatsapp", "other"],
            { message: "Invalid follow-up type" }
        )
        .optional(),

    subject: z
        .string()
        .trim()
        .min(1, "Follow-up subject is required")
        .optional(),

    description: z
        .string()
        .trim()
        .optional(),

    scheduledAt: z
        .string()
        .datetime({ message: "Invalid scheduled date" })
        .optional(),

    notes: z
        .string()
        .trim()
        .optional(),
});

export default updateFollowUpValidator;