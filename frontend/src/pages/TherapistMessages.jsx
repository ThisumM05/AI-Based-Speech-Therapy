import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  FaEnvelope,
  FaSearch,
  FaPaperPlane,
  FaUser,
  FaDumbbell,
  FaTimes,
  FaCircle,
  FaBrain,
  FaRegSmile,
  FaChartLine,
  FaStar,
  FaCalendarAlt,
  FaCheckCircle,
  FaExclamationTriangle,
  FaClock,
} from "react-icons/fa";
import { format, isToday, isYesterday } from "date-fns";
import TherapistSidebar from "../components/layout/TherapistSidebar";
import { therapistAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "../styles/dashboard.css";

/* ── Quick-reply templates ── */
const QUICK_REPLIES = [
  "Great session today! Keep up the good work 💪",
  "Please complete your assigned exercise before our next session.",
  "I have reviewed your latest recording — well done!",
  "Remember to practise for 10 minutes every morning.",
  "How are you feeling about your progress so far?",
  "Your articulation is improving noticeably. Keep it up!",
];

/* ── AI feedback generator (mirrors TherapistDashboard logic) ── */
function buildAIFeedback(score) {
  if (score === null || score === undefined) return "No score available.";
  const s = parseFloat(score);
  if (s >= 98)
    return "Nearly flawless performance — exceptional control across all speech parameters.";
  if (s >= 92)
    return "Outstanding result. Speech clarity, rhythm, and articulation are all excellent.";
  if (s >= 85)
    return "Very strong performance — near-perfect execution with minor refinements possible.";
  if (s >= 78)
    return "Good session. Articulation is clear and fluency is on target.";
  if (s >= 72)
    return "Above average. Consistency is building — keep up the daily practice.";
  if (s >= 65)
    return "Satisfactory progress. Focus on slowing down and emphasising target sounds.";
  if (s >= 55)
    return "Moderate performance. Review the assigned exercises and try again tomorrow.";
  if (s >= 45)
    return "Below target. Some sounds need targeted drill work — don't be discouraged.";
  if (s >= 30)
    return "Significant difficulty detected. Consider revisiting foundational breathing exercises.";
  return "Critical attention needed. Please contact your therapist to discuss a revised plan.";
}

function scoreColor(s) {
  if (s === null) return "#9CA3AF";
  if (s >= 85) return "#10B981";
  if (s >= 65) return "#F59E0B";
  return "#EF4444";
}
function scoreLabel(s) {
  if (s >= 85) return "Excellent";
  if (s >= 65) return "Good";
  return "Needs Attention";
}

/* ── Time helpers ── */
function fmtTime(d) {
  if (!d) return "";
  const dt = new Date(d);
  if (isToday(dt)) return format(dt, "h:mm a");
  if (isYesterday(dt)) return "Yesterday";
  return format(dt, "MMM d");
}
function fmtFull(d) {
  return d ? format(new Date(d), "MMM d, yyyy · h:mm a") : "";
}

export default function TherapistMessages() {
  const { user } = useAuth();

  /* Conversation list state */
  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [thread, setThread] = useState([]);
  const [loadingConvos, setLoadingConvos] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [convoSearch, setConvoSearch] = useState("");

  /* Compose state */
  const [messageText, setMessageText] = useState("");
  const [sending, setSending] = useState(false);

  /* Popover panels */
  const [panel, setPanel] = useState(null); // null | 'quickreply' | 'exercise' | 'aifeedback'

  /* Exercises */
  const [exercises, setExercises] = useState([]);
  const [exerciseSearch, setExerciseSearch] = useState("");

  /* AI Feedback sessions */
  const [aiSessions, setAiSessions] = useState([]);
  const [loadingAI, setLoadingAI] = useState(false);

  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const justSentRef = useRef(false);
  const inputRef = useRef(null);
  const pollRef = useRef(null);
  const scrollPositionRef = useRef(0); // Track scroll position to preserve it

  const selectedConvo = conversations.find((c) => c.patient_id === selectedId);

  /* ─── Load conversations ─── */
  const loadConversations = useCallback(async () => {
    try {
      const res = await therapistAPI.getConversations();
      setConversations(res.data || []);
    } catch (e) {
      console.error("conversations:", e.message);
    }
  }, []);

  /* ─── Load thread ─── */
  const loadThread = useCallback(async (patientId) => {
    if (!patientId) return;
    // Save current scroll position only if reloading same conversation (polling)
    const container = chatContainerRef.current;
    if (container && thread.length > 0) {
      scrollPositionRef.current = container.scrollTop;
    }
    setLoadingThread(true);
    try {
      const res = await therapistAPI.getThread(patientId);
      setThread(res.data || []);
      setConversations((prev) =>
        prev.map((c) =>
          c.patient_id === patientId ? { ...c, unread_count: 0 } : c,
        ),
      );
    } catch (e) {
      console.error("thread:", e.message);
    } finally {
      setLoadingThread(false);
    }
  }, []);

  /* ─── Load AI sessions for patient ─── */
  const loadAISessions = useCallback(async (patientId) => {
    setLoadingAI(true);
    try {
      const res = await therapistAPI.getPatientAISessions(patientId);
      setAiSessions(res.data || []);
    } catch (e) {
      console.error("ai-sessions:", e.message);
      setAiSessions([]);
    } finally {
      setLoadingAI(false);
    }
  }, []);

  /* ─── Init ─── */
  useEffect(() => {
    const init = async () => {
      setLoadingConvos(true);
      await loadConversations();
      setLoadingConvos(false);
    };
    init();
    therapistAPI
      .getExercises("")
      .then((r) => setExercises(r.data || []))
      .catch(() => {});
  }, []);

  /* ─── Auto-select first on load ─── */
  useEffect(() => {
    if (!selectedId && conversations.length > 0) {
      setSelectedId(conversations[0].patient_id);
    }
  }, [conversations]);

  /* ─── Load thread when selection changes ─── */
  useEffect(() => {
    if (selectedId) {
      scrollPositionRef.current = 0; // Reset scroll position for new conversation
      loadThread(selectedId);
      setPanel(null);
      setMessageText("");
    }
  }, [selectedId]);

  /* ─── Restore scroll position after thread updates ─── */
  useEffect(() => {
    const container = chatContainerRef.current;
    if (container && scrollPositionRef.current > 0 && thread.length > 0) {
      // Restore previous scroll position after re-render (from polling)
      requestAnimationFrame(() => {
        container.scrollTop = scrollPositionRef.current;
      });
    }
  }, [thread]);

  /* ─── Auto-scroll disabled — user can manually scroll ─── */
  // Removed auto-scroll to prevent unwanted navigation to bottom
  // Restore scroll position after thread updates (from polling)
  useEffect(() => {
    const container = chatContainerRef.current;
    if (container && scrollPositionRef.current > 0 && thread.length > 0) {
      // Restore previous scroll position after re-render
      requestAnimationFrame(() => {
        container.scrollTop = scrollPositionRef.current;
      });
    }
  }, [thread]);

  /* ─── Poll every 8 s ─── */
  useEffect(() => {
    pollRef.current = setInterval(() => {
      loadConversations();
      if (selectedId) loadThread(selectedId);
    }, 8000);
    return () => clearInterval(pollRef.current);
  }, [selectedId, loadConversations, loadThread]);

  /* ─── Send a message ─── */
  const handleSend = async (overridePayload) => {
    const isOverride = overridePayload && typeof overridePayload === "object";
    const payload = isOverride
      ? overridePayload
      : { body: messageText, message_type: "text" };
    if (!payload.body?.trim() || !selectedId) return;

    setSending(true);
    try {
      const res = await therapistAPI.sendMessage(selectedId, payload);
      setThread((prev) => [...prev, res.data]);
      setConversations((prev) =>
        prev.map((c) =>
          c.patient_id === selectedId
            ? {
                ...c,
                last_message: payload.body,
                last_message_at: new Date().toISOString(),
              }
            : c,
        ),
      );
      if (!isOverride) setMessageText("");
      setPanel(null);
      inputRef.current?.focus();
    } catch (e) {
      alert("Failed to send: " + (e.response?.data?.message || e.message));
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const togglePanel = (name) => {
    if (name === "aifeedback" && panel !== "aifeedback") {
      setAiSessions([]);
      loadAISessions(selectedId);
    }
    setPanel((p) => (p === name ? null : name));
  };

  const filteredConvos = conversations.filter(
    (c) =>
      !convoSearch ||
      c.patient_name?.toLowerCase().includes(convoSearch.toLowerCase()),
  );
  const filteredExercises = exercises.filter(
    (e) =>
      !exerciseSearch ||
      e.name.toLowerCase().includes(exerciseSearch.toLowerCase()),
  );
  const totalUnread = conversations.reduce(
    (s, c) => s + (c.unread_count || 0),
    0,
  );

  return (
    <div className="dashboard-container">
      <TherapistSidebar />

      <div
        className="dashboard-main"
        style={{ padding: 0, display: "flex", flexDirection: "column" }}
      >
        {/* Header */}
        <div style={{ padding: "1.5rem 2rem 0.75rem", flexShrink: 0 }}>
          <div className="dashboard-header" style={{ marginBottom: "0.5rem" }}>
            <div className="header-left">
              <h1
                style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}
              >
                <FaEnvelope color="#0066FF" size={22} />
                Messages
                {totalUnread > 0 && (
                  <span
                    style={{
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      background: "#EF4444",
                      color: "#fff",
                      borderRadius: "999px",
                      padding: "0.15rem 0.6rem",
                    }}
                  >
                    {totalUnread}
                  </span>
                )}
              </h1>
              <p className="header-welcome">
                Send AI feedback, assign exercises, and communicate with your
                patients
              </p>
            </div>
          </div>
        </div>

        {/* Chat container */}
        <div
          style={{
            flex: 1,
            display: "flex",
            margin: "0 2rem 2rem",
            background: "#fff",
            borderRadius: "14px",
            border: "1px solid #E5E7EB",
            overflow: "hidden",
            minHeight: 0,
            boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
          }}
        >
          {/* ── Left Panel: Patient List ── */}
          <div
            style={{
              width: 290,
              flexShrink: 0,
              borderRight: "1px solid #E5E7EB",
              display: "flex",
              flexDirection: "column",
              background: "#FAFAFA",
            }}
          >
            <div
              style={{ padding: "0.875rem", borderBottom: "1px solid #E5E7EB" }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  background: "#fff",
                  border: "1px solid #E5E7EB",
                  borderRadius: "8px",
                  padding: "0.5rem 0.75rem",
                }}
              >
                <FaSearch size={12} color="#9CA3AF" />
                <input
                  type="text"
                  placeholder="Search patients…"
                  value={convoSearch}
                  onChange={(e) => setConvoSearch(e.target.value)}
                  style={{
                    border: "none",
                    outline: "none",
                    flex: 1,
                    fontSize: "0.85rem",
                    background: "transparent",
                    color: "#374151",
                  }}
                />
              </div>
            </div>

            <div style={{ flex: 1, overflowY: "auto" }}>
              {loadingConvos ? (
                <div
                  style={{
                    padding: "2rem",
                    textAlign: "center",
                    color: "#9CA3AF",
                    fontSize: "0.85rem",
                  }}
                >
                  Loading patients…
                </div>
              ) : filteredConvos.length === 0 ? (
                <div style={{ padding: "2rem", textAlign: "center" }}>
                  <FaUser size={28} color="#D1D5DB" />
                  <p
                    style={{
                      color: "#9CA3AF",
                      fontSize: "0.82rem",
                      marginTop: "0.5rem",
                    }}
                  >
                    No patients assigned
                  </p>
                </div>
              ) : (
                filteredConvos.map((c) => {
                  const active = selectedId === c.patient_id;
                  return (
                    <div
                      key={c.patient_id}
                      onClick={() => setSelectedId(c.patient_id)}
                      style={{
                        padding: "0.875rem 1rem",
                        cursor: "pointer",
                        background: active ? "#EFF6FF" : "transparent",
                        borderLeft: `3px solid ${active ? "#0066FF" : "transparent"}`,
                        transition: "background 0.15s",
                        display: "flex",
                        gap: "0.75rem",
                        alignItems: "flex-start",
                        borderBottom: "1px solid #F3F4F6",
                      }}
                    >
                      <div
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: "50%",
                          background: active ? "#0066FF" : "#E5E7EB",
                          color: active ? "#fff" : "#6B7280",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 700,
                          fontSize: "1rem",
                          flexShrink: 0,
                        }}
                      >
                        {c.patient_name?.charAt(0) || "P"}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <span
                            style={{
                              fontWeight: c.unread_count > 0 ? 700 : 600,
                              fontSize: "0.875rem",
                              color: "#111827",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              maxWidth: "130px",
                            }}
                          >
                            {c.patient_name}
                          </span>
                          <span
                            style={{
                              fontSize: "0.71rem",
                              color: "#9CA3AF",
                              flexShrink: 0,
                            }}
                          >
                            {fmtTime(c.last_message_at)}
                          </span>
                        </div>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginTop: "0.15rem",
                          }}
                        >
                          <span
                            style={{
                              fontSize: "0.78rem",
                              color: "#6B7280",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              maxWidth: "150px",
                            }}
                          >
                            {c.last_message || "No messages yet"}
                          </span>
                          {c.unread_count > 0 && (
                            <span
                              style={{
                                background: "#0066FF",
                                color: "#fff",
                                borderRadius: "999px",
                                fontSize: "0.7rem",
                                fontWeight: 700,
                                padding: "0.1rem 0.45rem",
                                flexShrink: 0,
                              }}
                            >
                              {c.unread_count}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* ── Right Panel: Thread ── */}
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              minWidth: 0,
              height: "100%",
              overflow: "hidden",
            }}
          >
            {!selectedId ? (
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#9CA3AF",
                }}
              >
                <FaEnvelope size={40} color="#D1D5DB" />
                <p style={{ marginTop: "0.75rem", fontWeight: 500 }}>
                  Select a patient to start messaging
                </p>
              </div>
            ) : (
              <>
                {/* Thread header */}
                <div
                  style={{
                    padding: "0.875rem 1.25rem",
                    borderBottom: "1px solid #E5E7EB",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.875rem",
                    background: "#fff",
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: "50%",
                      background: "#0066FF",
                      color: "#fff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 700,
                      fontSize: "0.95rem",
                    }}
                  >
                    {selectedConvo?.patient_name?.charAt(0) || "P"}
                  </div>
                  <div style={{ flex: 1 }}>
                    <p
                      style={{
                        margin: 0,
                        fontWeight: 700,
                        fontSize: "0.9375rem",
                        color: "#111827",
                      }}
                    >
                      {selectedConvo?.patient_name}
                    </p>
                    <p
                      style={{
                        margin: 0,
                        fontSize: "0.75rem",
                        color: "#10B981",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.3rem",
                      }}
                    >
                      <FaCircle size={7} /> Assigned patient
                    </p>
                  </div>
                  {/* Quick-action header buttons */}
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <HeaderBtn
                      active={panel === "aifeedback"}
                      color="#7C3AED"
                      onClick={() => togglePanel("aifeedback")}
                      title="Send AI Feedback"
                    >
                      <FaBrain size={13} />
                      <span>AI Feedback</span>
                    </HeaderBtn>
                    <HeaderBtn
                      active={panel === "exercise"}
                      color="#4F46E5"
                      onClick={() => togglePanel("exercise")}
                      title="Assign Exercise"
                    >
                      <FaDumbbell size={13} />
                      <span>Exercise</span>
                    </HeaderBtn>
                  </div>
                </div>

                {/* ── AI Feedback Panel ── */}
                {panel === "aifeedback" && (
                  <div
                    style={{
                      borderBottom: "1px solid #E5E7EB",
                      padding: "1rem 1.25rem",
                      background: "#FAF5FF",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "0.75rem",
                      }}
                    >
                      <p
                        style={{
                          margin: 0,
                          fontWeight: 700,
                          fontSize: "0.875rem",
                          color: "#7C3AED",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.4rem",
                        }}
                      >
                        <FaBrain size={13} /> Send AI Session Feedback to{" "}
                        {selectedConvo?.patient_name}
                      </p>
                      <button
                        onClick={() => setPanel(null)}
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: "#9CA3AF",
                        }}
                      >
                        <FaTimes size={13} />
                      </button>
                    </div>
                    <p
                      style={{
                        margin: "0 0 0.75rem",
                        fontSize: "0.8rem",
                        color: "#6B7280",
                      }}
                    >
                      Select a scored session — the AI feedback + score will be
                      sent as a message.
                    </p>

                    {loadingAI ? (
                      <div
                        style={{
                          textAlign: "center",
                          padding: "1.5rem",
                          color: "#9CA3AF",
                        }}
                      >
                        Loading sessions…
                      </div>
                    ) : aiSessions.length === 0 ? (
                      <div
                        style={{
                          textAlign: "center",
                          padding: "1.5rem",
                          background: "#F3E8FF",
                          borderRadius: "8px",
                          border: "1px dashed #C4B5FD",
                        }}
                      >
                        <FaChartLine color="#A78BFA" size={22} />
                        <p
                          style={{
                            color: "#7C3AED",
                            fontSize: "0.85rem",
                            margin: "0.5rem 0 0",
                          }}
                        >
                          No scored sessions found for this patient yet.
                        </p>
                      </div>
                    ) : (
                      (() => {
                        // Only show sessions newer than last sent AI feedback
                        const lastAIMsg = [...thread]
                          .reverse()
                          .find(
                            (m) =>
                              m.message_type === "ai_feedback" ||
                              m.body?.startsWith("📊 AI Session Report"),
                          );
                        const lastSentAt = lastAIMsg
                          ? new Date(lastAIMsg.created_at)
                          : null;
                        const newSessions = lastSentAt
                          ? aiSessions.filter(
                              (s) => new Date(s.created_at) > lastSentAt,
                            )
                          : aiSessions;
                        if (newSessions.length === 0) {
                          return (
                            <div
                              style={{
                                textAlign: "center",
                                padding: "1.25rem",
                                background: "#F3E8FF",
                                borderRadius: "8px",
                                border: "1px dashed #C4B5FD",
                                fontSize: "0.85rem",
                                color: "#7C3AED",
                              }}
                            >
                              ✅ All AI sessions have already been sent to this
                              patient.
                            </div>
                          );
                        }
                        return (
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "0.5rem",
                              maxHeight: 220,
                              overflowY: "auto",
                            }}
                          >
                            {newSessions.map((s) => {
                              const sc = parseFloat(s.ai_score);
                              const col = scoreColor(sc);
                              const lbl = scoreLabel(sc);
                              const feedback = buildAIFeedback(sc);
                              return (
                                <div
                                  key={s.id}
                                  style={{
                                    background: "#fff",
                                    border: `1px solid ${col}40`,
                                    borderLeft: `3px solid ${col}`,
                                    borderRadius: "8px",
                                    padding: "0.75rem 0.875rem",
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    gap: "0.75rem",
                                  }}
                                >
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "0.5rem",
                                        marginBottom: "0.2rem",
                                      }}
                                    >
                                      <FaCalendarAlt
                                        size={10}
                                        color="#6B7280"
                                      />
                                      <span
                                        style={{
                                          fontSize: "0.8rem",
                                          fontWeight: 600,
                                          color: "#374151",
                                        }}
                                      >
                                        {s.created_at
                                          ? format(
                                              new Date(s.created_at),
                                              "MMM d, yyyy · h:mm a",
                                            )
                                          : "Unknown"}
                                      </span>
                                      <span
                                        style={{
                                          fontSize: "0.73rem",
                                          fontWeight: 700,
                                          color: col,
                                          background: col + "18",
                                          padding: "0.1rem 0.5rem",
                                          borderRadius: "999px",
                                          border: `1px solid ${col}40`,
                                        }}
                                      >
                                        <FaStar
                                          size={8}
                                          style={{ marginRight: 3 }}
                                        />
                                        {lbl} · {sc.toFixed(1)}%
                                      </span>
                                    </div>
                                    {/* Score bar */}
                                    <div
                                      style={{
                                        height: 4,
                                        background: "#E5E7EB",
                                        borderRadius: 2,
                                        marginBottom: "0.35rem",
                                      }}
                                    >
                                      <div
                                        style={{
                                          width: `${sc}%`,
                                          height: "100%",
                                          background: col,
                                          borderRadius: 2,
                                        }}
                                      />
                                    </div>
                                    <p
                                      style={{
                                        margin: 0,
                                        fontSize: "0.78rem",
                                        color: "#6B7280",
                                        fontStyle: "italic",
                                      }}
                                    >
                                      🤖 {feedback}
                                    </p>
                                  </div>
                                  <button
                                    onClick={() =>
                                      handleSend({
                                        body: `📊 AI Session Report — ${format(new Date(s.created_at), "MMM d, yyyy")}\n\nScore: ${sc.toFixed(1)}% (${lbl})\n\n🤖 Feedback: ${feedback}${s.therapist_notes ? `\n\n📝 Therapist Note: ${s.therapist_notes}` : ""}`,
                                        message_type: "ai_feedback",
                                        ai_session_id: s.id,
                                        ai_score: sc,
                                        ai_feedback_text: feedback,
                                      })
                                    }
                                    disabled={sending}
                                    style={{
                                      flexShrink: 0,
                                      background: col,
                                      color: "#fff",
                                      border: "none",
                                      borderRadius: "7px",
                                      padding: "0.45rem 0.85rem",
                                      fontWeight: 600,
                                      fontSize: "0.78rem",
                                      cursor: "pointer",
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "0.35rem",
                                      opacity: sending ? 0.6 : 1,
                                    }}
                                  >
                                    <FaPaperPlane size={10} /> Send
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()
                    )}
                  </div>
                )}

                {/* ── Exercise Assign Panel ── */}
                {panel === "exercise" && (
                  <div
                    style={{
                      borderBottom: "1px solid #E5E7EB",
                      padding: "1rem 1.25rem",
                      background: "#EEF2FF",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "0.5rem",
                      }}
                    >
                      <p
                        style={{
                          margin: 0,
                          fontWeight: 700,
                          fontSize: "0.875rem",
                          color: "#4F46E5",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.4rem",
                        }}
                      >
                        <FaDumbbell size={13} /> Assign Exercise to{" "}
                        {selectedConvo?.patient_name}
                      </p>
                      <button
                        onClick={() => setPanel(null)}
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: "#9CA3AF",
                        }}
                      >
                        <FaTimes size={13} />
                      </button>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                        background: "#fff",
                        border: "1px solid #C7D2FE",
                        borderRadius: "7px",
                        padding: "0.4rem 0.75rem",
                        marginBottom: "0.625rem",
                      }}
                    >
                      <FaSearch size={11} color="#9CA3AF" />
                      <input
                        value={exerciseSearch}
                        onChange={(e) => setExerciseSearch(e.target.value)}
                        placeholder="Search exercises…"
                        style={{
                          border: "none",
                          outline: "none",
                          flex: 1,
                          fontSize: "0.82rem",
                          background: "transparent",
                        }}
                      />
                    </div>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "0.4rem",
                        maxHeight: 140,
                        overflowY: "auto",
                      }}
                    >
                      {filteredExercises.map((ex) => (
                        <button
                          key={ex.id}
                          onClick={() =>
                            handleSend({
                              body: `📋 Exercise Assigned: "${ex.name}"\n\nCategory: ${ex.category} · Difficulty: ${ex.difficulty} · Duration: ${ex.duration_minutes} min\n\n${ex.description}\n\n📝 Instructions:\n${ex.instructions}\n\n🎯 Goal: ${ex.goals}\n\nTarget Score: ${ex.target_score_min}%`,
                              message_type: "exercise",
                              exercise_id: ex.id,
                              exercise_name: ex.name,
                            })
                          }
                          style={{
                            fontSize: "0.78rem",
                            padding: "0.3rem 0.75rem",
                            borderRadius: "999px",
                            border: "1px solid #C7D2FE",
                            background: "#fff",
                            color: "#374151",
                            cursor: "pointer",
                            fontWeight: 500,
                            display: "flex",
                            alignItems: "center",
                            gap: "0.3rem",
                          }}
                        >
                          <FaDumbbell size={9} color="#4F46E5" /> {ex.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* ── Quick Replies Panel ── */}
                {panel === "quickreply" && (
                  <div
                    style={{
                      borderBottom: "1px solid #E5E7EB",
                      padding: "0.75rem 1.25rem",
                      background: "#F8FAFC",
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: "0.5rem",
                    }}
                  >
                    {QUICK_REPLIES.map((r, i) => (
                      <button
                        key={i}
                        onClick={() =>
                          handleSend({ body: r, message_type: "text" })
                        }
                        style={{
                          fontSize: "0.78rem",
                          padding: "0.3rem 0.75rem",
                          borderRadius: "999px",
                          border: "1px solid #D1D5DB",
                          background: "#fff",
                          color: "#374151",
                          cursor: "pointer",
                          fontWeight: 500,
                        }}
                      >
                        {r}
                      </button>
                    ))}
                    <button
                      onClick={() => setPanel(null)}
                      style={{
                        marginLeft: "auto",
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: "#9CA3AF",
                      }}
                    >
                      <FaTimes size={13} />
                    </button>
                  </div>
                )}

                {/* ── Message Thread ── */}
                <div
                  ref={chatContainerRef}
                  style={{
                    flex: 1,
                    overflowY: "auto",
                    overflowX: "hidden",
                    padding: "1.25rem",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.75rem",
                    background: "#F8FAFC",
                    maxHeight: "calc(100vh - 280px)",
                    minHeight: 0,
                  }}
                >
                  {loadingThread ? (
                    <div
                      style={{
                        textAlign: "center",
                        color: "#9CA3AF",
                        padding: "2rem",
                      }}
                    >
                      Loading messages…
                    </div>
                  ) : thread.length === 0 ? (
                    <div
                      style={{
                        textAlign: "center",
                        color: "#9CA3AF",
                        padding: "3rem 1rem",
                      }}
                    >
                      <FaEnvelope size={32} color="#D1D5DB" />
                      <p style={{ marginTop: "0.75rem" }}>
                        No messages yet — start the conversation!
                      </p>
                    </div>
                  ) : (
                    thread.map((msg, i) => {
                      const isMe = msg.from_role === "therapist";
                      const showDate =
                        i === 0 ||
                        new Date(thread[i - 1].created_at).toDateString() !==
                          new Date(msg.created_at).toDateString();
                      return (
                        <React.Fragment key={msg.id}>
                          {showDate && (
                            <div style={{ textAlign: "center" }}>
                              <span
                                style={{
                                  fontSize: "0.73rem",
                                  color: "#9CA3AF",
                                  background: "#E5E7EB",
                                  padding: "0.2rem 0.75rem",
                                  borderRadius: "999px",
                                }}
                              >
                                {isToday(new Date(msg.created_at))
                                  ? "Today"
                                  : isYesterday(new Date(msg.created_at))
                                    ? "Yesterday"
                                    : format(
                                        new Date(msg.created_at),
                                        "MMMM d, yyyy",
                                      )}
                              </span>
                            </div>
                          )}
                          <div
                            style={{
                              display: "flex",
                              justifyContent: isMe ? "flex-end" : "flex-start",
                            }}
                          >
                            {!isMe && (
                              <div
                                style={{
                                  width: 30,
                                  height: 30,
                                  borderRadius: "50%",
                                  background: "#E5E7EB",
                                  color: "#6B7280",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontSize: "0.8rem",
                                  fontWeight: 700,
                                  flexShrink: 0,
                                  marginRight: "0.5rem",
                                  alignSelf: "flex-end",
                                }}
                              >
                                {selectedConvo?.patient_name?.charAt(0) || "P"}
                              </div>
                            )}
                            <div style={{ maxWidth: "68%" }}>
                              {/* Type badge for special messages */}
                              {msg.message_type === "ai_feedback" && (
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "0.4rem",
                                    fontSize: "0.73rem",
                                    fontWeight: 600,
                                    color: "#7C3AED",
                                    background: "#F3E8FF",
                                    border: "1px solid #DDD6FE",
                                    borderRadius: "6px 6px 0 0",
                                    padding: "0.3rem 0.75rem",
                                  }}
                                >
                                  <FaBrain size={10} /> AI Session Feedback
                                  {msg.ai_score !== null && (
                                    <span
                                      style={{
                                        marginLeft: "auto",
                                        color: scoreColor(
                                          parseFloat(msg.ai_score),
                                        ),
                                        fontWeight: 700,
                                      }}
                                    >
                                      {parseFloat(msg.ai_score).toFixed(1)}%
                                    </span>
                                  )}
                                </div>
                              )}
                              {msg.message_type === "exercise" && (
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "0.4rem",
                                    fontSize: "0.73rem",
                                    fontWeight: 600,
                                    color: "#4F46E5",
                                    background: "#EEF2FF",
                                    border: "1px solid #C7D2FE",
                                    borderRadius: "6px 6px 0 0",
                                    padding: "0.3rem 0.75rem",
                                  }}
                                >
                                  <FaDumbbell size={10} /> Exercise Assigned:{" "}
                                  {msg.exercise_name}
                                </div>
                              )}
                              {/* Bubble */}
                              <div
                                style={{
                                  padding: "0.65rem 0.875rem",
                                  background:
                                    msg.message_type === "ai_feedback"
                                      ? "#F3E8FF"
                                      : msg.message_type === "exercise"
                                        ? "#EEF2FF"
                                        : isMe
                                          ? "#0066FF"
                                          : "#fff",
                                  color:
                                    msg.message_type === "ai_feedback" ||
                                    msg.message_type === "exercise"
                                      ? "#1F2937"
                                      : isMe
                                        ? "#fff"
                                        : "#1F2937",
                                  borderRadius:
                                    msg.message_type !== "text"
                                      ? "0 0 12px 12px"
                                      : isMe
                                        ? "12px 12px 4px 12px"
                                        : "12px 12px 12px 4px",
                                  fontSize: "0.875rem",
                                  lineHeight: 1.6,
                                  boxShadow: "0 1px 3px rgba(0,0,0,0.07)",
                                  border:
                                    isMe && msg.message_type === "text"
                                      ? "none"
                                      : "1px solid #E5E7EB",
                                  whiteSpace: "pre-wrap",
                                  wordBreak: "break-word",
                                }}
                              >
                                {msg.body}
                              </div>
                              <p
                                style={{
                                  margin: "0.2rem 0 0",
                                  fontSize: "0.7rem",
                                  color: "#9CA3AF",
                                  textAlign: isMe ? "right" : "left",
                                }}
                                title={fmtFull(msg.created_at)}
                              >
                                {fmtTime(msg.created_at)}
                                {isMe && msg.is_read && (
                                  <span
                                    style={{
                                      marginLeft: "0.3rem",
                                      color: "#10B981",
                                    }}
                                  >
                                    ✓✓
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>
                        </React.Fragment>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* ── Compose ── */}
                <div
                  style={{
                    padding: "0.875rem 1.25rem",
                    borderTop: "1px solid #E5E7EB",
                    background: "#fff",
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      gap: "0.45rem",
                      alignItems: "flex-end",
                    }}
                  >
                    {/* Quick reply */}
                    <ComposeBtn
                      active={panel === "quickreply"}
                      onClick={() => togglePanel("quickreply")}
                      title="Quick replies"
                    >
                      <FaRegSmile size={15} />
                    </ComposeBtn>
                    <textarea
                      ref={inputRef}
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder={`Message ${selectedConvo?.patient_name || "patient"}…`}
                      rows={1}
                      style={{
                        flex: 1,
                        border: "1px solid #D1D5DB",
                        borderRadius: "8px",
                        padding: "0.6rem 0.875rem",
                        fontSize: "0.875rem",
                        outline: "none",
                        resize: "none",
                        fontFamily: "inherit",
                        background: "#FAFAFA",
                        lineHeight: 1.5,
                        maxHeight: 100,
                        overflowY: "auto",
                      }}
                      onInput={(e) => {
                        e.target.style.height = "auto";
                        e.target.style.height =
                          Math.min(e.target.scrollHeight, 100) + "px";
                      }}
                    />
                    <button
                      onClick={() => handleSend()}
                      disabled={sending || !messageText.trim()}
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: "10px",
                        border: "none",
                        background: messageText.trim() ? "#0066FF" : "#E5E7EB",
                        color: messageText.trim() ? "#fff" : "#9CA3AF",
                        cursor: messageText.trim() ? "pointer" : "default",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        transition: "background 0.2s",
                      }}
                    >
                      <FaPaperPlane size={14} />
                    </button>
                  </div>
                  <p
                    style={{
                      margin: "0.3rem 0 0",
                      fontSize: "0.7rem",
                      color: "#9CA3AF",
                    }}
                  >
                    Enter to send · Shift+Enter for newline · Use the buttons
                    above to send AI feedback or assign exercises
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Small component helpers ── */
function HeaderBtn({ active, color, onClick, title, children }) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.35rem",
        padding: "0.4rem 0.75rem",
        borderRadius: "7px",
        border: `1px solid ${active ? color : "#E5E7EB"}`,
        background: active ? color + "15" : "#F9FAFB",
        color: active ? color : "#6B7280",
        cursor: "pointer",
        fontSize: "0.78rem",
        fontWeight: 600,
        transition: "all 0.15s",
      }}
    >
      {children}
    </button>
  );
}

function ComposeBtn({ active, onClick, title, children }) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        width: 38,
        height: 38,
        borderRadius: "8px",
        border: "1px solid #E5E7EB",
        background: active ? "#EEF2FF" : "#F9FAFB",
        color: active ? "#4F46E5" : "#6B7280",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      {children}
    </button>
  );
}
