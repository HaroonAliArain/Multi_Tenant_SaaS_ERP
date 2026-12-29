import { z } from "zod";

const updateApplicationStatusValidator = z.object({
    status: z
        .enum(["applied", "screening", "shortlisted", "interview", "selected", "rejected", "withdrawn"]),
    
    rejectionReason: z
        .string()
        .trim()
        .optional(),
});

export default updateApplicationStatusValidator;