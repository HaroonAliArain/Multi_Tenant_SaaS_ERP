import { z } from "zod";

const updateFollowUpStatusValidator = z.object({
    status: z.enum(
        ["pending", "completed", "cancelled"],
        { message: "Invalid follow-up status" }
    ),
});

export default updateFollowUpStatusValidator;