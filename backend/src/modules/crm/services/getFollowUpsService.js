import getTenantModel from "../../../core/utils/getTenantModel.js";

import { followUpSchema } from "../models/followUpModel.js";

const getFollowUpsService = async ({
    tenantId, tenantConnection, page, limit
}) => {
    const FollowUp = getTenantModel(tenantConnection, "FollowUp", followUpSchema);

    const skip = (page - 1) * limit;

    const [followUps, totalFollowUps] = await Promise.all([
        FollowUp.find({ tenantId })
            .sort({ scheduledAt: 1 })
            .skip(skip)
            .limit(limit),
        FollowUp.countDocuments({ tenantId }),
    ]);

    const totalPages = Math.ceil(totalFollowUps / limit);

    return {
        followUps,
        pagination: {
            currentPage: page,
            limit,
            totalFollowUps,
            totalPages,
        },
    };
};

export default getFollowUpsService;