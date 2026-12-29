import assert from "node:assert/strict";
import test from "node:test";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1/test";
process.env.JWT_ACCESS_SECRET ||= "test-access-secret-with-at-least-32-characters";
process.env.JWT_REFRESH_SECRET ||= "test-refresh-secret-with-at-least-32-characters";

const { generateAccessToken } = await import("../../src/core/utils/jwt.js");
const { default: initializeChatSocket } = await import("../../src/sockets/chatSocket.js");
const { default: sendMessage } = await import("../../src/modules/chats/services/sendMessageService.js");

const createSocket = (token) => {
    const handlers = new Map();
    const emittedEvents = [];
    const joinedRooms = [];
    const leftRooms = [];

    return {
        handshake: { auth: { token } },
        id: "test-socket",
        handlers,
        emittedEvents,
        joinedRooms,
        leftRooms,
        on(event, handler) {
            handlers.set(event, handler);
        },
        emit(event, payload) {
            emittedEvents.push({ event, payload });
        },
        join(room) {
            joinedRooms.push(room);
        },
        leave(room) {
            leftRooms.push(room);
        },
    };
};

const createIo = () => ({
    middleware: null,
    connectionHandler: null,
    emittedToRooms: [],
    use(middleware) {
        this.middleware = middleware;
    },
    on(event, handler) {
        if (event === "connection") {
            this.connectionHandler = handler;
        }
    },
    to(room) {
        return {
            emit: (event, payload) => {
                this.emittedToRooms.push({ room, event, payload });
            },
        };
    },
});

const authenticate = (io, socket) => new Promise((resolve) => {
    io.middleware(socket, (error) => resolve(error));
});

test("resolves the authenticated tenant before registering socket handlers", async () => {
    const userId = "507f1f77bcf86cd799439011";
    const tenantId = "tenant-one";
    const connection = { models: {} };
    const resolvedTenantIds = [];
    const io = createIo();

    initializeChatSocket(io, async (resolvedTenantId) => {
        resolvedTenantIds.push(resolvedTenantId);
        return { connection };
    });

    const token = generateAccessToken({ userId, tenantId });
    const socket = createSocket(token);
    const error = await authenticate(io, socket);

    assert.equal(error, undefined);
    assert.deepEqual(resolvedTenantIds, [tenantId]);
    assert.deepEqual(socket.user, { userId, tenantId });
    assert.equal(socket.tenantConnection, connection);

    io.connectionHandler(socket);

    assert.deepEqual(socket.joinedRooms, [`user:${tenantId}:${userId}`]);
    assert.equal(socket.handlers.has("conversation:join"), true);
    assert.equal(socket.handlers.has("message:send"), true);
});

test("rejects the handshake when tenant resolution fails", async () => {
    const io = createIo();
    initializeChatSocket(io, async () => {
        throw new Error("Tenant is not active");
    });

    const token = generateAccessToken({
        userId: "507f1f77bcf86cd799439011",
        tenantId: "inactive-tenant",
    });
    const socket = createSocket(token);
    const error = await authenticate(io, socket);

    assert.ok(error instanceof Error);
    assert.equal(error.message, "Socket authentication failed");
    assert.equal(socket.user, undefined);
    assert.equal(socket.tenantConnection, undefined);
});

test("only joins conversations where the authenticated user is a participant", async () => {
    const userId = "507f1f77bcf86cd799439011";
    const tenantId = "tenant-one";
    const conversationId = "507f191e810c19729de860ea";
    const queryFilters = [];
    const connection = {
        models: {
            Conversation: {
                findOne(filter) {
                    queryFilters.push(filter);
                    return {
                        select: async () => ({ _id: conversationId }),
                    };
                },
            },
        },
    };
    const io = createIo();
    initializeChatSocket(io, async () => ({ connection }));

    const token = generateAccessToken({ userId, tenantId });
    const socket = createSocket(token);
    await authenticate(io, socket);
    io.connectionHandler(socket);

    await socket.handlers.get("conversation:join")(conversationId);

    assert.deepEqual(queryFilters, [{
        _id: conversationId,
        tenantId,
        participants: userId,
    }]);
    assert.ok(socket.joinedRooms.includes(`conversation:${tenantId}:${conversationId}`));
    assert.ok(socket.emittedEvents.some(({ event }) => event === "conversation:joined"));
});

test("persists and broadcasts messages through the resolved tenant connection", async () => {
    const userId = "507f1f77bcf86cd799439011";
    const tenantId = "tenant-one";
    const conversationId = "507f191e810c19729de860ea";
    const messageId = "507f191e810c19729de860eb";
    const conversation = {
        isArchived: false,
        participants: [userId, "507f1f77bcf86cd799439012"],
        save: async () => {},
    };
    const queryFilters = [];
    const connection = {
        models: {
            Conversation: {
                findOne(filter) {
                    queryFilters.push(filter);
                    return {
                        select: async () => ({ _id: conversationId }),
                        then: (resolve, reject) => Promise.resolve(conversation).then(resolve, reject),
                    };
                },
            },
            Message: {
                create: async (message) => ({ ...message, _id: messageId }),
            },
            User: {
                findOne: async () => ({ _id: "507f1f77bcf86cd799439012" }),
            },
            Notification: {
                create: async (notification) => notification,
            },
        },
    };
    const io = createIo();
    initializeChatSocket(io, async () => ({ connection }));

    const token = generateAccessToken({ userId, tenantId });
    const socket = createSocket(token);
    await authenticate(io, socket);
    io.connectionHandler(socket);

    await socket.handlers.get("message:send")({
        conversationId,
        content: "Hello from the tenant socket",
    });

    assert.deepEqual(queryFilters, [{
        _id: conversationId,
        tenantId,
        participants: userId,
    }]);
    assert.equal(io.emittedToRooms.length, 1);
    assert.equal(io.emittedToRooms[0].room, `conversation:${tenantId}:${conversationId}`);
    assert.equal(io.emittedToRooms[0].event, "message:new");
    assert.equal(io.emittedToRooms[0].payload.message.senderId, userId);
    assert.equal(io.emittedToRooms[0].payload.message.content, "Hello from the tenant socket");
});

test("returns a saved chat message when recipient notification creation fails", async () => {
    const userId = "507f1f77bcf86cd799439011";
    const recipientId = "507f1f77bcf86cd799439012";
    const tenantId = "tenant-one";
    const conversationId = "507f191e810c19729de860ea";
    const connection = {
        models: {
            Conversation: {
                findOne: async () => ({
                    participants: [userId, recipientId],
                    isArchived: false,
                    save: async () => {},
                }),
            },
            Message: {
                create: async (message) => ({ ...message, _id: "saved-message" }),
            },
            User: {
                findOne: async () => ({ _id: recipientId }),
            },
            Notification: {
                create: async () => {
                    throw new Error("Notification storage unavailable");
                },
            },
        },
    };

    const message = await sendMessage({
        tenantConnection: connection,
        tenantId,
        userId,
        conversationId,
        content: "The message should still succeed",
        messageType: "text",
    });

    assert.equal(message._id, "saved-message");
    assert.equal(message.content, "The message should still succeed");
});
