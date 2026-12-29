import { z } from "zod";

const limits = z.object({
    maxEmployees: z.number().int().min(0).nullable().optional(),
    maxProjects: z.number().int().min(0).nullable().optional(),
    maxStorage: z.number().min(0).nullable().optional(),
}).optional();
const planFields = {
    name: z.string().trim().min(1).max(100),
    slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),
    description: z.string().trim().max(500).optional(),
    price: z.number().min(0).finite(),
    billingCycle: z.enum(["monthly", "yearly"]),
    features: z.array(z.string().trim().min(1).max(100)).max(100).optional(),
    limits,
    isActive: z.boolean().optional(),
};
export const createAdminPlanValidator = z.object(planFields);
export const updateAdminPlanValidator = z.object({
    name: planFields.name.optional(),
    slug: planFields.slug.optional(),
    description: planFields.description,
    price: planFields.price.optional(),
    billingCycle: planFields.billingCycle.optional(),
    features: planFields.features,
    limits,
    isActive: planFields.isActive,
}).refine((data) => Object.keys(data).length > 0, "At least one field is required");
