import { z } from "zod";

const updateLeaveValidator = z.object({
    employeeId: z
        .string()
        .min(1, "Employee ID is required")
        .optional(),

    leaveType: z
        .enum(["annual", "sick", "casual", "maternity", "unpaid"])
        .optional(),

    startDate: z
        .string()
        .min(1, "Start date is required")
        .optional(),

    endDate: z
        .string()
        .min(1, "End date is required")
        .optional(),

    reason: z
        .string()
        .trim()
        .min(1, "Reason cannot be empty")
        .max(500, "Reason cannot exceed 500 characters")
        .optional(),
});

export default updateLeaveValidator;