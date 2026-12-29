import { z } from "zod";

const logTaskTimeValidator = z.object({
    hours: z.number().positive("Logged hours must be greater than zero"),
    date: z.string().optional(),
    description: z.string().max(1000).optional(),
});

export default logTaskTimeValidator;
