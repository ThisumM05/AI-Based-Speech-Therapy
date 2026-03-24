import React, { useState, useEffect } from "react";
import { patientAPI } from "../services/api";
import {
  FaNotesMedical,
  FaStar,
  FaChevronDown,
  FaChevronUp,
  FaSearch,
  FaFilter,
  FaCalendarAlt,
  FaUserMd,
  FaCommentAlt,
  FaRobot,
  FaClipboardList,
} from "react-icons/fa";
import { format } from "date-fns";
import PatientSidebar from "../components/layout/PatientSidebar";
import "../styles/dashboard.css";

// Score badge colour helper
const scoreColor = (score) =>
  score === null
    ? "#6B7280"
    : score >= 85
      ? "#10B981"
      : score >= 65
        ? "#F59E0B"
        : "#EF4444";

const scoreLabel = (score) =>
  score === null
    ? "—"
    : score >= 85
      ? "Excellent"
      : score >= 65
        ? "Good"
        : "Needs Work";

const msgTypeIcon = (type) =>
  type === "ai_feedback" ? (
    <FaRobot size={13} />
  ) : type === "exercise" ? (
    <FaClipboardList size={13} />
  ) : (
    <FaCommentAlt size={13} />
  );

const msgTypeLabel = (type) =>
  type === "ai_feedback"
    ? "AI Feedback"
    : type === "exercise"
      ? "Exercise"
      : "Message";

const msgTypeBg = (type) =>
  type === "ai_feedback"
    ? { bg: "#EEF2FF", text: "#4F46E5", border: "#4F46E580" }
    : type === "exercise"
      ? { bg: "#ECFDF5", text: "#059669", border: "#05966980" }
      : { bg: "#F0F9FF", text: "#0369A1", border: "#0369A180" };

// ─── Feedback message card ───────────────────────────────────────
const FeedbackCard = ({ msg }) => {
  const [open, setOpen] = useState(false);
  const colors = msgTypeBg(msg.message_type);
  const sc = msg.ai_score ?? null;
  const color = scoreColor(sc);
  const initials = (msg.from_name || "T")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      style={{
        border: `1px solid ${colors.border}`,
        borderRadius: "12px",
        overflow: "hidden",
        background: "#FFF",
        boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
      }}
    >
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          gap: "0.85rem",
          padding: "0.95rem 1.2rem",
          background: open ? colors.bg : "#FFF",
          border: "none",
          cursor: "pointer",
          textAlign: "left",
          borderBottom: open ? `1px solid ${colors.border}` : "none",
        }}
      >
        {/* Avatar */}
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: "50%",
            background: colors.bg,
            border: `2px solid ${colors.text}40`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 700,
            fontSize: "0.78rem",
            color: colors.text,
            flexShrink: 0,
          }}
        >
          {initials}
        </div>

        {/* Name + type + date */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontWeight: 700,
              fontSize: "0.88rem",
              color: "#111827",
              display: "flex",
              alignItems: "center",
              gap: "0.45rem",
              flexWrap: "wrap",
            }}
          >
            <FaUserMd size={11} color={colors.text} />
            {msg.from_name || "Therapist"}
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.25rem",
                fontSize: "0.68rem",
                fontWeight: 600,
                background: colors.bg,
                color: colors.text,
                border: `1px solid ${colors.text}30`,
                borderRadius: "6px",
                padding: "0.1rem 0.45rem",
              }}
            >
              {msgTypeIcon(msg.message_type)}
              {msgTypeLabel(msg.message_type)}
            </span>
            {msg.exercise_name && (
              <span
                style={{
                  fontSize: "0.72rem",
                  color: "#059669",
                  fontWeight: 500,
                }}
              >
                · {msg.exercise_name}
              </span>
            )}
          </div>
          <div
            style={{
              fontSize: "0.74rem",
              color: "#9CA3AF",
              marginTop: "0.18rem",
              display: "flex",
              alignItems: "center",
              gap: "0.35rem",
            }}
          >
            <FaCalendarAlt size={9} />
            {msg.created_at
              ? format(new Date(msg.created_at), "EEEE, MMM d yyyy · h:mm a")
              : ""}
          </div>
        </div>

        {/* Score badge */}
        {sc !== null ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.3rem",
              background: `${color}18`,
              color,
              borderRadius: "20px",
              padding: "0.3rem 0.75rem",
              fontWeight: 700,
              fontSize: "0.78rem",
              flexShrink: 0,
            }}
          >
            <FaStar size={10} />
            {sc}% &nbsp;·&nbsp; {scoreLabel(sc)}
          </div>
        ) : (
          <div style={{ fontSize: "0.72rem", color: "#CBD5E1", flexShrink: 0 }}>
            No score
          </div>
        )}

        <div style={{ color: "#9CA3AF", flexShrink: 0 }}>
          {open ? <FaChevronUp size={13} /> : <FaChevronDown size={13} />}
        </div>
      </button>

      {open && (
        <div
          style={{
            padding: "1rem 1.25rem 1.25rem",
            background: `${colors.bg}60`,
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: "0.88rem",
              color: "#374151",
              lineHeight: 1.75,
              whiteSpace: "pre-wrap",
            }}
          >
            {msg.body}
          </p>
        </div>
      )}
    </div>
  );
};

// ─── Individual collapsible note card
const NoteCard = ({ session, index }) => {
  const [open, setOpen] = useState(index === 0); // first card open by default
  const date = session.created_at ? new Date(session.created_at) : null;
  const sc = session.ai_score ?? null;
  const color = scoreColor(sc);

  return (
    <div
      style={{
        border: "1px solid #E2E8F0",
        borderRadius: "12px",
        overflow: "hidden",
        background: "#FFFFFF",
        boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
      }}
    >
      {/* Header row */}
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          gap: "1rem",
          padding: "1rem 1.25rem",
          background: open ? "#F8FAFF" : "#FFFFFF",
          border: "none",
          cursor: "pointer",
          textAlign: "left",
          borderBottom: open ? "1px solid #E2E8F0" : "none",
        }}
      >
        {/* Icon */}
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: "10px",
            background: "#EEF2FF",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <FaNotesMedical size={18} color="#4F46E5" />
        </div>

        {/* Date + subtitle */}
        <div style={{ flex: 1 }}>
          <div
            style={{ fontWeight: 600, fontSize: "0.9rem", color: "#1A1A1A" }}
          >
            {date ? format(date, "EEEE, MMMM d, yyyy") : "Session"}
          </div>
          <div
            style={{
              fontSize: "0.76rem",
              color: "#6B7280",
              marginTop: "0.15rem",
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
            }}
          >
            <FaCalendarAlt size={10} />
            {date ? format(date, "h:mm a") : ""}
          </div>
        </div>

        {/* AI score badge */}
        {sc !== null && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.3rem",
              background: `${color}18`,
              color,
              borderRadius: "20px",
              padding: "0.3rem 0.75rem",
              fontWeight: 700,
              fontSize: "0.78rem",
              flexShrink: 0,
            }}
          >
            <FaStar size={11} />
            {sc}% &nbsp;·&nbsp; {scoreLabel(sc)}
          </div>
        )}

        {/* Chevron */}
        <div style={{ color: "#9CA3AF", flexShrink: 0 }}>
          {open ? <FaChevronUp size={13} /> : <FaChevronDown size={13} />}
        </div>
      </button>

      {/* Body */}
      {open && (
        <div style={{ padding: "1rem 1.25rem 1.25rem" }}>
          {session.therapist_notes ? (
            <p
              style={{
                margin: 0,
                fontSize: "0.88rem",
                color: "#374151",
                lineHeight: 1.75,
                whiteSpace: "pre-wrap",
              }}
            >
              {session.therapist_notes}
            </p>
          ) : (
            <p style={{ margin: 0, fontSize: "0.85rem", color: "#9CA3AF" }}>
              No notes were added for this session.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────
// PAGE
// ─────────────────────────────────────────────────────────────────
const PatientDocuments = () => {
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [msgSearch, setMsgSearch] = useState("");
  const [msgFilter, setMsgFilter] = useState("all");
  const [sessSearch, setSessSearch] = useState("");
  const [sessFilter, setSessFilter] = useState("all");

  useEffect(() => {
    const load = async () => {
      try {
        const [msgRes, sessRes] = await Promise.all([
          patientAPI.getMessages().catch(() => ({ data: [] })),
          patientAPI.getTherapySessions().catch(() => ({ data: [] })),
        ]);
        const rawMsgs = Array.isArray(msgRes?.data)
          ? msgRes.data
          : Array.isArray(msgRes)
            ? msgRes
            : [];
        setMessages(rawMsgs);

        const rawSess = Array.isArray(sessRes?.data)
          ? sessRes.data
          : Array.isArray(sessRes)
            ? sessRes
            : [];
        setSessions(
          [...rawSess].sort(
            (a, b) => new Date(b.created_at) - new Date(a.created_at),
          ),
        );
      } catch (err) {
        console.error("PatientDocuments load error:", err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // filtered messages
  const filteredMsgs = messages
    .filter((m) => (msgFilter === "all" ? true : m.message_type === msgFilter))
    .filter((m) => {
      if (!msgSearch.trim()) return true;
      const q = msgSearch.toLowerCase();
      return (
        (m.body || "").toLowerCase().includes(q) ||
        (m.from_name || "").toLowerCase().includes(q) ||
        (m.exercise_name || "").toLowerCase().includes(q)
      );
    });

  // filtered sessions
  const filtered = sessions
    .filter((s) => {
      if (sessFilter === "with-notes") return !!s.therapist_notes?.trim();
      if (sessFilter === "high") return (s.ai_score ?? 0) >= 85;
      if (sessFilter === "low") return s.ai_score !== null && s.ai_score < 65;
      return true;
    })
    .filter((s) => {
      if (!sessSearch.trim()) return true;
      const q = sessSearch.toLowerCase();
      return (
        (s.therapist_notes || "").toLowerCase().includes(q) ||
        (s.created_at || "").toLowerCase().includes(q)
      );
    });

  const withNotes = sessions.filter((s) => s.therapist_notes?.trim()).length;
  const avgScore =
    sessions.filter((s) => s.ai_score !== null).length > 0
      ? Math.round(
          sessions.reduce((acc, s) => acc + (s.ai_score ?? 0), 0) /
            sessions.filter((s) => s.ai_score !== null).length,
        )
      : null;
  const uniqueTherapists = [
    ...new Set(messages.map((m) => m.from_name).filter(Boolean)),
  ];

  if (loading) {
    return (
      <div className="dashboard-container">
        <PatientSidebar />
        <div className="loading-container">
          <div className="spinner" />
          <p style={{ marginTop: "1rem", color: "#6C757D" }}>
            Loading feedback…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <PatientSidebar />
      <div className="dashboard-main">
        {/* Header */}
        <div className="dashboard-header">
          <div className="header-left">
            <h1>Therapist Feedback</h1>
            <p style={{ color: "#6B7280", margin: "0.2rem 0 0" }}>
              Session notes and AI scores from your therapy history
            </p>
          </div>
        </div>

        <div className="dashboard-content">
          {/* Summary strip */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "1rem",
              marginBottom: "1.75rem",
            }}
          >
            {[
              {
                label: "Total Sessions",
                value: sessions.length,
                color: "#4F46E5",
                bg: "#EEF2FF",
              },
              {
                label: "Avg. AI Score",
                value: avgScore !== null ? `${avgScore}%` : "—",
                color: avgScore !== null ? scoreColor(avgScore) : "#6B7280",
                bg: "#F8FAFC",
              },
              {
                label: "Messages Received",
                value: messages.length,
                color: "#0369A1",
                bg: "#F0F9FF",
              },
              {
                label: "Therapist(s)",
                value: uniqueTherapists.length || "—",
                color: "#059669",
                bg: "#ECFDF5",
              },
            ].map((stat) => (
              <div
                key={stat.label}
                style={{
                  background: stat.bg,
                  borderRadius: "12px",
                  padding: "1rem 1.25rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.25rem",
                }}
              >
                <span
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 600,
                    color: "#6B7280",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  {stat.label}
                </span>
                <span
                  style={{
                    fontSize: "1.75rem",
                    fontWeight: 800,
                    color: stat.color,
                    lineHeight: 1,
                  }}
                >
                  {stat.value}
                </span>
              </div>
            ))}
          </div>

          {/* ════ SECTION 1 — Feedback from Therapist ════ */}
          <div
            style={{
              background: "#FFF",
              border: "1px solid #E2E8F0",
              borderRadius: "14px",
              overflow: "hidden",
              marginBottom: "1.75rem",
              boxShadow: "0 1px 6px rgba(0,0,0,0.04)",
            }}
          >
            {/* Section header */}
            <div
              style={{
                padding: "1rem 1.25rem",
                borderBottom: "1px solid #E2E8F0",
                background: "#F8FAFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "0.75rem",
              }}
            >
              <div>
                <h2
                  style={{
                    margin: 0,
                    fontSize: "1rem",
                    fontWeight: 700,
                    color: "#111827",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                  }}
                >
                  <FaUserMd size={16} color="#4F46E5" />
                  Feedback from Your Therapist
                </h2>
                <p
                  style={{
                    margin: "0.15rem 0 0",
                    fontSize: "0.78rem",
                    color: "#6B7280",
                  }}
                >
                  {messages.length > 0
                    ? `${messages.length} message${messages.length !== 1 ? "s" : ""} received${uniqueTherapists.length ? ` from ${uniqueTherapists.join(", ")}` : ""}`
                    : "No messages yet"}
                </p>
              </div>
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                {[
                  { key: "all", label: "All" },
                  { key: "ai_feedback", label: "AI Feedback" },
                  { key: "exercise", label: "Exercises" },
                  { key: "text", label: "Messages" },
                ].map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setMsgFilter(f.key)}
                    style={{
                      padding: "0.35rem 0.75rem",
                      borderRadius: "20px",
                      border: "1px solid",
                      borderColor: msgFilter === f.key ? "#4F46E5" : "#E2E8F0",
                      background: msgFilter === f.key ? "#EEF2FF" : "#FFF",
                      color: msgFilter === f.key ? "#4F46E5" : "#6B7280",
                      fontSize: "0.75rem",
                      fontWeight: msgFilter === f.key ? 700 : 400,
                      cursor: "pointer",
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search */}
            <div
              style={{
                padding: "0.65rem 1.25rem",
                borderBottom: "1px solid #F1F5F9",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                background: "#FAFBFC",
              }}
            >
              <FaSearch size={12} color="#9CA3AF" />
              <input
                type="text"
                placeholder="Search messages or therapist name…"
                value={msgSearch}
                onChange={(e) => setMsgSearch(e.target.value)}
                style={{
                  border: "none",
                  background: "transparent",
                  outline: "none",
                  fontSize: "0.87rem",
                  color: "#1A1A1A",
                  width: "100%",
                }}
              />
            </div>

            {/* Message list */}
            <div style={{ padding: "1rem 1.25rem" }}>
              {filteredMsgs.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    padding: "3rem 2rem",
                    color: "#9CA3AF",
                  }}
                >
                  <FaCommentAlt
                    size={36}
                    style={{ opacity: 0.25, marginBottom: "0.75rem" }}
                  />
                  <p style={{ margin: 0, fontSize: "0.9rem" }}>
                    {msgSearch || msgFilter !== "all"
                      ? "No messages match your filter."
                      : "No messages from your therapist yet."}
                  </p>
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.65rem",
                  }}
                >
                  {filteredMsgs.map((m) => (
                    <FeedbackCard key={m.id} msg={m} />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ════ SECTION 2 — Session Notes History ════ */}
          <div
            style={{
              background: "#FFF",
              border: "1px solid #E2E8F0",
              borderRadius: "14px",
              overflow: "hidden",
              boxShadow: "0 1px 6px rgba(0,0,0,0.04)",
            }}
          >
            <div
              style={{
                padding: "1rem 1.25rem",
                borderBottom: "1px solid #E2E8F0",
                background: "#F8FAFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "0.75rem",
              }}
            >
              <div>
                <h2
                  style={{
                    margin: 0,
                    fontSize: "1rem",
                    fontWeight: 700,
                    color: "#111827",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                  }}
                >
                  <FaNotesMedical size={16} color="#4F46E5" />
                  Session Notes History
                </h2>
                <p
                  style={{
                    margin: "0.15rem 0 0",
                    fontSize: "0.78rem",
                    color: "#6B7280",
                  }}
                >
                  {sessions.length} session{sessions.length !== 1 ? "s" : ""}{" "}
                  recorded
                  {avgScore !== null ? ` · Avg AI score: ${avgScore}%` : ""}
                </p>
              </div>
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                {[
                  { key: "all", label: "All" },
                  { key: "with-notes", label: "Has Notes" },
                  { key: "high", label: "Score ≥ 85%" },
                  { key: "low", label: "Score < 65%" },
                ].map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setSessFilter(f.key)}
                    style={{
                      padding: "0.35rem 0.75rem",
                      borderRadius: "20px",
                      border: "1px solid",
                      borderColor: sessFilter === f.key ? "#4F46E5" : "#E2E8F0",
                      background: sessFilter === f.key ? "#EEF2FF" : "#FFF",
                      color: sessFilter === f.key ? "#4F46E5" : "#6B7280",
                      fontSize: "0.75rem",
                      fontWeight: sessFilter === f.key ? 700 : 400,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.3rem",
                    }}
                  >
                    {f.key !== "all" && <FaFilter size={9} />}
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              style={{
                padding: "0.65rem 1.25rem",
                borderBottom: "1px solid #F1F5F9",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                background: "#FAFBFC",
              }}
            >
              <FaSearch size={12} color="#9CA3AF" />
              <input
                type="text"
                placeholder="Search session notes…"
                value={sessSearch}
                onChange={(e) => setSessSearch(e.target.value)}
                style={{
                  border: "none",
                  background: "transparent",
                  outline: "none",
                  fontSize: "0.87rem",
                  color: "#1A1A1A",
                  width: "100%",
                }}
              />
            </div>

            <div style={{ padding: "1rem 1.25rem" }}>
              {filtered.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    padding: "3rem 2rem",
                    color: "#9CA3AF",
                  }}
                >
                  <FaNotesMedical
                    size={36}
                    style={{ opacity: 0.25, marginBottom: "0.75rem" }}
                  />
                  <p style={{ margin: 0, fontSize: "0.9rem" }}>
                    {sessSearch || sessFilter !== "all"
                      ? "No sessions match your filter."
                      : "No therapy sessions recorded yet."}
                  </p>
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.75rem",
                  }}
                >
                  {filtered.map((s, i) => (
                    <NoteCard key={s.id} session={s} index={i} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientDocuments;
