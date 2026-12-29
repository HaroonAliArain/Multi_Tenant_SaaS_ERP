import { z } from "zod";

const leaveDecisionValidator = z.object({
    approvalNote: z.string().trim().max(500).optional(),
}).strict();

export default leaveDecisionValidator;
