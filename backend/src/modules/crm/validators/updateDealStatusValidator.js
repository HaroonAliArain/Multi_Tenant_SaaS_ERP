import { z } from "zod";

const updateDealStatusValidator = z.object({
    stage: z.enum(
        ["new", "contacted", "proposal", "negotiation", "won", "lost"],
        { message: "Invalid deal stage" }
    ),
});

export default updateDealStatusValidator;