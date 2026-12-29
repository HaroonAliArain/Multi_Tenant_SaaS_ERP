import { z } from "zod";

const createInvitationSchema = z.object({
    email: z.string().email("Invalid email address"),
    role: z.enum(["hr_manager", "project_manager", "employee"]).default("employee"),
    departmentId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid department ID").optional(),
    designationId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid designation ID").optional(),
    firstName: z.string().min(1).max(50).optional(),
    lastName: z.string().min(1).max(50).optional(),
});

const acceptInvitationSchema = z.object({
    token: z.string().min(1, "Invitation token is required"),
    tenantId: z.string().min(1, "Tenant ID is required"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    firstName: z.string().min(1, "First name is required").max(50),
    lastName: z.string().min(1, "Last name is required").max(50),
    phone: z.string().optional(),
});

export {
    createInvitationSchema,
    acceptInvitationSchema,
};
