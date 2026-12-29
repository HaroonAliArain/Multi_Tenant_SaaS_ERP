import { z } from "zod";

const createAttendanceValidator = z.object({
    employeeId: z
        .string()
        .min(1, "Employee ID is required"),

    date: z
        .string()
        .min(1, "Attendance date is required"),

    checkIn: z
        .string()
        .optional()
        .nullable(),

    checkOut: z
        .string()
        .optional()
        .nullable(),

    status: z
        .enum(["present", "absent", "late", "half_day", "on_leave"]),

    notes: z
        .string()
        .trim()
        .max(500, "Notes cannot exceed 500 characters")
        .optional()
        .default(""),
});

export default createAttendanceValidator;