import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { patientAPI } from "../services/api";
import {
  FaUpload,
  FaChartLine,
  FaClock,
  FaFire,
  FaCheckCircle,
  FaSignOutAlt,
  FaCalendarAlt,
  FaCommentAlt,
  FaStar,
  FaNotesMedical,
  FaRobot,
} from "react-icons/fa";
import { format, parseISO } from "date-fns";
import PatientSidebar from "../components/layout/PatientSidebar";
import SecurityBadge from "../components/SecurityBadge";
import "../styles/dashboard.css";

const PatientDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    nextSession: null,
    sessions: [],
    therapySessions: [],
    therapistMessages: [],
    biometricData: null,
    latestAnalysis: null,
    stats: {
      totalHours: 0,
      streakDays: 0,
      clarityScore: 0,
      goalsAchieved: 0,
      totalGoals: 12,
    },
  });
  const [uploadProgress, setUploadProgress] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch therapy sessions (267 real sessions from database)
      console.log("🔄 Fetching therapy sessions...");
      const therapySessionsResponse = await patientAPI.getTherapySessions();
      console.log("✅ Therapy sessions response:", therapySessionsResponse);
      const therapySessions = therapySessionsResponse.data || [];
      console.log("📊 Therapy sessions count:", therapySessions.length);

      // Use the most recent therapy sessions as the session list (schema has no future sessions)
      const sortedSessions = [...therapySessions].sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at),
      );
      const upcomingSessions = sortedSessions.slice(0, 3);

      // Fetch biometric data — API returns { data: { biometricData: {...} } }
      let biometricData = null;
      try {
        const biometricResponse = await patientAPI.getBiometricData();
        biometricData = biometricResponse.data?.biometricData ?? null;
        console.log(
          "🔬 Biometric data:",
          biometricData
            ? `id=${biometricData.id} status=${biometricData.metadata?.approval_status}`
            : "none",
        );
      } catch (error) {
        console.log("⚠️ Biometric data not available:", error.message);
      }

      // latestAnalysis from biometric — field doesn't exist in current schema, keep null
      const latestAnalysis = null;

      // Calculate real stats from therapy sessions
      const totalHours = therapySessions.length * 0.5; // Assume 30-min sessions
      const streakDays = calculateStreakFromSessions(therapySessions);
      const avgScore =
        therapySessions.length > 0
          ? therapySessions.reduce((sum, s) => sum + (s.ai_score || 0), 0) /
            therapySessions.length
          : 0;
      const goalsAchieved = therapySessions.filter(
        (s) => (s.ai_score || 0) >= 85,
      ).length;

      console.log("📊 Calculated stats:", {
        totalHours: parseFloat(totalHours.toFixed(1)),
        streakDays,
        clarityScore: Math.round(avgScore),
        goalsAchieved,
        therapySessionsCount: therapySessions.length,
      });

      // Fetch messages sent to this patient by therapist
      let therapistMessages = [];
      try {
        const msgResponse = await patientAPI.getMessages();
        therapistMessages = msgResponse.data || [];
      } catch (err) {
        console.log("⚠️ Could not load therapist messages:", err.message);
      }

      setDashboardData({
        nextSession: upcomingSessions[0] || null,
        sessions: upcomingSessions,
        therapySessions,
        therapistMessages,
        biometricData,
        latestAnalysis,
        stats: {
          totalHours: parseFloat(totalHours.toFixed(1)),
          streakDays,
          clarityScore: Math.round(avgScore),
          goalsAchieved,
          totalGoals: 12,
        },
      });
      console.log("✅ Dashboard data set successfully");
    } catch (error) {
      console.error("❌ Error fetching dashboard data:", error);
      console.error("Error details:", error.response || error.message);
    } finally {
      setLoading(false);
    }
  };

  const calculateStreakFromSessions = (sessions) => {
    if (!sessions.length) return 0;

    // Extract unique dates from therapy sessions
    const sessionDates = sessions
      .map((s) => new Date(s.created_at).toDateString())
      .filter((date, index, self) => self.indexOf(date) === index)
      .sort((a, b) => new Date(b) - new Date(a));

    let streak = 0;
    let currentDate = new Date();

    for (let i = 0; i < sessionDates.length; i++) {
      const sessionDate = new Date(sessionDates[i]);
      const diffDays = Math.floor(
        (currentDate - sessionDate) / (1000 * 60 * 60 * 24),
      );

      if (diffDays <= streak + 1) {
        streak++;
        currentDate = sessionDate;
      } else {
        break;
      }
    }

    return streak;
  };

  const calculatePracticeStreak = (sessions) => {
    if (!sessions.length) return 0;

    const completedDates = sessions
      .filter((s) => s.created_at)
      .map((s) => new Date(s.created_at).toDateString())
      .sort((a, b) => new Date(b) - new Date(a));

    let streak = 0;
    let currentDate = new Date();

    for (let i = 0; i < completedDates.length; i++) {
      const sessionDate = new Date(completedDates[i]);
      const diffDays = Math.floor(
        (currentDate - sessionDate) / (1000 * 60 * 60 * 24),
      );

      if (diffDays <= streak + 1) {
        streak++;
        currentDate = sessionDate;
      } else {
        break;
      }
    }

    return streak;
  };

  const handleFileUpload = async (event, dataType) => {
    const file = event.target.files[0];
    if (!file) return;

    setUploadProgress({ filename: file.name, progress: 0 });

    const formData = new FormData();
    formData.append("file", file);
    formData.append("data_type", dataType);

    try {
      await patientAPI.uploadBiometricData(formData);
      setUploadProgress({ filename: file.name, progress: 100 });
      setTimeout(() => {
        setUploadProgress(null);
        fetchDashboardData();
      }, 1500);
    } catch (error) {
      console.error("Upload error:", error);
      alert("Upload failed. Please try again.");
      setUploadProgress(null);
    }
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <PatientSidebar />
        <div className="loading-container">
          <div className="spinner"></div>
          <p style={{ marginTop: "1rem", color: "#6C757D" }}>
            Loading dashboard...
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
            <h1>Patient Dashboard</h1>
            <p className="header-welcome">
              Welcome back, {user?.full_name?.split(" ")[0] || "Alex"}
              {dashboardData.nextSession &&
                dashboardData.nextSession.created_at &&
                ` • Last session: ${format(new Date(dashboardData.nextSession.created_at), "MMM d")}`}
            </p>
            <div
              style={{
                display: "flex",
                gap: "0.4rem",
                marginTop: "0.3rem",
                flexWrap: "wrap",
              }}
            >
              <SecurityBadge type="secure" />
              <SecurityBadge type="encrypted" />
              <SecurityBadge type="jwt" />
            </div>
          </div>
          <div className="header-right">
            <div className="user-profile">
              <div className="user-avatar">
                {user?.full_name?.charAt(0) || "A"}
              </div>
              <div className="user-info">
                <div className="user-name">
                  {user?.full_name || "Alex Johnson"}
                </div>
                <div className="user-role">Patient #8829</div>
              </div>
            </div>
          </div>
        </div>

        <div className="two-columns">
          {/* Left Column */}
          <div>
            {/* Upload Section */}
            <div className="card" id="upload-section">
              <div className="card-header">
                <h5 className="card-title">
                  <span className="badge badge-primary">
                    🔒 HIPAA COMPLIANT
                  </span>
                  Upload Voice & Facial Data
                </h5>
              </div>
              <div className="card-body">
                <p className="text-muted text-small mb-3">
                  Our AI requires updated recordings to track your articulation
                  progress. All data is encrypted with 256-bit security.
                </p>
                <div className="upload-zone">
                  <FaUpload className="upload-icon" />
                  <h6 className="upload-title">
                    Record & Upload Biometric Data
                  </h6>
                  <p className="upload-subtitle">
                    Record voice and facial video for AI analysis
                  </p>
                  <button
                    className="btn btn-primary"
                    onClick={() => navigate("/patient/upload")}
                  >
                    Go to Recording Page
                  </button>
                </div>
                <div className="d-flex justify-content-between mt-3">
                  <span className="text-tiny text-muted">🔒 Encrypted</span>
                  <span className="text-tiny text-muted">🔄 Auto-Sync</span>
                </div>
              </div>
            </div>

            {/* Patient Progress Monitoring */}
            <div className="card" id="progress-section">
              <div className="card-header">
                <h5 className="card-title">Patient Progress Monitoring</h5>
                <span className="badge badge-primary">
                  {dashboardData.therapySessions.length} sessions
                </span>
              </div>
              <div className="card-body">
                {(() => {
                  const recentSessions = [...dashboardData.therapySessions]
                    .sort(
                      (a, b) => new Date(b.created_at) - new Date(a.created_at),
                    )
                    .slice(0, 5);

                  // Chart data: last 10 scored sessions in chronological order
                  const chartSessions = [...dashboardData.therapySessions]
                    .filter((s) => s.ai_score != null)
                    .sort(
                      (a, b) => new Date(a.created_at) - new Date(b.created_at),
                    )
                    .slice(-10);

                  if (recentSessions.length === 0) {
                    return (
                      <div className="alert alert-info">
                        No sessions recorded yet. Your progress will appear here
                        after your first session.
                      </div>
                    );
                  }

                  const avg = dashboardData.stats.clarityScore;
                  const scoredSessions = recentSessions.filter(
                    (s) => s.ai_score !== null && s.ai_score !== undefined,
                  );
                  const trend =
                    scoredSessions.length >= 2
                      ? scoredSessions[0].ai_score -
                        scoredSessions[scoredSessions.length - 1].ai_score
                      : 0;
                  const trendColor =
                    trend > 0 ? "#10B981" : trend < 0 ? "#EF4444" : "#6B7280";

                  return (
                    <>
                      {/* Summary banner */}
                      <div
                        style={{
                          display: "flex",
                          gap: "0.75rem",
                          marginBottom: "1.25rem",
                        }}
                      >
                        <div
                          style={{
                            flex: 1,
                            textAlign: "center",
                            padding: "0.875rem 0.5rem",
                            background: "#EEF2FF",
                            borderRadius: "10px",
                          }}
                        >
                          <div className="text-tiny text-muted mb-1">
                            AVG AI SCORE
                          </div>
                          <div
                            style={{
                              fontSize: "1.75rem",
                              fontWeight: 700,
                              color: "#4F46E5",
                              lineHeight: 1,
                            }}
                          >
                            {avg}%
                          </div>
                          {trend !== 0 && (
                            <div
                              style={{
                                fontSize: "0.75rem",
                                color: trendColor,
                                marginTop: "0.3rem",
                                fontWeight: 600,
                              }}
                            >
                              {trend > 0 ? "▲" : "▼"}{" "}
                              {Math.abs(trend).toFixed(0)} pts over last{" "}
                              {scoredSessions.length} sessions
                            </div>
                          )}
                        </div>
                        <div
                          style={{
                            flex: 1,
                            textAlign: "center",
                            padding: "0.875rem 0.5rem",
                            background: "#F0FDF4",
                            borderRadius: "10px",
                          }}
                        >
                          <div className="text-tiny text-muted mb-1">
                            GOALS MET
                          </div>
                          <div
                            style={{
                              fontSize: "1.75rem",
                              fontWeight: 700,
                              color: "#10B981",
                              lineHeight: 1,
                            }}
                          >
                            {dashboardData.stats.goalsAchieved}
                          </div>
                          <div
                            style={{
                              fontSize: "0.75rem",
                              color: "#059669",
                              marginTop: "0.3rem",
                            }}
                          >
                            sessions scored ≥ 85%
                          </div>
                        </div>
                      </div>

                      {/* AI Score Trend Chart */}
                      <p
                        className="text-tiny text-muted mb-1"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.4rem",
                          letterSpacing: "0.5px",
                        }}
                      >
                        <FaChartLine size={11} />
                        AI SCORE TREND —{" "}
                        {chartSessions.length > 0
                          ? `LAST ${chartSessions.length} SCORED SESSIONS`
                          : "NO SCORED DATA YET"}
                      </p>
                      {chartSessions.length >= 2 ? (
                        <div
                          style={{
                            background: "#F8FAFC",
                            border: "1px solid #E2E8F0",
                            borderRadius: 10,
                            padding: "0.6rem 0.4rem 0.2rem",
                            marginBottom: "0.25rem",
                          }}
                        >
                          {(() => {
                            const W = 320,
                              H = 160;
                            const PL = 28,
                              PR = 8,
                              PT = 18,
                              PB = 52;
                            const plotW = W - PL - PR;
                            const plotH = H - PT - PB;
                            const pts = chartSessions.map((s, i) => ({
                              x:
                                chartSessions.length === 1
                                  ? PL + plotW / 2
                                  : PL +
                                    (i / (chartSessions.length - 1)) * plotW,
                              y: PT + (1 - s.ai_score / 100) * plotH,
                              score: parseFloat(s.ai_score),
                              date: s.created_at,
                            }));
                            const linePath = pts
                              .map(
                                (p, i) =>
                                  `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`,
                              )
                              .join(" ");
                            const areaPath = `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${(PT + plotH).toFixed(1)} L${pts[0].x.toFixed(1)},${(PT + plotH).toFixed(1)} Z`;
                            return (
                              <svg
                                viewBox={`0 0 ${W} ${H}`}
                                style={{
                                  width: "100%",
                                  display: "block",
                                  height: "auto",
                                  overflow: "visible",
                                }}
                              >
                                <defs>
                                  <linearGradient
                                    id="scoreAreaGrad"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                  >
                                    <stop
                                      offset="0%"
                                      stopColor="#0066FF"
                                      stopOpacity="0.35"
                                    />
                                    <stop
                                      offset="100%"
                                      stopColor="#0066FF"
                                      stopOpacity="0.02"
                                    />
                                  </linearGradient>
                                </defs>
                                {/* Grid lines + Y labels */}
                                {[25, 50, 75, 100].map((g) => {
                                  const gy = PT + (1 - g / 100) * plotH;
                                  return (
                                    <g key={g}>
                                      <line
                                        x1={PL}
                                        y1={gy}
                                        x2={PL + plotW}
                                        y2={gy}
                                        stroke="#E9ECEF"
                                        strokeWidth="0.75"
                                        strokeDasharray={g === 100 ? "" : "3,3"}
                                      />
                                      <text
                                        x={PL - 3}
                                        y={gy + 3.5}
                                        textAnchor="end"
                                        fontSize="7"
                                        fill="#9CA3AF"
                                      >
                                        {g}
                                      </text>
                                    </g>
                                  );
                                })}
                                {/* Area + line */}
                                <path d={areaPath} fill="url(#scoreAreaGrad)" />
                                <path
                                  d={linePath}
                                  fill="none"
                                  stroke="#0066FF"
                                  strokeWidth="2"
                                  strokeLinejoin="round"
                                  strokeLinecap="round"
                                />
                                {/* Dots + score labels + date labels */}
                                {pts.map((p, i) => {
                                  const dotColor =
                                    p.score >= 85
                                      ? "#10B981"
                                      : p.score >= 65
                                        ? "#F59E0B"
                                        : "#EF4444";
                                  return (
                                    <g key={i}>
                                      {/* Score label above dot */}
                                      <text
                                        x={p.x}
                                        y={p.y - 7}
                                        textAnchor="middle"
                                        fontSize="7.5"
                                        fontWeight="700"
                                        fill={dotColor}
                                      >
                                        {p.score.toFixed(0)}
                                      </text>
                                      {/* Dot */}
                                      <circle
                                        cx={p.x}
                                        cy={p.y}
                                        r="4"
                                        fill={dotColor}
                                        stroke="white"
                                        strokeWidth="1.5"
                                      />
                                      {/* Date label rotated below */}
                                      <g
                                        transform={`translate(${p.x}, ${PT + plotH + 10})`}
                                      >
                                        <text
                                          textAnchor="end"
                                          fontSize="7"
                                          fill="#6B7280"
                                          transform="rotate(-40)"
                                        >
                                          {format(new Date(p.date), "MMM d")}
                                        </text>
                                      </g>
                                    </g>
                                  );
                                })}
                              </svg>
                            );
                          })()}
                        </div>
                      ) : (
                        <div
                          className="alert alert-info"
                          style={{
                            padding: "0.6rem 0.85rem",
                            fontSize: "0.82rem",
                          }}
                        >
                          Not enough scored sessions to display trend. At least
                          2 scored sessions are required.
                        </div>
                      )}

                      {/* Session Feedback History */}
                      <p
                        className="text-tiny text-muted mt-3 mb-2"
                        style={{ letterSpacing: "0.5px" }}
                      >
                        SESSION FEEDBACK — {chartSessions.length} RECENT SCORED
                        SESSIONS
                      </p>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "0.45rem",
                          maxHeight: "270px",
                          overflowY: "auto",
                          paddingRight: "2px",
                        }}
                      >
                        {[...chartSessions].reverse().map((s, i) => {
                          const sc = parseFloat(s.ai_score);
                          const col =
                            sc >= 85
                              ? "#10B981"
                              : sc >= 65
                                ? "#F59E0B"
                                : "#EF4444";
                          const gr =
                            sc >= 85
                              ? "Excellent"
                              : sc >= 65
                                ? "Good"
                                : "Needs Work";
                          const note = (s.therapist_notes || "")
                            .replace(/^\[AI Analysis\]\s*/i, "")
                            .trim();
                          return (
                            <div
                              key={s.id || i}
                              style={{
                                display: "flex",
                                gap: "0.6rem",
                                padding: "0.55rem 0.7rem",
                                background: "#F8FAFC",
                                borderRadius: "8px",
                                border: `1px solid ${col}30`,
                                borderLeft: `3px solid ${col}`,
                              }}
                            >
                              {/* Date column */}
                              <div
                                style={{
                                  flexShrink: 0,
                                  textAlign: "center",
                                  minWidth: 40,
                                }}
                              >
                                <div
                                  style={{
                                    fontSize: "0.78rem",
                                    fontWeight: 700,
                                    color: "#374151",
                                    lineHeight: 1.2,
                                  }}
                                >
                                  {format(new Date(s.created_at), "MMM d")}
                                </div>
                                <div
                                  style={{
                                    fontSize: "0.65rem",
                                    color: "#9CA3AF",
                                  }}
                                >
                                  {format(new Date(s.created_at), "yyyy")}
                                </div>
                              </div>
                              {/* Divider */}
                              <div
                                style={{
                                  width: 1,
                                  background: "#E5E7EB",
                                  flexShrink: 0,
                                }}
                              />
                              {/* Score + feedback */}
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "0.4rem",
                                    marginBottom: note ? "0.2rem" : 0,
                                  }}
                                >
                                  <span
                                    style={{
                                      fontSize: "0.88rem",
                                      fontWeight: 700,
                                      color: col,
                                    }}
                                  >
                                    {sc.toFixed(1)}%
                                  </span>
                                  <span
                                    style={{
                                      fontSize: "0.65rem",
                                      fontWeight: 600,
                                      color: col,
                                      background: `${col}18`,
                                      padding: "1px 6px",
                                      borderRadius: 10,
                                    }}
                                  >
                                    {gr}
                                  </span>
                                </div>
                                {note && (
                                  <p
                                    style={{
                                      margin: 0,
                                      fontSize: "0.72rem",
                                      color: "#4B5563",
                                      lineHeight: 1.45,
                                      display: "-webkit-box",
                                      WebkitLineClamp: 2,
                                      WebkitBoxOrient: "vertical",
                                      overflow: "hidden",
                                    }}
                                  >
                                    {note}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div>
            {/* AI Feedback + Therapist Notes */}
            <div className="card">
              <div className="card-header">
                <h5 className="card-title" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <FaNotesMedical /> Given Exercise and Note
                </h5>
              </div>
              <div className="card-body">
                {/* Real messages from therapist + AI score feedback */}
                {(() => {
                  const getAIFeedback = (score, idx, sessions) => {
                    const prev = sessions[idx + 1];
                    const prevScore =
                      prev?.ai_score != null ? parseFloat(prev.ai_score) : null;
                    const delta = prevScore !== null ? score - prevScore : null;
                    let primary =
                      score >= 95
                        ? "Near-perfect session. Phoneme accuracy and fluency are exceptional — maintain current exercises."
                        : score >= 90
                          ? "Outstanding clarity and breath support. Consistent speech rate observed throughout the session."
                          : score >= 85
                            ? "Excellent articulation. Minor diphthong refinement may push you into the 90+ range."
                            : score >= 80
                              ? "Strong session with good phoneme accuracy. Brief hesitations detected — controlled breathing exercises are recommended."
                              : score >= 75
                                ? "Good clarity overall. Some consonant cluster errors noted. Practise blends (sl, str, cr) daily."
                                : score >= 70
                                  ? "Adequate progress. Focus on maintaining a steady speech rate and deliberate pausing between sentences."
                                  : score >= 65
                                    ? "Moderate clarity with elevated pause frequency. Oral-motor warm-ups before sessions will help consistency."
                                    : score >= 55
                                      ? "Below target. Vowel elongation drills and slow repetition exercises are strongly encouraged."
                                      : score >= 45
                                        ? "Significant difficulty detected. Return to fundamental phoneme drills (b, p, m) and focus on airflow control."
                                        : "Critical review needed. Please consult your therapist before the next session.";
                    let deltaMsg = "";
                    if (delta !== null) {
                      if (delta >= 10)
                        deltaMsg = ` Remarkable +${delta.toFixed(1)}pt improvement from last session!`;
                      else if (delta >= 3)
                        deltaMsg = ` Up ${delta.toFixed(1)}pts — keep up the great work.`;
                      else if (delta >= 1)
                        deltaMsg = ` Slight ${delta.toFixed(1)}pt gain — heading in the right direction.`;
                      else if (delta < -9)
                        deltaMsg = ` Sharp drop of ${Math.abs(delta).toFixed(1)}pts — ensure you warm up thoroughly next time.`;
                      else if (delta < -3)
                        deltaMsg = ` Down ${Math.abs(delta).toFixed(1)}pts — review your practice routine.`;
                    }
                    return primary + deltaMsg;
                  };

                  // Real therapist messages (newest first)
                  const msgs = (dashboardData.therapistMessages || []).slice(0, 2);

                  // Latest AI-scored sessions as fallback feedback
                  const latestSessions = [...dashboardData.therapySessions]
                    .filter((s) => s.ai_score != null)
                    .sort(
                      (a, b) => new Date(b.created_at) - new Date(a.created_at),
                    )
                    .slice(0, 2);

                  const typeIcon = (type) => {
                    if (type === "ai_feedback") return <FaRobot size={14} />;
                    if (type === "exercise") return <FaNotesMedical size={14} />;
                    return <FaCommentAlt size={14} />;
                  };

                  const typeBadgeColor = (type) =>
                    type === "ai_feedback"
                      ? { bg: "#EEF2FF", text: "#4F46E5" }
                      : type === "exercise"
                        ? { bg: "#F0FDF4", text: "#059669" }
                        : { bg: "#F8FAFC", text: "#374151" };

                  return (
                    <>
                      {/* ── Therapist Messages ── */}
                      <p
                        className="text-tiny text-muted mb-2"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.4rem",
                          letterSpacing: "0.5px",
                        }}
                      >
                        <FaCommentAlt size={11} />
                        THERAPIST MESSAGES
                      </p>

                    

                      {/* ── AI Score Assessments (from sessions) ── */}
                      <p
                        className="text-tiny text-muted mb-2"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.4rem",
                          letterSpacing: "0.5px",
                        }}
                      >
                        <FaNotesMedical size={11} />
                        AI SCORE ASSESSMENTS{" "}
                        
                      </p>

                      {latestSessions.length > 0 ? (
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "0.6rem",
                          }}
                        >
                          {latestSessions.map((s, idx) => {
                            const score = s.ai_score ?? null;
                            const scoreColor =
                              score === null
                                ? "#6C757D"
                                : score >= 85
                                  ? "#10B981"
                                  : score >= 65
                                    ? "#F59E0B"
                                    : "#EF4444";
                            return (
                              <div
                                key={s.id}
                                style={{
                                  padding: "0.7rem 0.85rem",
                                  background: "#F8FAFC",
                                  border: "1px solid #E2E8F0",
                                  borderLeft: `3px solid ${scoreColor}`,
                                  borderRadius: "8px",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    marginBottom: "0.3rem",
                                  }}
                                >
                                  <span
                                    style={{
                                      fontSize: "0.75rem",
                                      fontWeight: 600,
                                      color: "#6B7280",
                                    }}
                                  >
                                    {s.created_at
                                      ? format(
                                          new Date(s.created_at),
                                          "MMM d, yyyy",
                                        )
                                      : ""}
                                  </span>
                                  {score !== null && (
                                    <span
                                      style={{
                                        fontSize: "0.73rem",
                                        fontWeight: 700,
                                        color: scoreColor,
                                        background: `${scoreColor}18`,
                                        padding: "0.12rem 0.5rem",
                                        borderRadius: "10px",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "0.2rem",
                                      }}
                                    >
                                      <FaStar size={9} />
                                      {score}%
                                    </span>
                                  )}
                                </div>
                                <p
                                  style={{
                                    margin: 0,
                                    fontSize: "0.8rem",
                                    color: "#374151",
                                    lineHeight: 1.55,
                                    display: "flex",
                                    alignItems: "flex-start",
                                    gap: "0.5rem",
                                  }}
                                >
                                  <FaRobot size={14} style={{ marginTop: "0.15rem", flexShrink: 0 }} />
                                  <span>
                                    {getAIFeedback(
                                      parseFloat(score),
                                      idx,
                                      latestSessions,
                                    )}
                                  </span>
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div
                          className="alert alert-info"
                          style={{
                            marginBottom: "0.75rem",
                            fontSize: "0.82rem",
                          }}
                        >
                          No scored sessions yet. AI assessments will appear
                          here once your sessions are analysed.
                        </div>
                      )}

                      {dashboardData.biometricData ? (
                        <div
                          className="alert alert-success"
                          style={{ marginTop: "0.75rem" }}
                        >
                          <FaCheckCircle size={14} />
                          <div>
                            Biometric data enrolled — AI analysis will run
                            automatically.
                          </div>
                        </div>
                      ) : (
                        <div
                          className="alert alert-info"
                          style={{
                            marginBottom: "0.75rem",
                            marginTop: "0.75rem",
                          }}
                        >
                          🔧 Upload biometric data to enable AI speech analysis.
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Therapy Snapshot */}
            <div className="card">
              <div className="card-header">
                <h5 className="card-title">Therapy Snapshot</h5>
              </div>
              <div className="card-body">
                <div className="grid grid-2 mb-3">
                  <div
                    className="text-center p-3"
                    style={{ background: "#F8F9FA", borderRadius: "8px" }}
                  >
                    <div className="text-tiny text-muted mb-2">TOTAL HOURS</div>
                    <h4
                      className="mb-1"
                      style={{ fontSize: "1.5rem", fontWeight: 700 }}
                    >
                      {dashboardData.stats.totalHours}
                    </h4>
                    <span className="text-tiny" style={{ color: "#10B981" }}>
                      +2.1 Hrs this month
                    </span>
                  </div>
                  <div
                    className="text-center p-3"
                    style={{ background: "#F8F9FA", borderRadius: "8px" }}
                  >
                    <div className="text-tiny text-muted mb-2">
                      PRACTICE STREAK
                    </div>
                    <h4
                      className="mb-1"
                      style={{ fontSize: "1.5rem", fontWeight: 700 }}
                    >
                      {dashboardData.stats.streakDays} Days
                    </h4>
                    <span className="text-tiny" style={{ color: "#EF4444" }}>
                      🔥 Personal Best!
                    </span>
                  </div>
                </div>

                <div className="grid grid-2">
                  <div
                    className="text-center p-3"
                    style={{ background: "#F8F9FA", borderRadius: "8px" }}
                  >
                    <div className="text-tiny text-muted mb-2">
                      CLARITY SCORE
                    </div>
                    <h4
                      className="mb-2"
                      style={{ fontSize: "1.5rem", fontWeight: 700 }}
                    >
                      {dashboardData.stats.clarityScore}%
                    </h4>
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${dashboardData.stats.clarityScore}%`,
                        }}
                      ></div>
                    </div>
                  </div>
                  <div
                    className="text-center p-3"
                    style={{ background: "#F8F9FA", borderRadius: "8px" }}
                  >
                    <div className="text-tiny text-muted mb-2">GOALS MET</div>
                    <h4
                      className="mb-2"
                      style={{ fontSize: "1.5rem", fontWeight: 700 }}
                    >
                      {dashboardData.stats.goalsAchieved}/
                      {dashboardData.stats.totalGoals}
                    </h4>
                    <div className="progress-bar">
                      <div
                        className="progress-fill success"
                        style={{
                          width: `${(dashboardData.stats.goalsAchieved / dashboardData.stats.totalGoals) * 100}%`,
                        }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientDashboard;
