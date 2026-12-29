import { z } from "zod";

const updateSupplierValidator = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Supplier name cannot be empty")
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

    contactPerson: z
        .string()
        .trim()
        .optional(),

    isActive: z
        .boolean()
        .optional(),
});

export default updateSupplierValidator;