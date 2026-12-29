import assert from "node:assert/strict";
import test from "node:test";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1/test";
process.env.JWT_ACCESS_SECRET ||= "test-access-secret-with-at-least-32-characters";
process.env.JWT_REFRESH_SECRET ||= "test-refresh-secret-with-at-least-32-characters";

const { default: createConversation } = await import("../../src/modules/chats/services/createConversationService.js");

const ownerId = "507f1f77bcf86cd799439011";
const participantId = "507f1f77bcf86cd799439012";
const tenantId = "tenant-one";

const createTenantConnection = (users) => {
    const createdConversations = [];
    const userQueries = [];

    return {
        createdConversations,
        userQueries,
        models: {
            Conversation: {
                findOne: async () => null,
                create: async (conversation) => {
                    const created = { _id: "507f191e810c19729de860ea", ...conversation };
                    createdConversations.push(created);
                    return created;
                },
            },
            User: {
                find(filter) {
                    userQueries.push(filter);
                    return {
                        select: async () => users.filter((user) =>
                            user.tenantId === filter.tenantId
                            && filter._id.$in.includes(user._id)
                        ),
                    };
                },
            },
        },
    };
};

test("creates a conversation after validating users in the resolved tenant", async () => {
    const connection = createTenantConnection([
        { _id: ownerId, tenantId },
        { _id: participantId, tenantId },
    ]);

    const conversation = await createConversation({
        tenantConnection: connection,
        tenantId,
        userId: ownerId,
        type: "direct",
        participants: [participantId],
    });

    assert.deepEqual(connection.userQueries, [{
        _id: { $in: [participantId, ownerId] },
        tenantId,
    }]);
    assert.equal(connection.createdConversations.length, 1);
    assert.deepEqual(conversation.participants, [participantId, ownerId]);
});

test("rejects a participant that is not present in the current tenant", async () => {
    const connection = createTenantConnection([
        { _id: ownerId, tenantId },
        { _id: participantId, tenantId: "tenant-two" },
    ]);

    await assert.rejects(
        createConversation({
            tenantConnection: connection,
            tenantId,
            userId: ownerId,
            type: "direct",
            participants: [participantId],
        }),
        (error) => error.statusCode === 404 && error.code === "NOT_FOUND"
    );

    assert.equal(connection.createdConversations.length, 0);
});
