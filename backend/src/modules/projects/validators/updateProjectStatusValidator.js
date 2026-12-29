import { z } from "zod";

const updateProjectStatusValidator = z.object({
    status: z
        .enum(["planning", "active", "on_hold", "completed", "cancelled"]),
});

export default updateProjectStatusValidator;