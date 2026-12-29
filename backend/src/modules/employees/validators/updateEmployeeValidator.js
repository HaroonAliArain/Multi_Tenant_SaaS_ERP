import { z } from "zod";

const updateEmployeeValidator = z.object({
    phone: z
        .string()
        .trim()
        .max(30)
        .optional(),

    profilePhoto: z
        .string()
        .trim()
        .optional(),

    departmentId: z
        .string()
        .trim()
        .optional(),

    designationId: z
        .string()
        .trim()
        .optional(),

    managerId: z
        .string()
        .trim()
        .nullable()
        .optional(),

    joiningDate: z
        .string()
        .datetime()
        .optional(),

    salary: z
        .number()
        .min(0)
        .optional(),

    salaryType: z
        .enum(["monthly", "hourly"])
        .optional(),

    employmentType: z
        .enum(["full_time", "part_time", "contract"])
        .optional(),

    address: z
        .string()
        .trim()
        .max(500)
        .optional(),

    emergencyContact: z
        .object({
            name: z
                .string()
                .trim()
                .min(1)
                .max(100),

            phone: z
                .string()
                .trim()
                .max(30),

            relation: z
                .string()
                .trim()
                .max(50),
        })
        .optional(),

    documents: z
        .array(z.string().trim())
        .optional(),
}).strict();

export default updateEmployeeValidator;