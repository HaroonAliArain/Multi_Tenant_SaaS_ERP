import { z } from "zod";

const createCheckoutSessionValidator = z.object({
    planId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid subscription plan ID"),
    billingCycle: z.enum(["monthly", "yearly"]),
});

export default createCheckoutSessionValidator;
