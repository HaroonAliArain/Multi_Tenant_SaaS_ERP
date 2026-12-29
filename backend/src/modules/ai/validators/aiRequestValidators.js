import { z } from "zod";

const chatValidator = z.object({
    message: z.string().trim().min(1).max(4000),
    context: z.string().trim().max(100).optional(),
    history: z.array(z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(4000),
    })).max(12).optional(),
});

const reportValidator = z.object({
    reportType: z.enum([
        "attendance",
        "leave",
        "payroll",
        "employees",
        "projects",
        "finance",
        "inventory",
        "recruitment",
    ]),
    prompt: z.string().trim().max(2000).optional(),
});

const emailValidator = z.object({
    purpose: z.string().trim().min(1).max(1000),
    keyPoints: z.array(z.string().trim().min(1).max(500)).min(1).max(20),
    tone: z.enum(["professional", "friendly", "formal"]).default("professional"),
});

const resumeValidator = z.object({
    resumeText: z.string().trim().min(1).max(20_000),
    jobDescription: z.string().trim().min(1).max(10_000),
});

const searchValidator = z.object({
    query: z.string().trim().min(1).max(500),
});

export {
    chatValidator,
    emailValidator,
    reportValidator,
    resumeValidator,
    searchValidator,
};
