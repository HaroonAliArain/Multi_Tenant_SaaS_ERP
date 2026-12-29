import { z } from "zod";

const createTaskCommentValidator = z.object({
    message: z.string().trim().min(1, "Comment message is required"),
});

export default createTaskCommentValidator;
