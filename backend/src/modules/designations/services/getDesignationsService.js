import getTenantModel from "../../../core/utils/getTenantModel.js";

import { designationSchema } from "../models/designationModel.js";

const getDesignationsService = async ({
    tenantId, tenantConnection,
}) => {
    const Designation = getTenantModel(tenantConnection, "Designation", designationSchema);

    const designations = await Designation.find({ tenantId })
        .sort({ createdAt: -1 })
        .lean();

    return designations.map((designation) => ({
        designationId: designation._id,
        tenantId: designation.tenantId,
        title: designation.title,
        departmentId: designation.departmentId,
        level: designation.level,
        isActive: designation.isActive,
        createdAt: designation.createdAt,
        updatedAt: designation.updatedAt,
    }));
};

export default getDesignationsService;