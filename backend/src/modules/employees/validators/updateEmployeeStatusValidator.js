import { z } from "zod";

const updateEmployeeStatusValidator = z.object({
    status: z.enum([
        "active",
        "inactive",
        "terminated",
    ]),
}).strict();

export default updateEmployeeStatusValidator;