import { z } from "zod";

const addProjectTeamMemberValidator = z.object({
    employeeId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid team member ID"),
});

export default addProjectTeamMemberValidator;
