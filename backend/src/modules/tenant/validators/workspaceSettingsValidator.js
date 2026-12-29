import { z } from "zod";

const workspaceSettingsValidator = z.object({
    companyName: z.string().trim().min(2).max(150),
    currency: z.string().trim().min(3).max(8),
    timezone: z.string().trim().min(2).max(64),
    workStartTime: z.string().regex(/^\d{2}:\d{2}$/),
    workEndTime: z.string().regex(/^\d{2}:\d{2}$/),
    sessionTimeoutMins: z.coerce.number().int().min(5).max(1440),
});

export default workspaceSettingsValidator;
