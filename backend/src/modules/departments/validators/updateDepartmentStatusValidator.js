import { z } from "zod";

const updateDepartmentStatusValidator = z.object({
    isActive: z.boolean(),
});

export default updateDepartmentStatusValidator;