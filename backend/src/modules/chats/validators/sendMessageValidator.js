import { z } from "zod";

const sendMessageValidator = z.object({
    content: z
        .string()
        .trim()
        .min(1, "Message content is required")
        .max(5000, "Message cannot exceed 5000 characters"),

    messageType: z
        .enum(["text"],
            { message: "Message type must be text" })
        .default("text"),
});

export default sendMessageValidator;