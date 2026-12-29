import { z } from "zod";

const updateJobOpeningStatusValidator = z.object({
    status: z.enum(
        ["draft", "open", "paused", "closed"],
        { message: "Invalid job opening status" }
    ),
});

export default updateJobOpeningStatusValidator;