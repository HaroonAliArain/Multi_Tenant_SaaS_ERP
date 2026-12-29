import { z } from "zod";

const updateMyEmployeeValidator = z.object({
    phone: z.string().trim().max(30).optional(),
    profilePhoto: z.string().trim().max(5000000).optional(),
}).strict();

export default updateMyEmployeeValidator;
