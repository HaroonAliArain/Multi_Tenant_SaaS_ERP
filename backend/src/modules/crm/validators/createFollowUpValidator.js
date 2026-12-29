import { z } from "zod";

const createFollowUpValidator = z.object({
    customerId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid customer ID"),

    dealId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid deal ID")
        .optional(),

    assignedTo: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid assigned user ID"),

    type: z
        .enum(["call", "meeting", "email", "whatsapp", "other"],
            { message: "Invalid follow-up type" }
        ),

    subject: z
        .string()
        .trim()
        .min(1, "Follow-up subject is required"),

    description: z
        .string()
        .trim()
        .optional(),

    scheduledAt: z
        .string()
        .datetime({ message: "Invalid scheduled date" }),

    notes: z
        .string()
        .trim()
        .optional(),
});

export default createFollowUpValidator;