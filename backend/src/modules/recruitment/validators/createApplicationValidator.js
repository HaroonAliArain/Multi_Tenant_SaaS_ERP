import { z } from "zod";

const createApplicationValidator = z.object({
    candidateId: z
        .string()
        .min(1, "Candidate ID is required"),

    jobOpeningId: z
        .string()
        .min(1, "Job opening ID is required"),

    coverLetter: z
        .string()
        .trim()
        .optional(),

    appliedAt: z
        .string()
        .datetime("Invalid applied date")
        .optional(),

    status: z
        .enum(["applied", "screening", "shortlisted", "interview", "selected", "rejected", "withdrawn"])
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

export default createApplicationValidator;