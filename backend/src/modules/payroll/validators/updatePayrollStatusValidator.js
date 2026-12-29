import { z } from "zod";

const updatePayrollStatusValidator = z.object({
    status: z.enum(
        ["draft", "processed", "paid"],
        { message: "Invalid payroll status" }
    ),
});

export default updatePayrollStatusValidator;