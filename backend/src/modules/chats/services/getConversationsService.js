import getTenantModel from "../../../core/utils/getTenantModel.js";

import { conversationSchema } from "../models/conversationModel.js";
import { userSchema } from "../../users/models/userModel.js";
import { messageSchema } from "../models/messageModel.js";

const getConversations = async ({
    tenantConnection, tenantId, userId
}) => {
    const Conversation = getTenantModel(tenantConnection, "Conversation", conversationSchema);
    const User = getTenantModel(tenantConnection, "User", userSchema);
    const Message = getTenantModel(tenantConnection, "Message", messageSchema);

    const conversations = await Conversation.find({
        tenantId,
        participants: userId,
        $or: [{ isArchived: false }, { isArchived: { $exists: false } }]
    })
        .sort({ lastMessageAt: -1, createdAt: -1 })
        .lean();

    // Collect all participant IDs
    const allParticipantIds = [...new Set(conversations.flatMap(c => (c.participants || []).map(p => p.toString())))];
    const users = await User.find({
        tenantId,
        _id: { $in: allParticipantIds }
    }).select("_id firstName lastName email role").lean();

    const userMap = new Map(users.map(u => [u._id.toString(), {
        _id: u._id,
        id: u._id,
        firstName: u.firstName,
        lastName: u.lastName,
        name: `${u.firstName || ""} ${u.lastName || ""}`.trim() || u.email,
        email: u.email,
        role: u.role,
    }]));

    // Calculate unread message count for each conversation
    const populatedConversations = await Promise.all(conversations.map(async (conv) => {
        const unreadCount = await Message.countDocuments({
            tenantId,
            conversationId: conv._id,
            senderId: { $ne: userId },
            readBy: { $ne: userId },
        });

        return {
            ...conv,
            participants: (conv.participants || []).map(p => userMap.get(p.toString()) || { _id: p, id: p, name: "Colleague" }),
            unreadCount,
        };
    }));

    return { conversations: populatedConversations, total: populatedConversations.length };
};

export default getConversations;
