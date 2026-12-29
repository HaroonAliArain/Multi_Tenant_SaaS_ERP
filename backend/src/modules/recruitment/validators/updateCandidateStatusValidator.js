import { z } from "zod";

const updateCandidateStatusValidator = z.object({
    status: z.enum(["active", "hired", "rejected"]),
});

export default updateCandidateStatusValidator;