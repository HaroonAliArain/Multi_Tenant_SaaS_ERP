import getTenantModel from "../../../core/utils/getTenantModel.js";

import { dealSchema } from "../models/dealModel.js";

const getDealsService = async ({
    tenantId, tenantConnection, page, limit
}) => {
    const Deal = getTenantModel(tenantConnection, "Deal", dealSchema);

    const skip = (page - 1) * limit;

    const [deals, totalDeals] = await Promise.all([
        Deal.find({ tenantId })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit),
        Deal.countDocuments({ tenantId }),
    ]);

    const totalPages = Math.ceil(totalDeals / limit);

    return {
        deals,
        pagination: {
            currentPage: page,
            limit,
            totalDeals,
            totalPages,
        },
    };
};

export default getDealsService;