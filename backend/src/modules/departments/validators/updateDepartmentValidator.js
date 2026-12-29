import { z } from "zod";

const updateDepartmentValidator = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Department name is required")
        .max(100, "Department name must not exceed 100 characters")
        .optional(),

    description: z
        .string()
        .trim()
        .max(500, "Description must not exceed 500 characters")
        .optional(),

    managerId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid manager ID")
        .nullable()
        .optional(),

    parentDepartmentId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid parent department ID")
        .nullable()
        .optional(),
})
    .refine((data) => Object.keys(data).length > 0,
        { message: "At least one field is required" }
    );

export default updateDepartmentValidator;