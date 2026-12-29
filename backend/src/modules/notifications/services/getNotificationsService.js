import getTenantModel from "../../../core/utils/getTenantModel.js";

import { notificationSchema } from "../models/notificationModel.js";

const getNotificationsService = async ({
    tenantId, userId, tenantConnection
}) => {
    const Notification = getTenantModel(tenantConnection, "Notification", notificationSchema);

    const notifications = await Notification.find({ tenantId, userId })
        .sort({ createdAt: -1 });

    return notifications;
};

export default getNotificationsService;