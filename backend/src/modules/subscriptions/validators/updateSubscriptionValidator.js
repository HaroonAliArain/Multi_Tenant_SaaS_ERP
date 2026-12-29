import { z } from "zod";

const updateSubscriptionValidator = z.object({
    planId: z
        .string()
        .min(1, "Plan ID is required"),

    billingCycle: z.enum(
        ["monthly", "yearly"],
        { message: "Billing cycle must be monthly or yearly" }
    ),
});

export default updateSubscriptionValidator;