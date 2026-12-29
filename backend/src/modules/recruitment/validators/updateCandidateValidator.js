import { z } from "zod";

const updateCandidateValidator = z.object({
    firstName: z
        .string()
        .trim()
        .min(1)
        .optional(),

    lastName: z
        .string()
        .trim()
        .min(1)
        .optional(),

    email: z
        .string()
        .trim()
        .email("Invalid email address").toLowerCase()
        .optional(),

    phone: z
        .string()
        .trim()
        .optional(),

    address: z
        .string()
        .trim()
        .optional(),

    resumeUrl: z
        .string()
        .trim()
        .url("Invalid resume URL")
        .optional(),

    skills: z.array(
        z.string()
        .trim())
        .optional(),

    experienceYears: z
        .number()
        .min(0, "Experience years cannot be negative")
        .optional(),

    education: z.string().trim().optional(),

    source: z
        .enum(["website", "linkedin", "referral", "job_portal", "walk_in", "other"])
        .optional(),

    notes: z.string().trim().optional(),
});

export default updateCandidateValidator;