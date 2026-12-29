import { z } from "zod";

const updateApplicationValidator = z.object({
    candidateId: z
        .string()
        .min(1, "Candidate ID is required")
        .optional(),

    jobOpeningId: z
        .string()
        .min(1, "Job opening ID is required")
        .optional(),

    coverLetter: z
        .string()
        .trim()
        .optional(),

    appliedAt: z
        .string()
        .datetime("Invalid applied date")
        .optional(),

    rejectionReason: z
        .string()
        .trim()
        .optional(),

    notes: z
        .string()
        .trim()
        .optional(),
});

export default updateApplicationValidator;