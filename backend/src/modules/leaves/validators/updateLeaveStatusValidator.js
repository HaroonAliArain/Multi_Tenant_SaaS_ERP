import { z } from "zod";

const updateLeaveStatusValidator = z.object({
    status: z.enum([
        "approved",
        "rejected",
        "cancelled",
    ]),

    approvalNote: z
        .string()
        .trim()
        .max(500, "Approval note cannot exceed 500 characters")
        .optional(),
});

export default updateLeaveStatusValidator;