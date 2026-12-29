import { z } from "zod";

const updateAttendanceStatusValidator = z.object({
    status: z.enum(["present", "absent", "late", "half_day", "on_leave"]),
});

export default updateAttendanceStatusValidator;