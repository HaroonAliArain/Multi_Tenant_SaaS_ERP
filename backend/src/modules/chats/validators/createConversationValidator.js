import { z } from "zod";

const createConversationValidator = z.object({
    type: z.enum(
        ["direct", "group"],
        { message: "Conversation type must be direct or group" }
    ),
    participants: z
        .array(z
            .string()
            .min(1, "Participant ID is required")
        )
        .min(2, "At least 2 participants are required"),
});

export default createConversationValidator;