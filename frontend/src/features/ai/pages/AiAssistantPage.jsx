import { useEffect, useMemo, useRef, useState } from "react";
import {
  FileSpreadsheet,
  FileCheck,
  Send,
  RefreshCw,
  Copy,
  Check,
  Search,
  Plus,
  MessageSquare,
  Trash2,
} from "lucide-react";
import { aiApi } from "../api/aiApi";
import { AssistantMessageContent } from "../components/AssistantMessageContent";
import {
  buildChatScopeKey,
  createEmptySession,
  deriveChatTitle,
  formatChatTime,
  loadChatState,
  saveChatState,
  WELCOME_MESSAGE,
} from "../utils/aiChatStorage";
import { Alert } from "../../../components/common/Alert";
import { Button } from "../../../components/common/Button";
import { Skeleton } from "../../../components/common/Skeleton";
import { useAuthStore } from "../../../stores/authStore";

const getPayload = (res) => res?.data ?? res;

/** Reveal answer in natural typing chunks (faster for long replies). */
function typewriterReveal(fullText, onUpdate, onDone, signal) {
  const text = String(fullText || "");
  let index = 0;

  const step = () => {
    if (signal?.aborted) return;

    if (index >= text.length) {
      onDone();
      return;
    }

    const remaining = text.length - index;
    let chunk = remaining > 400 ? 6 : remaining > 180 ? 4 : remaining > 80 ? 3 : 2;
    const nextChar = text[index];
    if (nextChar === "\n") chunk = 1;
    else if (/[.,:;!?]/.test(nextChar)) chunk = 1;

    index = Math.min(text.length, index + chunk);
    onUpdate(text.slice(0, index));

    const delay =
      nextChar === "\n" ? 28
        : /[.,:;!?]/.test(nextChar) ? 22
          : remaining > 300 ? 8
            : remaining > 120 ? 12
              : 16;

    window.setTimeout(step, delay);
  };

  step();
}

export function AiAssistantPage() {
  const user = useAuthStore((state) => state.user);
  const scopeKey = useMemo(() => buildChatScopeKey(user), [user]);

  const [activeTool, setActiveTool] = useState("chat");
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isTypingAnswer, setIsTypingAnswer] = useState(false);
  const [historyReady, setHistoryReady] = useState(false);

  const [reportType, setReportType] = useState("finance");
  const [reportPrompt, setReportPrompt] = useState("");
  const [generatedReport, setGeneratedReport] = useState("");
  const [isReportLoading, setIsReportLoading] = useState(false);

  const [resumeText, setResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [screenResult, setScreenResult] = useState(null);
  const [isScreenLoading, setIsScreenLoading] = useState(false);

  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const chatScrollRef = useRef(null);
  const chatBottomRef = useRef(null);
  const typingAbortRef = useRef(null);
  const persistReadyRef = useRef(false);

  const activeSession = sessions.find((session) => session.id === activeSessionId) || null;
  const chatMessages = activeSession?.messages || [{ ...WELCOME_MESSAGE }];

  // Load persisted chats for this tenant/user.
  useEffect(() => {
    typingAbortRef.current?.abort();
    setIsTypingAnswer(false);
    setIsChatLoading(false);
    persistReadyRef.current = false;

    const loaded = loadChatState(scopeKey);
    setSessions(loaded.sessions);
    setActiveSessionId(loaded.activeSessionId);
    setHistoryReady(true);

    // Avoid writing the just-loaded snapshot back immediately.
    const timer = window.setTimeout(() => {
      persistReadyRef.current = true;
    }, 0);
    return () => window.clearTimeout(timer);
  }, [scopeKey]);

  // Persist whenever sessions change (after load). Debounce while the assistant is typing.
  useEffect(() => {
    if (!historyReady || !persistReadyRef.current || !activeSessionId) return;
    const timer = window.setTimeout(() => {
      saveChatState(scopeKey, { activeSessionId, sessions });
    }, isTypingAnswer ? 450 : 120);
    return () => window.clearTimeout(timer);
  }, [scopeKey, activeSessionId, sessions, historyReady, isTypingAnswer]);

  const scrollChatToBottom = (behavior = "smooth") => {
    requestAnimationFrame(() => {
      chatBottomRef.current?.scrollIntoView({ behavior, block: "end" });
      const el = chatScrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
  };

  useEffect(() => {
    if (activeTool !== "chat") return;
    scrollChatToBottom(isTypingAnswer || isChatLoading ? "auto" : "smooth");
  }, [chatMessages, isChatLoading, isTypingAnswer, activeTool, activeSessionId]);

  useEffect(() => () => {
    typingAbortRef.current?.abort();
  }, []);

  const updateActiveSession = (updater) => {
    setSessions((prev) =>
      prev.map((session) => {
        if (session.id !== activeSessionId) return session;
        const next = updater(session);
        return {
          ...next,
          updatedAt: Date.now(),
          title: deriveChatTitle(next.messages),
        };
      })
    );
  };

  const handleNewChat = () => {
    if (isChatLoading || isTypingAnswer) return;
    typingAbortRef.current?.abort();
    setIsTypingAnswer(false);
    const session = createEmptySession();
    setSessions((prev) => [session, ...prev]);
    setActiveSessionId(session.id);
    setError("");
    setChatInput("");
  };

  const handleSelectChat = (sessionId) => {
    if (sessionId === activeSessionId || isChatLoading || isTypingAnswer) return;
    typingAbortRef.current?.abort();
    setIsTypingAnswer(false);
    setActiveSessionId(sessionId);
    setError("");
  };

  const handleDeleteChat = (sessionId, event) => {
    event?.stopPropagation?.();
    if (isChatLoading || isTypingAnswer) return;

    typingAbortRef.current?.abort();
    setIsTypingAnswer(false);

    setSessions((prev) => {
      const remaining = prev.filter((session) => session.id !== sessionId);
      if (!remaining.length) {
        const fresh = createEmptySession();
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (sessionId === activeSessionId) {
        setActiveSessionId(remaining[0].id);
      }
      return remaining;
    });
  };

  const revealAssistantAnswer = (fullAnswer) => {
    typingAbortRef.current?.abort();
    const controller = new AbortController();
    typingAbortRef.current = controller;

    setIsTypingAnswer(true);
    updateActiveSession((session) => ({
      ...session,
      messages: [
        ...session.messages,
        { role: "assistant", content: "", typing: true },
      ],
    }));

    typewriterReveal(
      fullAnswer,
      (partial) => {
        updateActiveSession((session) => {
          const messages = [...session.messages];
          const last = messages[messages.length - 1];
          if (last?.role === "assistant" && last.typing) {
            messages[messages.length - 1] = { ...last, content: partial };
          }
          return { ...session, messages };
        });
      },
      () => {
        if (controller.signal.aborted) return;
        updateActiveSession((session) => {
          const messages = [...session.messages];
          const last = messages[messages.length - 1];
          if (last?.role === "assistant") {
            messages[messages.length - 1] = {
              role: "assistant",
              content: fullAnswer,
              typing: false,
            };
          }
          return { ...session, messages };
        });
        setIsTypingAnswer(false);
        scrollChatToBottom("smooth");
      },
      controller.signal
    );
  };

  const handleChatSubmit = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatLoading || isTypingAnswer || !activeSessionId) return;
    const query = chatInput.trim();
    setChatInput("");
    setError("");

    const historySnapshot = chatMessages
      .filter((msg) => msg.role === "user" || msg.role === "assistant")
      .slice(-8)
      .map(({ role, content }) => ({ role, content }));

    updateActiveSession((session) => ({
      ...session,
      messages: [...session.messages, { role: "user", content: query }],
    }));
    setIsChatLoading(true);
    scrollChatToBottom("smooth");

    try {
      const res = await aiApi.chat({ message: query, history: historySnapshot });
      const data = getPayload(res);
      const answer =
        data?.response ||
        data?.data?.response ||
        data?.reply ||
        data?.content ||
        (typeof data === "string" ? data : "Analysis complete.");
      setIsChatLoading(false);
      revealAssistantAnswer(answer);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to process question.");
      setIsChatLoading(false);
    }
  };

  const handleGenerateReport = async (e) => {
    e.preventDefault();
    setIsReportLoading(true);
    setError("");
    setGeneratedReport("");
    try {
      const res = await aiApi.generateReport({
        reportType,
        prompt: reportPrompt.trim() || undefined,
      });
      const data = getPayload(res);
      const report =
        data?.report ||
        data?.data?.report ||
        (typeof data === "string" ? data : JSON.stringify(data, null, 2));
      setGeneratedReport(report);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to generate report.");
    } finally {
      setIsReportLoading(false);
    }
  };

  const handleScreenResume = async (e) => {
    e.preventDefault();
    if (!resumeText.trim() || !jobDescription.trim()) return;
    setIsScreenLoading(true);
    setError("");
    setScreenResult(null);
    try {
      const res = await aiApi.screenResume({
        resumeText: resumeText.trim(),
        jobDescription: jobDescription.trim(),
      });
      const data = getPayload(res);
      setScreenResult(
        data?.assessment
        || data?.evaluation
        || data?.data?.assessment
        || data?.data?.evaluation
        || data
      );
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to screen resume.");
    } finally {
      setIsScreenLoading(false);
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 tracking-tight">AI Assistant</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Query business data, generate reports, or screen resumes.
          </p>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError("")} />}

      <div className="border-b border-slate-200">
        <nav className="flex space-x-6">
          {[
            { id: "chat", label: "Chat", icon: Search },
            { id: "report", label: "Reports", icon: FileSpreadsheet },
            { id: "resume", label: "Resume Screener", icon: FileCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTool(tab.id)}
                className={`pb-3 text-xs font-medium border-b-2 flex items-center gap-1.5 transition-colors ${
                  activeTool === tab.id
                    ? "border-slate-900 text-slate-900 font-semibold"
                    : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {activeTool === "chat" && (
        <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-4">
          {/* Previous chats */}
          <aside className="surface-card flex flex-col h-[520px] overflow-hidden">
            <div className="px-3 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800">Previous chats</span>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleNewChat}
                disabled={isChatLoading || isTypingAnswer}
                className="!px-2 !py-1"
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                New
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {!historyReady ? (
                <div className="space-y-2 p-1">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : sessions.length === 0 ? (
                <p className="text-[11px] text-slate-400 px-2 py-4 text-center">No chats yet.</p>
              ) : (
                sessions.map((session) => {
                  const isActive = session.id === activeSessionId;
                  return (
                    <div
                      key={session.id}
                      className={`group flex items-start gap-1 rounded-lg border px-2 py-2 transition-colors ${
                        isActive
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-transparent hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectChat(session.id)}
                        disabled={isChatLoading || isTypingAnswer}
                        className="flex-1 min-w-0 text-left disabled:opacity-60"
                      >
                        <div className="flex items-center gap-1.5">
                          <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-slate-300" : "text-slate-400"}`} />
                          <span className="text-[11px] font-medium truncate">{session.title}</span>
                        </div>
                        <p className={`text-[10px] mt-0.5 pl-5 ${isActive ? "text-slate-400" : "text-slate-400"}`}>
                          {formatChatTime(session.updatedAt)}
                        </p>
                      </button>
                      <button
                        type="button"
                        title="Delete chat"
                        onClick={(event) => handleDeleteChat(session.id, event)}
                        disabled={isChatLoading || isTypingAnswer}
                        className={`mt-0.5 rounded p-1 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-40 ${
                          isActive ? "hover:bg-slate-700 text-slate-300" : "hover:bg-slate-200 text-slate-400"
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </aside>

          {/* Active conversation */}
          <div className="surface-card flex flex-col h-[520px] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800 truncate pr-3">
                {activeSession?.title || "Conversation"}
              </span>
              <span className="text-[10px] text-slate-400 font-mono shrink-0">
                {isTypingAnswer ? "Typing…" : "Tenant context active"}
              </span>
            </div>

            <div ref={chatScrollRef} className="flex-1 p-4 overflow-y-auto space-y-3">
              {chatMessages.map((msg, idx) => (
                <div
                  key={`${activeSessionId}-${idx}`}
                  className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
                >
                  <span className="text-[10px] text-slate-400 mb-0.5 px-1 font-mono uppercase">
                    {msg.role === "user" ? "You" : "Assistant"}
                  </span>
                  <div
                    className={`max-w-2xl px-3.5 py-2.5 rounded-lg text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "bg-slate-900 text-white"
                        : "bg-white border border-slate-200 text-slate-900 shadow-sm"
                    }`}
                  >
                    {msg.role === "assistant" ? (
                      <AssistantMessageContent
                        content={msg.content}
                        isTyping={Boolean(msg.typing)}
                      />
                    ) : (
                      msg.content
                    )}
                  </div>
                </div>
              ))}
              {isChatLoading && (
                <div className="flex flex-col items-start space-y-1">
                  <span className="text-[10px] text-slate-400 px-1 font-mono uppercase">Assistant</span>
                  <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 w-64 space-y-1.5 shadow-sm">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <span className="inline-flex gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.2s]" />
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.1s]" />
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce" />
                      </span>
                      Thinking
                    </div>
                    <Skeleton className="h-3 w-48" />
                    <Skeleton className="h-3 w-36" />
                  </div>
                </div>
              )}
              <div ref={chatBottomRef} className="h-px w-full" aria-hidden />
            </div>

            <form onSubmit={handleChatSubmit} className="p-3 border-t border-slate-200 bg-white flex items-center gap-2">
              <input
                type="text"
                placeholder="Ask about your ERP data (e.g., Employees by department? Payroll this month? Open projects?)"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                disabled={isChatLoading || isTypingAnswer}
                className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900 disabled:opacity-60"
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={isChatLoading || isTypingAnswer || !chatInput.trim()}
              >
                <Send className="w-3.5 h-3.5 mr-1" /> Send
              </Button>
            </form>
          </div>
        </div>
      )}

      {activeTool === "report" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="surface-card p-4 space-y-4">
            <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wide">
              Report Settings
            </h2>
            <form onSubmit={handleGenerateReport} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Module
                </label>
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                >
                  <option value="finance">Finance & Revenue</option>
                  <option value="payroll">Payroll & Salaries</option>
                  <option value="attendance">Attendance & Hours</option>
                  <option value="leave">Leaves & Balances</option>
                  <option value="projects">Projects & Delivery</option>
                  <option value="inventory">Inventory & Stock</option>
                  <option value="recruitment">Recruitment & Openings</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  rows={4}
                  placeholder="e.g. Focus on unpaid invoices, project budgets, and leave trends."
                  value={reportPrompt}
                  onChange={(e) => setReportPrompt(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="sm"
                className="w-full"
                disabled={isReportLoading}
              >
                {isReportLoading ? (
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                ) : (
                  <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5" />
                )}
                Generate Report
              </Button>
            </form>
          </div>

          <div className="lg:col-span-2 surface-card flex flex-col min-h-[420px] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800">
                Report Output
              </span>
              {generatedReport && (
                <button
                  onClick={() => handleCopy(generatedReport)}
                  className="inline-flex items-center text-xs text-slate-600 hover:text-slate-900"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1" /> Copy
                    </>
                  )}
                </button>
              )}
            </div>
            <div className="p-4 flex-1 overflow-y-auto">
              {isReportLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-32 w-full" />
                </div>
              ) : generatedReport ? (
                <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                  <AssistantMessageContent content={generatedReport} />
                </div>
              ) : (
                <div className="text-center py-20 text-xs text-slate-400 space-y-2">
                  <FileSpreadsheet className="w-8 h-8 mx-auto text-slate-300" />
                  <p>Select a module on the left and click &apos;Generate Report&apos;.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTool === "resume" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleScreenResume} className="space-y-4">
            <div className="surface-card p-4 space-y-2.5">
              <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wide">
                Job Description
              </label>
              <textarea
                rows={5}
                placeholder="Paste key responsibilities and required skills..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                required
              />
            </div>

            <div className="surface-card p-4 space-y-2.5">
              <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wide">
                Resume Text
              </label>
              <textarea
                rows={6}
                placeholder="Paste candidate resume or CV text..."
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                required
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isScreenLoading || !resumeText.trim() || !jobDescription.trim()}
            >
              <FileCheck className="w-3.5 h-3.5 mr-1.5" />
              {isScreenLoading ? "Screening..." : "Screen Resume"}
            </Button>
          </form>

          <div className="surface-card flex flex-col min-h-[460px] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800">
                Evaluation
              </span>
            </div>
            <div className="p-4 flex-1 overflow-y-auto">
              {isScreenLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-28 w-full" />
                </div>
              ) : screenResult ? (
                <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                  <AssistantMessageContent
                    content={typeof screenResult === "string" ? screenResult : JSON.stringify(screenResult, null, 2)}
                  />
                </div>
              ) : (
                <div className="text-center py-24 text-xs text-slate-400 space-y-2">
                  <FileCheck className="w-8 h-8 mx-auto text-slate-300" />
                  <p>Paste job requirements and resume text to see fit evaluation.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
