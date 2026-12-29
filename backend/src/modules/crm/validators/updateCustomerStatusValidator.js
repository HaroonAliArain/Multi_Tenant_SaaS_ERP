import { z } from "zod";

const updateCustomerStatusValidator = z.object({
    status: z.enum(["active", "inactive"], 
        { message: "Invalid customer status"}
    ),
});

export default updateCustomerStatusValidator;