import { z } from "zod";

const createCustomerValidator = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Customer name is required"),

    email: z
        .string()
        .trim()
        .email("Invalid email address"),

    phone: z
        .string()
        .trim()
        .optional(),

    company: z
        .string()
        .trim()
        .optional(),

    address: z
        .string()
        .trim()
        .optional(),

    type: z
        .enum(["lead", "customer", "prospect"],
            { message: "Invalid customer type" }
        )
        .optional(),

    status: z
        .enum(["active", "inactive"],
            { message: "Invalid customer status" }
        )
        .optional(),

    assignedTo: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid assigned user ID")
        .optional(),

    tags: z
        .array(z.string().trim().min(1, "Tag cannot be empty"))
        .optional(),

    notes: z
        .string()
        .trim()
        .optional(),
});

export default createCustomerValidator;