import { z } from "zod";

const createMilestoneValidator = z.object({
    title: z.string().trim().min(1, "Milestone title is required"),
    description: z.string().trim().optional(),
    dueDate: z.coerce.date().optional(),
});

export default createMilestoneValidator;
