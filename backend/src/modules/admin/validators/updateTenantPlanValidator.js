import { z } from "zod";

const updateTenantPlanValidator = z.object({
    plan: z.enum(
        ["free", "starter", "professional", "enterprise"],
        { message: "Invalid tenant plan" }
    ),
});

export default updateTenantPlanValidator;