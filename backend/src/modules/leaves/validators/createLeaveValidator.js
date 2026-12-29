import { z } from "zod";

const createLeaveValidator = z.object({
    employeeId: z
        .string()
        .min(1, "Employee ID is required")
        .optional(),

    leaveType: z.enum(["annual", "sick", "casual", "maternity", "unpaid"]),

    startDate: z
        .string()
        .min(1, "Start date is required"),

    endDate: z
        .string()
        .min(1, "End date is required"),

    reason: z
        .string()
        .trim()
        .min(1, "Reason is required")
        .max(500, "Reason cannot exceed 500 characters"),
});

export default createLeaveValidator;