import { z } from "zod";

const createCandidateValidator = z.object({
    firstName: z
        .string()
        .trim()
        .min(1, "First name is required"),

    lastName: z
        .string()
        .trim()
        .min(1, "Last name is required"),

    email: z
        .string()
        .trim()
        .email("Invalid email address")
        .toLowerCase(),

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

    skills: z
        .array(z.string().trim())
        .optional(),

    experienceYears: z
        .number()
        .min(0, "Experience years cannot be negative")
        .optional(),

    education: z
        .string()
        .trim()
        .optional(),

    source: z
        .enum(["website", "linkedin", "referral", "job_portal", "walk_in", "other"])
        .optional(),

    notes: z
        .string()
        .trim()
        .optional(),

    status: z
        .enum(["active", "hired", "rejected"])
        .optional(),
});

export default createCandidateValidator;