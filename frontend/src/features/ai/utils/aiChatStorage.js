const STORAGE_PREFIX = "erp_ai_chats_v1";
const MAX_SESSIONS = 40;

export const WELCOME_MESSAGE = {
  role: "assistant",
  content: "Hi! Ask me anything about your team, projects, payroll, or business metrics.",
  typing: false,
};

const storageKey = (scopeKey) => `${STORAGE_PREFIX}:${scopeKey}`;

const safeParse = (raw) => {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const buildChatScopeKey = (user) => {
  const tenantId = user?.tenantId || user?.tenant?.id || "unknown-tenant";
  const userId = user?.id || user?._id || user?.email || "anonymous";
  return `${tenantId}:${userId}`;
};

export const createEmptySession = () => {
  const now = Date.now();
  return {
    id: `chat_${now}_${Math.random().toString(36).slice(2, 8)}`,
    title: "New chat",
    createdAt: now,
    updatedAt: now,
    messages: [{ ...WELCOME_MESSAGE }],
  };
};

const normalizeSession = (session) => {
  if (!session?.id) return null;
  const messages = Array.isArray(session.messages)
    ? session.messages
        .filter((msg) => msg?.role && typeof msg.content === "string")
        .map(({ role, content }) => ({
          role: role === "user" ? "user" : "assistant",
          content,
          typing: false,
        }))
    : [{ ...WELCOME_MESSAGE }];

  return {
    id: String(session.id),
    title: String(session.title || "New chat").slice(0, 80),
    createdAt: Number(session.createdAt) || Date.now(),
    updatedAt: Number(session.updatedAt) || Date.now(),
    messages: messages.length ? messages : [{ ...WELCOME_MESSAGE }],
  };
};

export const loadChatState = (scopeKey) => {
  if (!scopeKey || typeof localStorage === "undefined") {
    const session = createEmptySession();
    return { activeSessionId: session.id, sessions: [session] };
  }

  const parsed = safeParse(localStorage.getItem(storageKey(scopeKey)));
  const sessions = Array.isArray(parsed?.sessions)
    ? parsed.sessions.map(normalizeSession).filter(Boolean)
    : [];

  if (!sessions.length) {
    const session = createEmptySession();
    return { activeSessionId: session.id, sessions: [session] };
  }

  const activeSessionId = sessions.some((s) => s.id === parsed?.activeSessionId)
    ? parsed.activeSessionId
    : sessions[0].id;

  return {
    activeSessionId,
    sessions: sessions
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, MAX_SESSIONS),
  };
};

export const saveChatState = (scopeKey, { activeSessionId, sessions }) => {
  if (!scopeKey || typeof localStorage === "undefined") return;
  const normalized = (sessions || [])
    .map(normalizeSession)
    .filter(Boolean)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_SESSIONS);

  localStorage.setItem(
    storageKey(scopeKey),
    JSON.stringify({
      activeSessionId,
      sessions: normalized,
    })
  );
};

export const deriveChatTitle = (messages) => {
  const firstUser = (messages || []).find((msg) => msg.role === "user" && msg.content?.trim());
  if (!firstUser) return "New chat";
  const title = firstUser.content.trim().replace(/\s+/g, " ");
  return title.length > 48 ? `${title.slice(0, 48)}…` : title;
};

export const formatChatTime = (timestamp) => {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(timestamp));
  } catch {
    return "";
  }
};
