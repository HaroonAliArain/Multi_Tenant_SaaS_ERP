import getTenantModel from "../../../core/utils/getTenantModel.js";
import { customerSchema } from "../models/customerModel.js";

const getCustomersService = async ({
    tenantId, tenantConnection, page = 1, limit = 10
}) => {
    const Customer = getTenantModel(tenantConnection, "Customer", customerSchema);

    const skip = (page - 1) * limit;

    const [customers, total] = await Promise.all([
        Customer.find({ tenantId })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit),

        Customer.countDocuments({ tenantId }),
    ]);

    return {
        customers,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        },
    };
};

export default getCustomersService;