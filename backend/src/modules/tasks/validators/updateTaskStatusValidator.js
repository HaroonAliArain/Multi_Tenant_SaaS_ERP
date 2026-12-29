import { z } from "zod";

const updateTaskStatusValidator = z.object({
    status: z.enum(
        ["todo", "in_progress", "review", "done"],
        { message: "Invalid task status" }
    ),
});

export default updateTaskStatusValidator;