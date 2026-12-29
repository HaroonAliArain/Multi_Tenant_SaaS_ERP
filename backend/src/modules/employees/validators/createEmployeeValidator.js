import { z } from "zod";

const createEmployeeSchema = z.object({
    userId: z
        .string()
        .trim()
        .min(1, "User ID is required"),

    phone: z
        .string()
        .trim()
        .max(30, "Phone number cannot exceed 30 characters")
        .optional()
        .or(z.literal("")),

    profilePhoto: z
        .string()
        .trim()
        .url("Profile photo must be a valid URL")
        .optional()
        .or(z.literal("")),

    departmentId: z
        .string()
        .trim()
        .min(1, "Department ID is required"),

    designationId: z
        .string()
        .trim()
        .min(1, "Designation ID is required"),

    managerId: z
        .string()
        .trim()
        .min(1, "Manager ID cannot be empty")
        .optional()
        .nullable(),

    employeeCode: z
        .string()
        .trim()
        .min(1, "Employee code is required")
        .max(50, "Employee code cannot exceed 50 characters"),

    joiningDate: z
        .string()
        .trim()
        .min(1, "Joining date is required")
        .refine((value) => !Number.isNaN(Date.parse(value)),
            "Joining date must be a valid date"
        ),

    salary: z
        .number({ error: "Salary must be a number" })
        .min(0, "Salary cannot be negative"),

    salaryType: z.enum(
        ["monthly", "hourly"],
        { error: "Salary type must be monthly or hourly" }
    ),

    employmentType: z.enum(
        ["full_time", "part_time", "contract"],
        { error: "Employment type must be full_time, part_time, or contract" }
    ),

    status: z
        .enum(
            ["active", "inactive", "terminated"],
            { error: "Status must be active, inactive, or terminated" }
        )
        .default("active"),

    address: z
        .string()
        .trim()
        .max(500, "Address cannot exceed 500 characters")
        .optional()
        .or(z.literal("")),

    emergencyContact: z
        .object({
            name: z
                .string()
                .trim()
                .max(100, "Emergency contact name cannot exceed 100 characters")
                .optional()
                .or(z.literal("")),

            phone: z
                .string()
                .trim()
                .max(30, "Emergency contact phone cannot exceed 30 characters")
                .optional()
                .or(z.literal("")),

            relation: z
                .string()
                .trim()
                .max(50, "Emergency contact relation cannot exceed 50 characters")
                .optional()
                .or(z.literal("")),
        })
        .optional(),

    documents: z
        .array(z.string().trim().url("Each document must be a valid URL"))
        .optional(),
});

export default createEmployeeSchema;