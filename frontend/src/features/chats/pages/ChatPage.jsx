import { useCallback, useEffect, useRef, useState } from "react";
import {
  MessageSquare,
  Send,
  Plus,
  Search,
  Hash,
  User,
  Trash2,
} from "lucide-react";
import { chatApi } from "../api/chatApi";
import { useAuthStore } from "../../../stores/authStore";
import { getSocket, joinConversation, leaveConversation } from "../../../lib/socket";
import { Alert } from "../../../components/common/Alert";
import { Badge } from "../../../components/common/Badge";
import { Button } from "../../../components/common/Button";
import { ConfirmDialog } from "../../../components/common/ConfirmDialog";
import { Modal } from "../../../components/common/Modal";
import { Skeleton } from "../../../components/common/Skeleton";

const getPayload = (res) => res?.data ?? res;

// Format 12-hour AM/PM time strictly, e.g. "10:30 AM", "02:15 PM"
const formatTimeAMPM = (dateInput) => {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

// Relative format for sidebar lists (e.g. "10:30 AM" if today, otherwise "Oct 28")
const formatSidebarTime = (dateInput) => {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return "";
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) {
    return d.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
};

export function ChatPage() {
  const currentUser = useAuthStore((state) => state.user);
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [memberSearch, setMemberSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const messagesContainerRef = useRef(null);

  // Force page start from top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Helper to extract clean colleague name
  const getConversationTitle = useCallback((conv) => {
    if (!conv) return "Direct Chat";
    if (conv.name) return conv.name;
    if (conv.title) return conv.title;
    const myId = (currentUser?.id || currentUser?._id || currentUser?.userId || "").toString();
    const others = (conv.participants || []).filter((p) => {
      const pId = (p?._id || p?.id || p || "").toString();
      return pId !== myId;
    });
    const names = others.map((p) => {
      if (p.name) return p.name;
      if (p.firstName || p.lastName) return `${p.firstName || ""} ${p.lastName || ""}`.trim();
      return p.email || "Colleague";
    });
    return names.filter(Boolean).join(", ") || "Direct Chat";
  }, [currentUser]);

  // Load conversations
  const loadConversations = useCallback(async () => {
    try {
      const res = await chatApi.getConversations();
      const data = getPayload(res);
      const convList = Array.isArray(data) ? data : data?.conversations || [];
      const activeId = (activeConversation?._id || activeConversation?.id)?.toString();
      const updatedList = convList.map((c) => {
        const cId = (c._id || c.id)?.toString();
        if (activeId && cId === activeId) {
          return { ...c, unreadCount: 0 };
        }
        return c;
      });
      setConversations(updatedList);
      if (!activeConversation && updatedList.length > 0) {
        setActiveConversation(updatedList[0]);
      }
    } catch (err) {
      setError(err?.message || "Failed to load chat channels.");
    } finally {
      setIsLoading(false);
    }
  }, [activeConversation]);

  // Load messages for active conversation
  const loadMessages = useCallback(async (convId) => {
    if (!convId) return [];
    try {
      const res = await chatApi.getMessages(convId, { limit: 100 });
      const data = getPayload(res);
      const list = Array.isArray(data) ? data : data?.messages || [];
      setMessages(list);
      // When messages are loaded and marked as read on server, dispatch sidebar sync
      window.dispatchEvent(new CustomEvent("chats:updated"));
      return list;
    } catch {
      // Ignore background refresh errors
      return [];
    }
  }, []);

  // Select conversation and immediately clear unread badge locally & on server
  const handleSelectConversation = useCallback(async (conv) => {
    if (!conv) return;
    const convId = conv._id || conv.id;
    setActiveConversation({ ...conv, unreadCount: 0 });
    setConversations((prev) =>
      prev.map((c) => ((c._id || c.id) === convId ? { ...c, unreadCount: 0 } : c))
    );
    const msgs = await loadMessages(convId);
    const unreadIds = (Array.isArray(msgs) ? msgs : [])
      .filter((m) => m && !m.isRead && (m._id || m.id))
      .map((m) => m._id || m.id)
      .slice(-20);
    await Promise.allSettled(unreadIds.map((id) => chatApi.markAsRead(id)));
    window.dispatchEvent(new CustomEvent("chats:updated"));
  }, [loadMessages]);

  // Load team members
  const loadTeamMembers = useCallback(async () => {
    try {
      const res = await chatApi.getTeamMembers();
      const data = getPayload(res);
      const members = Array.isArray(data) ? data : data?.data || [];
      if (Array.isArray(members) && members.length > 0) {
        setTeamMembers(members);
      }
    } catch {
      // Ignore background error
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadConversations();
    loadTeamMembers();
  }, [loadConversations, loadTeamMembers]);

  // When active conversation changes
  useEffect(() => {
    if (activeConversation) {
      const convId = activeConversation._id || activeConversation.id;
      loadMessages(convId);
      setConversations((prev) =>
        prev.map((c) => ((c._id || c.id) === convId ? { ...c, unreadCount: 0 } : c))
      );
      window.dispatchEvent(new CustomEvent("chats:updated"));
    }
  }, [activeConversation, loadMessages]);

  // Auto-scroll ONLY inside the messages container
  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages]);

  // Socket.IO realtime messages with a slow REST fallback.
  useEffect(() => {
    const socket = getSocket();
    const activeId = (activeConversation?._id || activeConversation?.id)?.toString();

    if (activeId) joinConversation(activeId);

    const onMessage = (payload) => {
      const message = payload?.message || payload;
      const conversationId = (message?.conversationId || payload?.conversationId || "").toString();
      if (!message || !conversationId) return;

      if (activeId && conversationId === activeId) {
        setMessages((prev) => {
          const messageId = (message._id || message.id)?.toString();
          if (messageId && prev.some((item) => (item._id || item.id)?.toString() === messageId)) {
            return prev;
          }
          return [...prev.filter((item) => !String(item._id || "").startsWith("temp-")), message];
        });
      }

      setConversations((prev) => prev.map((conversation) => {
        const id = (conversation._id || conversation.id)?.toString();
        if (id !== conversationId) return conversation;
        return {
          ...conversation,
          lastMessage: message.content,
          lastMessageAt: message.createdAt,
          unreadCount: activeId === conversationId
            ? 0
            : (Number(conversation.unreadCount) || 0) + 1,
        };
      }));
      window.dispatchEvent(new CustomEvent("chats:updated"));
    };

    socket?.on("message:new", onMessage);

    const timer = setInterval(() => {
      loadConversations();
      loadTeamMembers();
    }, 30000);

    return () => {
      if (activeId) leaveConversation(activeId);
      socket?.off("message:new", onMessage);
      clearInterval(timer);
    };
  }, [activeConversation, loadConversations, loadTeamMembers]);

  const handleDeleteConversation = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError("");
    try {
      const convId = deleteTarget._id || deleteTarget.id;
      await chatApi.deleteConversation(convId);
      if ((activeConversation?._id || activeConversation?.id) === convId) {
        setActiveConversation(null);
        setMessages([]);
      }
      setDeleteTarget(null);
      await loadConversations();
      window.dispatchEvent(new CustomEvent("chats:updated"));
    } catch (requestError) {
      setError(requestError.message || "Could not delete conversation.");
    } finally {
      setIsDeleting(false);
    }
  };

  // Send message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || !activeConversation || isSending) return;
    setIsSending(true);
    const convId = activeConversation._id || activeConversation.id;
    const textToSend = messageText.trim();
    setMessageText("");

    const myName = currentUser?.name ||
      (currentUser?.firstName ? `${currentUser.firstName} ${currentUser.lastName || ""}`.trim() : null) ||
      "You";

    // Optimistic UI update
    const optimisticMsg = {
      _id: `temp-${Date.now()}`,
      content: textToSend,
      senderId: currentUser?._id || currentUser?.userId,
      senderName: myName,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticMsg]);

    try {
      await chatApi.sendMessage(convId, { content: textToSend, messageType: "text" });
      loadMessages(convId);
      loadConversations();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to deliver message.");
    } finally {
      setIsSending(false);
    }
  };

  // Start new conversation or navigate to existing
  const handleStartConversation = async (participantId) => {
    try {
      const currentUserId = (currentUser?.id || currentUser?._id || currentUser?.userId || "").toString();
      const targetId = (participantId?._id || participantId?.id || participantId || "").toString();
      if (!targetId || targetId === currentUserId) {
        setError("Cannot start a direct message with yourself.");
        return;
      }

      // Check if conversation already exists
      const existing = conversations.find((c) =>
        c.type === "direct" &&
        c.participants?.some((p) => {
          const pid = (p?._id || p?.id || p || "").toString();
          return pid === targetId;
        })
      );

      if (existing) {
        handleSelectConversation(existing);
        setIsNewChatOpen(false);
        return;
      }

      const res = await chatApi.createConversation({
        type: "direct",
        participants: [currentUserId, targetId],
      });
      const data = getPayload(res);
      const newConv = data?.conversation || data;
      setConversations((prev) => [{ ...newConv, unreadCount: 0 }, ...prev]);
      setActiveConversation({ ...newConv, unreadCount: 0 });
      setIsNewChatOpen(false);
      loadMessages(newConv._id || newConv.id);
      window.dispatchEvent(new CustomEvent("chats:updated"));
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to start direct message.");
    }
  };

  const myId = (currentUser?.id || currentUser?._id || currentUser?.userId || "").toString();

  // Combine teamMembers with any participants found across all conversations
  const mergedMemberMap = new Map();

  teamMembers.forEach((m) => {
    const mId = (m?.id || m?._id || "").toString();
    if (mId && mId !== myId) {
      mergedMemberMap.set(mId, {
        _id: mId,
        id: mId,
        name: m.name || `${m.firstName || ""} ${m.lastName || ""}`.trim() || m.email,
        email: m.email || "",
        role: m.role || "Member",
        profilePhoto: m.profilePhoto || "",
      });
    }
  });

  // Also extract any participants present in loaded conversations
  conversations.forEach((conv) => {
    (conv.participants || []).forEach((p) => {
      if (typeof p === "object" && p !== null) {
        const pId = (p._id || p.id || "").toString();
        if (pId && pId !== myId && !mergedMemberMap.has(pId)) {
          mergedMemberMap.set(pId, {
            _id: pId,
            id: pId,
            name: p.name || `${p.firstName || ""} ${p.lastName || ""}`.trim() || p.email || "Colleague",
            email: p.email || "",
            role: p.role || "Member",
            profilePhoto: p.profilePhoto || "",
          });
        }
      }
    });
  });

  const allColleagues = Array.from(mergedMemberMap.values());

  // Helper to find conversation for a colleague
  const getColleagueConversation = (memberId) => {
    const mId = memberId?.toString();
    return conversations.find(
      (c) =>
        c.type === "direct" &&
        c.participants?.some((p) => (p._id || p.id || p).toString() === mId)
    );
  };

  // Sort colleagues: Most recently communicated with first, then alphabetically
  const sortedColleagues = [...allColleagues].sort((a, b) => {
    const aId = (a._id || a.id).toString();
    const bId = (b._id || b.id).toString();
    const convA = getColleagueConversation(aId);
    const convB = getColleagueConversation(bId);

    const timeA = convA?.lastMessageAt
      ? new Date(convA.lastMessageAt).getTime()
      : convA?.updatedAt
      ? new Date(convA.updatedAt).getTime()
      : 0;
    const timeB = convB?.lastMessageAt
      ? new Date(convB.lastMessageAt).getTime()
      : convB?.updatedAt
      ? new Date(convB.updatedAt).getTime()
      : 0;

    if (timeA !== timeB) {
      return timeB - timeA; // Descending: most recent at top
    }

    const nameA = (a.name || `${a.firstName || ""} ${a.lastName || ""}`.trim() || a.email || "").toLowerCase();
    const nameB = (b.name || `${b.firstName || ""} ${b.lastName || ""}`.trim() || b.email || "").toLowerCase();
    return nameA.localeCompare(nameB);
  });

  const filteredColleagues = sortedColleagues.filter((m) => {
    const mId = (m._id || m.id).toString();
    const conv = getColleagueConversation(mId);
    const lastMsgContent = typeof conv?.lastMessage === "string" ? conv.lastMessage : (conv?.lastMessage?.content || "");
    const searchTarget = `${m.firstName || ""} ${m.lastName || ""} ${m.email || ""} ${m.name || ""} ${m.role || ""} ${lastMsgContent}`.toLowerCase();
    return searchTarget.includes(searchTerm.toLowerCase());
  });

  const channels = conversations.filter((c) => {
    if (c.type !== "group") return false;
    const title = getConversationTitle(c);
    return title.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const filteredMembers = allColleagues.filter((m) => {
    const name = `${m.firstName || ""} ${m.lastName || ""} ${m.email || ""}`.toLowerCase();
    return name.includes(memberSearch.toLowerCase());
  });

  return (
    <div className="h-[calc(100vh-140px)] flex flex-col space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-base font-semibold text-slate-900 tracking-tight">Team Messages</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time direct messages and team workspace collaboration.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="primary" size="sm" onClick={() => setIsNewChatOpen(true)}>
            <Plus className="w-3.5 h-3.5 mr-1" /> New Chat
          </Button>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError("")} />}

      {/* Main Two-Panel Layout */}
      <div className="flex-1 flex bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        {/* Left Panel: Conversation & Members List */}
        <div className="w-72 sm:w-80 border-r border-slate-200 flex flex-col bg-white">
          <div className="p-3 border-b border-slate-200">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search colleagues or messages..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {isLoading ? (
              <div className="p-3 space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : (
              <>
                {/* 1. Workspace Channels (if any) */}
                {channels.length > 0 && (
                  <div className="py-2">
                    <div className="px-3.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Channels
                    </div>
                    {channels.map((conv) => {
                      const convId = conv._id || conv.id;
                      const isSelected = (activeConversation?._id || activeConversation?.id) === convId;
                      const title = getConversationTitle(conv);
                      const lastMsg = conv.lastMessage?.content || conv.lastMessage || "No messages yet";
                      const unread = Number(conv.unreadCount) || 0;
                      const lastTime = conv.lastMessageAt || conv.updatedAt;

                      return (
                        <div
                          key={convId}
                          className={`w-full text-left px-3.5 py-2.5 transition-colors border-l-2 flex items-start gap-1 ${
                            isSelected ? "bg-slate-100/80 border-slate-900 font-semibold" : "border-transparent hover:bg-slate-50"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectConversation(conv)}
                            className="flex-1 min-w-0 text-left"
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                                <Hash className="w-3.5 h-3.5" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                  <p className="text-xs font-semibold text-slate-900 truncate">{title}</p>
                                  <div className="flex items-center gap-1 shrink-0 ml-1">
                                    {lastTime && (
                                      <span className="text-[10px] text-slate-400 font-medium">
                                        {formatSidebarTime(lastTime)}
                                      </span>
                                    )}
                                    {unread > 0 && (
                                      <span className="px-1.5 py-0.5 text-[10px] font-bold bg-amber-500 text-white rounded-full">
                                        {unread}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <p className="text-[11px] text-slate-400 truncate">{lastMsg}</p>
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            title="Delete conversation"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteTarget(conv);
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* 2. Team Members / Direct Messaging (Sorted by Recent Communication) */}
                <div className="py-2">
                  <div className="px-3.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Colleagues ({filteredColleagues.length})
                  </div>

                  {filteredColleagues.length === 0 ? (
                    <div className="p-5 text-center text-xs text-slate-400">
                      No team members found.
                    </div>
                  ) : (
                    filteredColleagues.map((member) => {
                      const mId = (member._id || member.id).toString();
                      const existingConv = getColleagueConversation(mId);
                      const isSelected = activeConversation?.participants?.some(
                        (p) => (p._id || p.id || p).toString() === mId
                      );
                      const name =
                        member.name ||
                        `${member.firstName || ""} ${member.lastName || ""}`.trim() ||
                        member.email;
                      const roleName = member.role ? member.role.replace(/_/g, " ") : "Member";
                      const lastMsg = typeof existingConv?.lastMessage === "string"
                        ? existingConv.lastMessage
                        : existingConv?.lastMessage?.content;
                      const unread = Number(existingConv?.unreadCount) || 0;
                      const lastTime = existingConv?.lastMessageAt || existingConv?.updatedAt;

                      return (
                        <button
                          key={mId}
                          onClick={() => {
                            if (existingConv) {
                              handleSelectConversation(existingConv);
                            } else {
                              handleStartConversation(mId);
                            }
                          }}
                          className={`w-full text-left px-3.5 py-2.5 transition-colors border-l-2 ${
                            isSelected ? "bg-slate-100/80 border-slate-900" : "border-transparent hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="relative shrink-0">
                              {member.profilePhoto ? (
                                <img
                                  src={member.profilePhoto}
                                  alt={name}
                                  className="w-8 h-8 rounded-full object-cover border border-slate-200"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-semibold text-xs uppercase">
                                  {name[0] || "U"}
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <p className="text-xs font-semibold text-slate-900 truncate">{name}</p>
                                <div className="flex items-center gap-1 shrink-0 ml-1">
                                  {lastTime && (
                                    <span className="text-[10px] text-slate-400 font-medium">
                                      {formatSidebarTime(lastTime)}
                                    </span>
                                  )}
                                  {unread > 0 && (
                                    <span className="px-1.5 py-0.5 text-[10px] font-bold bg-amber-500 text-white rounded-full">
                                      {unread}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <p className="text-[11px] text-slate-500 truncate capitalize mt-0.5">
                                {lastMsg || roleName}
                              </p>
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Panel: Active Chat Thread */}
        <div className="flex-1 flex flex-col bg-slate-50/40">
          {activeConversation ? (
            <>
              {/* Active Conversation Header */}
              <div className="px-5 py-3 border-b border-slate-200 bg-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-semibold text-xs">
                    {activeConversation.type === "group" ? (
                      <Hash className="w-4 h-4" />
                    ) : (
                      getConversationTitle(activeConversation)[0]?.toUpperCase() || "U"
                    )}
                  </div>
                  <div>
                    <h2 className="text-xs font-semibold text-slate-900">
                      {getConversationTitle(activeConversation)}
                    </h2>
                    <p className="text-[11px] text-slate-500 capitalize">
                      {activeConversation.type === "group" ? "Team Channel" : "Direct Message"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Messages Thread Container - Isolated Scroll */}
              <div ref={messagesContainerRef} className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-center">
                    <div className="text-xs text-slate-400 space-y-1">
                      <MessageSquare className="w-8 h-8 mx-auto text-slate-300" />
                      <p>No messages in this conversation yet.</p>
                      <p className="text-[11px] text-slate-400">Say hello to start the thread.</p>
                    </div>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const currentUserId = (currentUser?.id || currentUser?._id || currentUser?.userId || "").toString();
                    const senderId = (msg.senderId?._id || msg.senderId?.id || msg.senderId || "").toString();
                    const isMine = senderId === currentUserId;
                    const senderName = isMine
                      ? "You"
                      : msg.senderName || msg.sender?.name || "Colleague";

                    return (
                      <div
                        key={msg._id || msg.id}
                        className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                      >
                        <span className="text-[10px] text-slate-400 mb-0.5 px-1 font-medium">
                          {senderName} • {formatTimeAMPM(msg.createdAt)}
                        </span>
                        <div
                          className={`max-w-[70%] px-3.5 py-2 rounded-xl text-xs leading-relaxed ${
                            isMine
                              ? "bg-slate-900 text-white rounded-br-none"
                              : "bg-white border border-slate-200 text-slate-900 rounded-bl-none shadow-xs"
                          }`}
                        >
                          {msg.content}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Message Composer */}
              <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-200 bg-white flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Type a message..."
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={!messageText.trim() || isSending}
                >
                  <Send className="w-3.5 h-3.5 mr-1" /> Send
                </Button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-center">
              <div className="text-xs text-slate-400 space-y-2">
                <MessageSquare className="w-10 h-10 mx-auto text-slate-300" />
                <p>Select a conversation or start a new direct chat.</p>
                <Button size="xs" variant="primary" onClick={() => setIsNewChatOpen(true)}>
                  New Message
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* New Conversation Modal */}
      <Modal
        isOpen={isNewChatOpen}
        onClose={() => setIsNewChatOpen(false)}
        title="Direct Messages Directory"
        size="md"
      >
        <div className="space-y-3">
          <p className="text-xs text-slate-500">
            Select any team member from your tenant to start a private conversation:
          </p>
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by colleague name or email..."
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
            />
          </div>
          <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {filteredMembers.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400">
                No colleagues match your search.
              </div>
            ) : (
              filteredMembers.map((member) => {
                const targetUserId = (member.id || member._id || "").toString();
                return (
                  <div
                    key={targetUserId}
                    className="p-3 flex items-center justify-between hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-semibold uppercase">
                        {(member.firstName?.[0] || member.name?.[0] || "U").toUpperCase()}
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                          {member.name || `${member.firstName} ${member.lastName}`}
                          <Badge variant="outline" size="sm" className="capitalize text-[10px] py-0 px-1.5 font-normal">
                            {member.role?.replace("_", " ") || "Member"}
                          </Badge>
                        </div>
                        <div className="text-[11px] text-slate-500">{member.email}</div>
                      </div>
                    </div>
                    <Button
                      size="xs"
                      variant="primary"
                      onClick={() => handleStartConversation(targetUserId)}
                    >
                      Message
                    </Button>
                  </div>
                );
              })
            )}
          </div>
          <div className="flex justify-end pt-2">
            <Button variant="secondary" onClick={() => setIsNewChatOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConversation}
        isLoading={isDeleting}
        title="Delete conversation"
        message="This removes the conversation and its messages for your workspace."
        confirmText="Confirm Delete"
      />
    </div>
  );
}
