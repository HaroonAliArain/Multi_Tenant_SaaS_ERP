import { userSchema } from "../../users/models/userModel.js";
import { refreshSessionSchema } from "../../auth/models/refreshSessionModel.js";

const getTenantModels = (connection) => {
    if (!connection) {
        throw new Error("Tenant database connection is required");
    }

    const User = connection.models.User || connection.model("User", userSchema);
    const RefreshSession = connection.models.RefreshSession || connection.model("RefreshSession", refreshSessionSchema);

    return { User, RefreshSession };
};

export default getTenantModels;