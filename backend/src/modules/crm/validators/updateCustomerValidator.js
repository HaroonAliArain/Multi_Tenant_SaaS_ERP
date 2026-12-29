import { z } from "zod";

const updateCustomerValidator = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Customer name is required")
        .optional(),

    email: z
        .string()
        .trim()
        .email("Invalid email address")
        .optional(),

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
        .enum(["lead", "customer", "prospect"], {
            message: "Invalid customer type",
        })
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

export default updateCustomerValidator;