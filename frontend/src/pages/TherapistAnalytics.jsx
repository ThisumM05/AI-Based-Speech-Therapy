import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaBrain,
  FaMicrophone,
  FaVideo,
  FaCheckCircle,
  FaTimesCircle,
  FaShieldAlt,
  FaChartLine,
  FaUserMd,
  FaClock,
  FaFlask,
  FaLock,
  FaExclamationTriangle,
  FaArrowRight,
  FaSyncAlt,
  FaCheck,
  FaTimes,
} from "react-icons/fa";
import { format } from "date-fns";
import TherapistSidebar from "../components/layout/TherapistSidebar";
import { therapistAPI } from "../services/api";
import "../styles/dashboard.css";

/* ─── colour helpers ─────────────────────────────────── */
const STAGE_COLORS = ["#0066FF", "#7C3AED", "#059669", "#D97706", "#DC2626"];

const Badge = ({ color, children }) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      padding: "0.2rem 0.65rem",
      borderRadius: "999px",
      fontSize: "0.75rem",
      fontWeight: "600",
      background: color + "20",
      color,
      border: `1px solid ${color}40`,
    }}
  >
    {children}
  </span>
);

/* ─── pipeline stage card ────────────────────────────── */
const StageCard = ({ num, color, icon: Icon, title, bullets, label }) => (
  <div
    style={{
      background: "#fff",
      border: `2px solid ${color}30`,
      borderLeft: `4px solid ${color}`,
      borderRadius: "10px",
      padding: "1.25rem",
      flex: "1 1 260px",
    }}
  >
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.6rem",
        marginBottom: "0.75rem",
      }}
    >
      <div
        style={{
          width: 34,
          height: 34,
          borderRadius: "50%",
          background: color + "15",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon color={color} size={16} />
      </div>
      <div>
        <p
          style={{
            margin: 0,
            fontSize: "0.7rem",
            color: "#9CA3AF",
            fontWeight: 600,
            textTransform: "uppercase",
          }}
        >
          Stage {num}
        </p>
        <h4
          style={{
            margin: 0,
            fontSize: "0.9375rem",
            fontWeight: 700,
            color: "#111827",
          }}
        >
          {title}
        </h4>
      </div>
    </div>
    {label && <Badge color={color}>{label}</Badge>}
    <ul
      style={{ marginTop: "0.75rem", paddingLeft: "1.2rem", marginBottom: 0 }}
    >
      {bullets.map((b, i) => (
        <li
          key={i}
          style={{
            fontSize: "0.84rem",
            color: "#374151",
            marginBottom: "0.3rem",
            lineHeight: 1.5,
          }}
        >
          {b}
        </li>
      ))}
    </ul>
  </div>
);

/* ─── section heading ────────────────────────────────── */
const SectionHeading = ({ icon: Icon, color, title, sub }) => (
  <div style={{ marginBottom: "1.25rem" }}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.625rem",
        marginBottom: "0.25rem",
      }}
    >
      <Icon color={color} size={20} />
      <h2
        style={{
          margin: 0,
          fontSize: "1.1rem",
          fontWeight: 700,
          color: "#111827",
        }}
      >
        {title}
      </h2>
    </div>
    {sub && (
      <p
        style={{
          margin: 0,
          fontSize: "0.875rem",
          color: "#6B7280",
          paddingLeft: "1.75rem",
        }}
      >
        {sub}
      </p>
    )}
  </div>
);

/* ═══════════════════════════════════════════════════════ */
const TherapistAnalytics = () => {
  const navigate = useNavigate();
  const [pending, setPending] = useState([]);
  const [loadingPending, setLoadingPending] = useState(true);
  const [actionLoading, setActionLoading] = useState({});
  const [rejectReason, setRejectReason] = useState({});
  const [showRejectBox, setShowRejectBox] = useState({});

  useEffect(() => {
    loadPending();
  }, []);

  const loadPending = async () => {
    setLoadingPending(true);
    try {
      const res = await therapistAPI.getPendingApprovals();
      setPending(res.data?.pending || []);
    } catch (e) {
      console.error("Could not load pending approvals:", e.message);
    } finally {
      setLoadingPending(false);
    }
  };

  const handleApproval = async (userId, action) => {
    setActionLoading((prev) => ({ ...prev, [userId]: true }));
    try {
      const reason = rejectReason[userId] || "";
      await therapistAPI.updateApproval(userId, action, reason);
      setPending((prev) => prev.filter((p) => p.user_id !== userId));
      setShowRejectBox((prev) => ({ ...prev, [userId]: false }));
    } catch (e) {
      alert("Failed: " + (e.response?.data?.message || e.message));
    } finally {
      setActionLoading((prev) => ({ ...prev, [userId]: false }));
    }
  };

  return (
    <div className="dashboard-container">
      <TherapistSidebar />

      <div className="dashboard-main">
        {/* ── Header ── */}
        <div className="dashboard-header">
          <div className="header-left">
            <h1>AI Analytics &amp; Pipeline</h1>
            <p className="header-welcome">
              How the speech AI works · Biometric approval management
            </p>
          </div>
          <div className="header-right">
            <Badge color="#0066FF">🔒 HIPAA Compliant</Badge>
          </div>
        </div>

        {/* ══════════════════════════ PENDING APPROVALS ══════════════════════════ */}
        <div
          style={{
            background: "#fff",
            borderRadius: "12px",
            border: "1px solid #E5E7EB",
            padding: "1.5rem",
            marginBottom: "2rem",
            boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "1.25rem",
            }}
          >
            <SectionHeading
              icon={FaClock}
              color="#D97706"
              title="Pending Biometric Approvals"
              sub="Patient recordings awaiting your approval before being used for AI model training"
            />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
              }}
            >
              {pending.length > 0 && (
                <span
                  style={{
                    background: "#FEF3C7",
                    color: "#92400E",
                    border: "1px solid #FCD34D",
                    borderRadius: "999px",
                    padding: "0.2rem 0.75rem",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                  }}
                >
                  {pending.length} pending
                </span>
              )}
              <button
                onClick={loadPending}
                style={{
                  background: "none",
                  border: "1px solid #D1D5DB",
                  borderRadius: "6px",
                  padding: "0.35rem 0.75rem",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  fontSize: "0.8rem",
                  color: "#374151",
                }}
              >
                <FaSyncAlt size={11} /> Refresh
              </button>
            </div>
          </div>

          {loadingPending ? (
            <div
              style={{
                textAlign: "center",
                padding: "2.5rem",
                color: "#9CA3AF",
                fontSize: "0.9rem",
              }}
            >
              Loading pending approvals…
            </div>
          ) : pending.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "2.5rem",
                background: "#F0FDF4",
                borderRadius: "8px",
                border: "1px dashed #6EE7B7",
              }}
            >
              <FaCheckCircle
                color="#10B981"
                size={28}
                style={{ marginBottom: "0.6rem" }}
              />
              <p
                style={{
                  color: "#065F46",
                  fontWeight: 600,
                  margin: "0 0 0.25rem",
                }}
              >
                All clear — no pending approvals
              </p>
              <p style={{ color: "#6EE7B7", fontSize: "0.85rem", margin: 0 }}>
                New patient biometric submissions will appear here
              </p>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "1rem",
              }}
            >
              {pending.map((item) => (
                <div
                  key={item.user_id}
                  style={{
                    background: "#FFFBEB",
                    border: "1px solid #FCD34D",
                    borderRadius: "10px",
                    padding: "1.25rem",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: "0.75rem",
                    }}
                  >
                    {/* Patient info */}
                    <div>
                      <p
                        style={{
                          margin: 0,
                          fontWeight: 700,
                          fontSize: "0.9375rem",
                          color: "#1F2937",
                        }}
                      >
                        {item.patient_name}
                      </p>
                      <p
                        style={{
                          margin: "0.15rem 0 0.5rem",
                          fontSize: "0.8125rem",
                          color: "#6B7280",
                        }}
                      >
                        {item.patient_email}
                      </p>
                      <div
                        style={{
                          display: "flex",
                          gap: "0.5rem",
                          flexWrap: "wrap",
                        }}
                      >
                        {item.has_voice && (
                          <Badge color="#0066FF">
                            <FaMicrophone
                              size={10}
                              style={{ marginRight: 4 }}
                            />{" "}
                            Voice Recording
                          </Badge>
                        )}
                        {item.has_video && (
                          <Badge color="#7C3AED">
                            <FaVideo size={10} style={{ marginRight: 4 }} />{" "}
                            Video Recording
                          </Badge>
                        )}
                        {item.uploaded_at && (
                          <Badge color="#6B7280">
                            {format(
                              new Date(item.uploaded_at),
                              "MMM dd, yyyy · h:mm a",
                            )}
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div
                      style={{
                        display: "flex",
                        gap: "0.5rem",
                        alignItems: "flex-start",
                        flexWrap: "wrap",
                      }}
                    >
                      <button
                        onClick={() => handleApproval(item.user_id, "approved")}
                        disabled={actionLoading[item.user_id]}
                        style={{
                          background: "#10B981",
                          color: "#fff",
                          border: "none",
                          borderRadius: "7px",
                          padding: "0.5rem 1rem",
                          fontWeight: 600,
                          fontSize: "0.8125rem",
                          cursor: actionLoading[item.user_id]
                            ? "not-allowed"
                            : "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.4rem",
                          opacity: actionLoading[item.user_id] ? 0.6 : 1,
                        }}
                      >
                        <FaCheck size={11} /> Approve for Training
                      </button>
                      <button
                        onClick={() =>
                          setShowRejectBox((prev) => ({
                            ...prev,
                            [item.user_id]: !prev[item.user_id],
                          }))
                        }
                        disabled={actionLoading[item.user_id]}
                        style={{
                          background: "none",
                          color: "#DC2626",
                          border: "1px solid #DC2626",
                          borderRadius: "7px",
                          padding: "0.5rem 1rem",
                          fontWeight: 600,
                          fontSize: "0.8125rem",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.4rem",
                        }}
                      >
                        <FaTimes size={11} /> Reject
                      </button>
                    </div>
                  </div>

                  {/* Reject reason box */}
                  {showRejectBox[item.user_id] && (
                    <div
                      style={{
                        marginTop: "0.75rem",
                        display: "flex",
                        gap: "0.5rem",
                      }}
                    >
                      <input
                        type="text"
                        placeholder="Reason for rejection (optional)"
                        value={rejectReason[item.user_id] || ""}
                        onChange={(e) =>
                          setRejectReason((prev) => ({
                            ...prev,
                            [item.user_id]: e.target.value,
                          }))
                        }
                        style={{
                          flex: 1,
                          border: "1px solid #FCA5A5",
                          borderRadius: "6px",
                          padding: "0.5rem 0.75rem",
                          fontSize: "0.875rem",
                          outline: "none",
                          background: "#fff",
                        }}
                      />
                      <button
                        onClick={() => handleApproval(item.user_id, "rejected")}
                        disabled={actionLoading[item.user_id]}
                        style={{
                          background: "#DC2626",
                          color: "#fff",
                          border: "none",
                          borderRadius: "6px",
                          padding: "0.5rem 1rem",
                          fontWeight: 600,
                          fontSize: "0.8125rem",
                          cursor: "pointer",
                        }}
                      >
                        Confirm Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ══════════════════════════ PIPELINE OVERVIEW ══════════════════════════ */}
        <div
          style={{
            background: "#fff",
            borderRadius: "12px",
            border: "1px solid #E5E7EB",
            padding: "1.5rem",
            marginBottom: "2rem",
            boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
          }}
        >
          <SectionHeading
            icon={FaBrain}
            color="#0066FF"
            title="AI Therapy Pipeline"
            sub="End-to-end flow from patient enrollment to therapist review"
          />

          {/* Flow diagram */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexWrap: "wrap",
              gap: "0.4rem",
              padding: "1rem 0 1.5rem",
              borderBottom: "1px solid #F3F4F6",
              marginBottom: "1.5rem",
            }}
          >
            {[
              "Patient Session",
              "AI Feature Extraction",
              "AI Feedback",
              "Secure Storage",
              "Therapist Review",
              "Adjusted Plan",
              "Next Session",
            ].map((step, i, arr) => (
              <React.Fragment key={i}>
                <div
                  style={{
                    background: STAGE_COLORS[i % STAGE_COLORS.length] + "15",
                    border: `1px solid ${STAGE_COLORS[i % STAGE_COLORS.length]}40`,
                    color: STAGE_COLORS[i % STAGE_COLORS.length],
                    borderRadius: "6px",
                    padding: "0.35rem 0.75rem",
                    fontSize: "0.78rem",
                    fontWeight: 600,
                    whiteSpace: "nowrap",
                  }}
                >
                  {step}
                </div>
                {i < arr.length - 1 && (
                  <FaArrowRight color="#9CA3AF" size={12} />
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Stage cards */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
            <StageCard
              num={1}
              color={STAGE_COLORS[0]}
              icon={FaMicrophone}
              title="Voice Enrollment"
              label="Baseline Creation"
              bullets={[
                "Patient records voice for the first time",
                "AI extracts: pitch, speech rate, pronunciation clarity, phoneme accuracy, fluency, volume stability",
                "Features form a numeric baseline vector: [Pitch: 210Hz, Rate: 110wpm, Clarity: 0.72, PauseRatio: 0.18]",
                "Stored encrypted (AES-256-GCM) — raw file deleted after extraction",
                "Therapist must approve before data enters the training pool",
              ]}
            />
            <StageCard
              num={2}
              color={STAGE_COLORS[1]}
              icon={FaFlask}
              title="Session Analysis"
              label="Comparison Engine"
              bullets={[
                "Patient records new voice each therapy session",
                "AI extracts same features as enrollment",
                "Compares against the approved baseline",
                "Calculates: improvement %, error categories, fluency score, articulation score",
                "Generates AI score (0–100) saved to therapy_sessions table",
              ]}
            />
            <StageCard
              num={3}
              color={STAGE_COLORS[2]}
              icon={FaBrain}
              title="Feedback Generation"
              label="Rule-Based AI"
              bullets={[
                "If clarity < baseline → 'Try slowing down your speech.'",
                "If pause frequency high → 'Practice continuous reading.'",
                "If pronunciation error → 'Focus on 'R' sound exercises.'",
                "Feedback is clear, simple, non-technical, and encouraging",
                "Instant feedback + 7-day progress chart + risk alerts",
              ]}
            />
            <StageCard
              num={4}
              color={STAGE_COLORS[3]}
              icon={FaUserMd}
              title="Therapist Review"
              label="Human in the Loop"
              bullets={[
                "Therapist listens to encrypted recordings (temporary decrypt)",
                "Reviews AI-generated clarity charts and pronunciation breakdown",
                "Adds professional notes and customised exercises",
                "Can override AI recommendations",
                "Sets target: speech rate, clarity score, weekly improvement goal",
              ]}
            />
            <StageCard
              num={5}
              color={STAGE_COLORS[4]}
              icon={FaChartLine}
              title="Progress Tracking"
              label="Longitudinal View"
              bullets={[
                "Moving average improvement across all sessions",
                "Weekly improvement % comparison",
                "Stability score (Green / Yellow / Red indicators)",
                "Risk detection: no improvement alert → therapist notified",
                "Displays line charts in patient and therapist dashboards",
              ]}
            />
          </div>
        </div>

        {/* ══════════════════════════ SECURITY ══════════════════════════ */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "1.25rem",
            marginBottom: "2rem",
          }}
        >
          {/* Security card */}
          <div
            style={{
              background: "#fff",
              borderRadius: "12px",
              border: "1px solid #E5E7EB",
              padding: "1.5rem",
              flex: "1 1 300px",
              boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
            }}
          >
            <SectionHeading
              icon={FaShieldAlt}
              color="#059669"
              title="Security of AI Process"
              sub="Protecting biometric data throughout the pipeline"
            />
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
              }}
            >
              {[
                {
                  icon: FaLock,
                  color: "#059669",
                  text: "AI processes only temporarily decrypted data",
                },
                {
                  icon: FaShieldAlt,
                  color: "#0066FF",
                  text: "Raw voice is never permanently exposed",
                },
                {
                  icon: FaCheckCircle,
                  color: "#7C3AED",
                  text: "All therapist access is logged to audit_logs",
                },
                {
                  icon: FaUserMd,
                  color: "#D97706",
                  text: "Admin can see full access audit trail",
                },
                {
                  icon: FaLock,
                  color: "#DC2626",
                  text: "Encryption keys (AES-256-GCM) never exposed to client",
                },
                {
                  icon: FaCheckCircle,
                  color: "#059669",
                  text: "Therapist must approve data before model training",
                },
              ].map((item, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.6rem",
                  }}
                >
                  <item.icon
                    color={item.color}
                    size={14}
                    style={{ marginTop: 2, flexShrink: 0 }}
                  />
                  <span
                    style={{
                      fontSize: "0.875rem",
                      color: "#374151",
                      lineHeight: 1.5,
                    }}
                  >
                    {item.text}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* AI limitations card */}
          <div
            style={{
              background: "#fff",
              borderRadius: "12px",
              border: "1px solid #E5E7EB",
              padding: "1.5rem",
              flex: "1 1 300px",
              boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
            }}
          >
            <SectionHeading
              icon={FaExclamationTriangle}
              color="#D97706"
              title="AI Limitations"
              sub="Important considerations for clinical use"
            />
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
              }}
            >
              {[
                "AI may misclassify speech — therapist judgment always overrides",
                "Background noise significantly affects accuracy",
                "Accent differences impact pronunciation results",
                "Model trained only on approved, quality-verified submissions",
                "Not a substitute for licensed speech-language pathologist",
                "Results should be interpreted as decision-support, not diagnosis",
              ].map((text, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.6rem",
                  }}
                >
                  <FaExclamationTriangle
                    color="#D97706"
                    size={12}
                    style={{ marginTop: 3, flexShrink: 0 }}
                  />
                  <span
                    style={{
                      fontSize: "0.875rem",
                      color: "#374151",
                      lineHeight: 1.5,
                    }}
                  >
                    {text}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Intelligent features card */}
          <div
            style={{
              background: "linear-gradient(135deg, #0066FF08, #7C3AED08)",
              borderRadius: "12px",
              border: "1px solid #0066FF20",
              padding: "1.5rem",
              flex: "1 1 260px",
              boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
            }}
          >
            <SectionHeading
              icon={FaBrain}
              color="#7C3AED"
              title="Intelligent Features"
              sub="Advanced capabilities in the model"
            />
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.625rem",
              }}
            >
              {[
                "Personalised difficulty adjustment per patient",
                "Speech exercise recommendation engine",
                "Alert if patient stops attending sessions",
                "Improvement prediction model",
                "Moving average trend analysis",
                "Risk stratification (Green / Yellow / Red)",
              ].map((text, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.6rem",
                  }}
                >
                  <FaCheckCircle
                    color="#7C3AED"
                    size={12}
                    style={{ marginTop: 3, flexShrink: 0 }}
                  />
                  <span
                    style={{
                      fontSize: "0.875rem",
                      color: "#374151",
                      lineHeight: 1.5,
                    }}
                  >
                    {text}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ══════════════════════════ METHODOLOGY QUOTE ══════════════════════════ */}
        <div
          style={{
            background: "linear-gradient(135deg, #EFF6FF, #F5F3FF)",
            borderRadius: "12px",
            border: "1px solid #BFDBFE",
            padding: "1.5rem 1.75rem",
            borderLeft: "4px solid #0066FF",
          }}
        >
          <p
            style={{
              margin: "0 0 0.5rem",
              fontSize: "0.75rem",
              fontWeight: 700,
              color: "#1D4ED8",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
            }}
          >
            📖 Methodology Statement
          </p>
          <p
            style={{
              margin: 0,
              fontSize: "0.9375rem",
              color: "#1E3A8A",
              fontStyle: "italic",
              lineHeight: 1.7,
            }}
          >
            "Upon voice enrollment, the system extracts acoustic and linguistic
            features to establish a baseline speech profile. During therapy
            sessions, new recordings are analyzed and compared against the
            baseline using AI-driven feature extraction techniques. Feedback is
            generated using rule-based interpretation of improvement metrics.
            Therapists review AI-generated insights and provide professional
            oversight, ensuring a <strong>human-in-the-loop</strong> approach to
            speech therapy."
          </p>
        </div>
      </div>
    </div>
  );
};

export default TherapistAnalytics;
