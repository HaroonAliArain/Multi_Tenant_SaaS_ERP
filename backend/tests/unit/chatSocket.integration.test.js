import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import { Server } from "socket.io";
import { io as createClient } from "socket.io-client";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1/test";
process.env.JWT_ACCESS_SECRET ||= "test-access-secret-with-at-least-32-characters";
process.env.JWT_REFRESH_SECRET ||= "test-refresh-secret-with-at-least-32-characters";

const { generateAccessToken } = await import("../../src/core/utils/jwt.js");
const { default: initializeChatSocket } = await import("../../src/sockets/chatSocket.js");
const { setSocketIO } = await import("../../src/sockets/notificationEmitter.js");

const ids = {
    tenantAUserOne: "507f1f77bcf86cd799439011",
    tenantAUserTwo: "507f1f77bcf86cd799439012",
    tenantBUser: "507f1f77bcf86cd799439013",
    tenantAConversation: "507f191e810c19729de860ea",
    tenantBConversation: "507f191e810c19729de860eb",
};

const createTenantConnection = (tenantId, conversations) => {
    const messages = [];
    const notifications = [];

    const findConversation = (filter) => conversations.find((conversation) =>
        conversation._id === String(filter._id)
        && conversation.tenantId === filter.tenantId
        && (!filter.participants || conversation.participants.includes(String(filter.participants)))
    ) || null;

    const Conversation = {
        findOne(filter) {
            const query = {
                select: async () => {
                    const conversation = findConversation(filter);
                    return conversation ? { _id: conversation._id } : null;
                },
                then: (resolve, reject) => Promise.resolve(findConversation(filter)).then(resolve, reject),
            };

            return query;
        },
    };

    const Message = {
        create: async (message) => {
            const createdMessage = {
                ...message,
                _id: `message-${messages.length + 1}`,
                createdAt: new Date(),
            };
            messages.push(createdMessage);
            return createdMessage;
        },
    };

    const User = {
        findOne: async (filter) => ({
            _id: String(filter._id),
            tenantId: filter.tenantId,
        }),
    };

    const Notification = {
        create: async (notification) => {
            const createdNotification = {
                ...notification,
                _id: `notification-${notifications.length + 1}`,
            };
            notifications.push(createdNotification);
            return createdNotification;
        },
    };

    return {
        models: { Conversation, Message, User, Notification },
        messages,
        notifications,
        tenantId,
    };
};

const waitForEvent = (socket, event) => new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
        socket.off(event, onEvent);
        reject(new Error(`Timed out waiting for "${event}"`));
    }, 3000);

    const onEvent = (payload) => {
        clearTimeout(timeout);
        resolve(payload);
    };

    socket.once(event, onEvent);
});

const connectClient = async (url, userId, tenantId) => {
    const client = createClient(url, {
        auth: { token: generateAccessToken({ userId, tenantId }) },
        autoConnect: false,
        reconnection: false,
        transports: ["websocket"],
    });

    const connected = waitForEvent(client, "connect");
    client.connect();
    await connected;

    return client;
};

test("isolates chat rooms and message delivery across tenant connections", async (t) => {
    const tenantConnections = new Map([
        ["tenant-a", createTenantConnection("tenant-a", [{
            _id: ids.tenantAConversation,
            tenantId: "tenant-a",
            participants: [ids.tenantAUserOne, ids.tenantAUserTwo],
            isArchived: false,
            save: async () => {},
        }])],
        ["tenant-b", createTenantConnection("tenant-b", [{
            _id: ids.tenantBConversation,
            tenantId: "tenant-b",
            participants: [ids.tenantBUser],
            isArchived: false,
            save: async () => {},
        }])],
    ]);

    const httpServer = createServer();
    const socketServer = new Server(httpServer);
    setSocketIO(socketServer);
    initializeChatSocket(socketServer, async (tenantId) => {
        const connection = tenantConnections.get(tenantId);
        if (!connection) {
            throw new Error("Tenant not found");
        }
        return { connection };
    });

    await new Promise((resolve, reject) => {
        httpServer.once("error", reject);
        httpServer.listen(0, resolve);
    });

    const address = httpServer.address();
    const url = `http://127.0.0.1:${address.port}`;
    const clients = [];
    t.after(async () => {
        clients.forEach((client) => client.disconnect());
        await new Promise((resolve) => socketServer.close(resolve));
    });

    const tenantAUserOne = await connectClient(url, ids.tenantAUserOne, "tenant-a");
    clients.push(tenantAUserOne);
    const tenantAUserTwo = await connectClient(url, ids.tenantAUserTwo, "tenant-a");
    clients.push(tenantAUserTwo);
    const tenantBUser = await connectClient(url, ids.tenantBUser, "tenant-b");
    clients.push(tenantBUser);

    const tenantAJoinedOne = waitForEvent(tenantAUserOne, "conversation:joined");
    tenantAUserOne.emit("conversation:join", ids.tenantAConversation);
    await tenantAJoinedOne;

    const tenantAJoinedTwo = waitForEvent(tenantAUserTwo, "conversation:joined");
    tenantAUserTwo.emit("conversation:join", ids.tenantAConversation);
    await tenantAJoinedTwo;

    const unauthorizedJoin = waitForEvent(tenantBUser, "chat:error");
    tenantBUser.emit("conversation:join", ids.tenantAConversation);
    assert.equal((await unauthorizedJoin).message, "Conversation not found");

    let tenantBReceivedMessage = false;
    let tenantBReceivedNotification = false;
    let tenantASenderReceivedNotification = false;
    tenantBUser.on("message:new", () => {
        tenantBReceivedMessage = true;
    });
    tenantBUser.on("notification:new", () => {
        tenantBReceivedNotification = true;
    });
    tenantAUserOne.on("notification:new", () => {
        tenantASenderReceivedNotification = true;
    });

    const notificationReceived = waitForEvent(tenantAUserTwo, "notification:new");

    const messageReceivedBySender = waitForEvent(tenantAUserOne, "message:new");
    const messageReceivedByTenantMember = waitForEvent(tenantAUserTwo, "message:new");
    tenantAUserOne.emit("message:send", {
        conversationId: ids.tenantAConversation,
        content: "Tenant A private message",
    });

    const [senderDelivery, memberDelivery] = await Promise.all([
        messageReceivedBySender,
        messageReceivedByTenantMember,
    ]);

    assert.equal(senderDelivery.message.content, "Tenant A private message");
    assert.equal(memberDelivery.message.content, "Tenant A private message");
    assert.equal(senderDelivery.message.tenantId, "tenant-a");
    const notification = await notificationReceived;
    assert.equal(notification.userId, ids.tenantAUserTwo);
    assert.equal(notification.tenantId, "tenant-a");
    assert.equal(notification.referenceId, ids.tenantAConversation);
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal(tenantBReceivedMessage, false);
    assert.equal(tenantBReceivedNotification, false);
    assert.equal(tenantASenderReceivedNotification, false);
    assert.equal(tenantConnections.get("tenant-a").messages.length, 1);
    assert.equal(tenantConnections.get("tenant-b").messages.length, 0);
    assert.equal(tenantConnections.get("tenant-a").notifications.length, 1);
    assert.equal(tenantConnections.get("tenant-a").notifications[0].userId, ids.tenantAUserTwo);
    assert.equal(tenantConnections.get("tenant-b").notifications.length, 0);

    const unauthorizedSend = waitForEvent(tenantBUser, "chat:error");
    tenantBUser.emit("message:send", {
        conversationId: ids.tenantAConversation,
        content: "Cross-tenant attempt",
    });
    assert.equal((await unauthorizedSend).message, "Conversation not found");
    assert.equal(tenantConnections.get("tenant-b").messages.length, 0);
});
