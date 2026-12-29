import { z } from "zod";

const updateTenantStatusValidator = z.object({
    status: z.enum(
        ["pending", "active", "suspended", "deleted"],
        { message: "Invalid tenant status" }
    ),
});

export default updateTenantStatusValidator;