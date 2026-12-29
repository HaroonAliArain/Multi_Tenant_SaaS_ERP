import { z } from "zod";

const updateAttendanceValidator = z.object({
    date: z
        .string()
        .datetime()
        .optional(),

    checkIn: z
        .string()
        .datetime()
        .nullable()
        .optional(),

    checkOut: z
        .string()
        .datetime()
        .nullable()
        .optional(),

    status: z
        .enum([
            "present",
            "absent",
            "late",
            "half_day",
            "on_leave",
        ])
        .optional(),

    notes: z
        .string()
        .trim()
        .max(500)
        .optional(),
}).refine((data) => Object.keys(data).length > 0,
    { message: "At least one field is required for update" }
);

export default updateAttendanceValidator;