import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { therapistAPI } from "../services/api";
import {
  FaUserMd,
  FaSignOutAlt,
  FaUsers,
  FaClipboardList,
  FaChartLine,
  FaCheckCircle,
  FaExclamationTriangle,
  FaPlay,
  FaMicrophone,
  FaVideo,
  FaTimes,
  FaSpinner,
  FaFilter,
  FaStar,
  FaCalendarAlt,
  FaClock,
  FaRobot,
  FaEdit,
  FaSave,
  FaDumbbell,
  FaBell,
} from "react-icons/fa";
import { format, parseISO, differenceInDays } from "date-fns";
import TherapistSidebar from "../components/layout/TherapistSidebar";
import SecurityBadge from "../components/SecurityBadge";
import "../styles/dashboard.css";

const TherapistDashboard = () => {
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    patients: [],
    allSessions: [],
    stats: {
      totalPatients: 0,
      newThisWeek: 0,
      totalSessions: 0,
      avgProgressScore: 0,
      improvement: 0,
      pendingReviews: 0,
    },
  });
  const [viewMode, setViewMode] = useState("weekly");
  const [selectedPatient, setSelectedPatient] = useState("");
  const [selectedProgressPatient, setSelectedProgressPatient] = useState(null);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [loadingPendingApprovals, setLoadingPendingApprovals] = useState(true);
  const [pendingActionLoading, setPendingActionLoading] = useState({});
  const [pendingRejectReason, setPendingRejectReason] = useState({});
  const [showPendingRejectBox, setShowPendingRejectBox] = useState({});
  const [instructions, setInstructions] = useState("");
  const [libraryExercises, setLibraryExercises] = useState([]);
  const [aiReviewNotification, setAiReviewNotification] = useState(null);
  // { patientName, userId, score, grade, color, feedback, suggestedExercise }
  const [editingSession, setEditingSession] = useState(null);
  // { id, notes, score }
  const [savingSession, setSavingSession] = useState(false);
  const [mediaModal, setMediaModal] = useState({
    open: false,
    session: null,
    patient: null,
    voiceUrl: null,
    videoUrl: null,
    voiceLoading: false,
    videoLoading: false,
    voiceError: null,
    videoError: null,
  });
  const voiceUrlRef = useRef(null);
  const videoUrlRef = useRef(null);

  const openMediaModal = async (session, patient) => {
    // Revoke previous URLs if any
    if (voiceUrlRef.current) URL.revokeObjectURL(voiceUrlRef.current);
    if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
    voiceUrlRef.current = null;
    videoUrlRef.current = null;

    setMediaModal({
      open: true,
      session,
      patient,
      voiceUrl: null,
      videoUrl: null,
      voiceLoading: true,
      videoLoading: true,
      voiceError: null,
      videoError: null,
    });

    // Fetch voice
    therapistAPI
      .getBiometricVoice(session.user_id)
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        voiceUrlRef.current = url;
        setMediaModal((prev) => ({
          ...prev,
          voiceUrl: url,
          voiceLoading: false,
        }));
      })
      .catch((err) => {
        const msg = err.response?.data?.message || "No voice recording found";
        setMediaModal((prev) => ({
          ...prev,
          voiceLoading: false,
          voiceError: msg,
        }));
      });

    // Fetch video
    therapistAPI
      .getBiometricVideo(session.user_id)
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        videoUrlRef.current = url;
        setMediaModal((prev) => ({
          ...prev,
          videoUrl: url,
          videoLoading: false,
        }));
      })
      .catch((err) => {
        const msg = err.response?.data?.message || "No video recording found";
        setMediaModal((prev) => ({
          ...prev,
          videoLoading: false,
          videoError: msg,
        }));
      });
  };

  const closeMediaModal = () => {
    if (voiceUrlRef.current) URL.revokeObjectURL(voiceUrlRef.current);
    if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
    voiceUrlRef.current = null;
    videoUrlRef.current = null;
    setMediaModal({
      open: false,
      session: null,
      patient: null,
      voiceUrl: null,
      videoUrl: null,
      voiceLoading: false,
      videoLoading: false,
      voiceError: null,
      videoError: null,
    });
  };

  useEffect(() => {
    fetchDashboardData();
    // Load exercises for AI suggestion
    therapistAPI
      .getExercises("")
      .then((r) => {
        const exercises = r.data || [];
        setLibraryExercises(exercises);
        console.log('🎯 [TherapistDashboard] Loaded exercises for AI suggestions:', exercises.length, exercises.slice(0, 3).map(e => e.name));
      })
      .catch((err) => {
        console.error('❌ [TherapistDashboard] Failed to load exercises:', err.message);
      });
  }, []);

  // Auto-refresh sessions every 30 s
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const sessionsResponse = await therapistAPI.getSessions();
        const allSessions = sessionsResponse.data?.sessions || [];
        setDashboardData((prev) => ({ ...prev, allSessions }));
      } catch (_) {}
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      console.log("🔄 Fetching therapist dashboard data...");

      // Fetch assigned patients from the therapist/patients endpoint
      let patients = [];
      try {
        const patientsResponse = await therapistAPI.getAllPatients();
        console.log("✅ Patients response:", patientsResponse);
        patients = patientsResponse.data?.patients || [];
        console.log("📊 Patients count:", patients.length);
      } catch (error) {
        console.error("❌ Could not fetch patients:", error.message);
      }

      // Fetch therapy sessions for assigned patients
      let allSessions = [];
      try {
        const sessionsResponse = await therapistAPI.getSessions();
        console.log("✅ Sessions response:", sessionsResponse);
        allSessions = sessionsResponse.data?.sessions || [];
        console.log("📊 Sessions count:", allSessions.length);
      } catch (error) {
        console.error("❌ Could not fetch sessions:", error.message);
      }

      // Calculate stats
      const totalPatients = patients.length;

      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const newThisWeek = patients.filter(
        (p) => new Date(p.created_at) >= sevenDaysAgo,
      ).length;

      const totalSessions = allSessions.length;

      const avgProgressScore =
        allSessions.length > 0
          ? allSessions.reduce(
              (sum, s) => sum + (parseFloat(s.ai_score) || 0),
              0,
            ) / allSessions.length
          : 0;

      const highScoreSessions = allSessions.filter(
        (s) => (parseFloat(s.ai_score) || 0) >= 85,
      ).length;
      const improvement =
        allSessions.length > 0
          ? (highScoreSessions / allSessions.length) * 100
          : 0;

      const pendingReviews = allSessions.filter((s) => {
        const sessionDate = new Date(s.created_at);
        return differenceInDays(new Date(), sessionDate) <= 7;
      }).length;

      setDashboardData({
        patients,
        allSessions,
        stats: {
          totalPatients,
          newThisWeek,
          totalSessions,
          avgProgressScore: Math.round(avgProgressScore),
          improvement: Math.round(improvement),
          pendingReviews,
        },
      });

      if (patients.length > 0) {
        setSelectedPatient(patients[0].full_name);
        setSelectedProgressPatient(patients[0].id);
      }

      // Fetch pending biometric approvals
      try {
        const pendingRes = await therapistAPI.getPendingApprovals();
        setPendingApprovals(pendingRes.data?.pending || []);
      } catch (e) {
        console.error("❌ Could not fetch pending approvals:", e.message);
      } finally {
        setLoadingPendingApprovals(false);
      }

      console.log("✅ Dashboard data loaded:", {
        totalPatients,
        newThisWeek,
        totalSessions,
      });
    } catch (error) {
      console.error("❌ Error fetching dashboard data:", error);
      console.error("Error details:", error.response || error.message);
    } finally {
      setLoading(false);
    }
  };

  const getPatientSessions = (patientId) => {
    return dashboardData.allSessions.filter((s) => s.user_id === patientId);
  };

  const getPatientAvgScore = (patientId) => {
    const sessions = getPatientSessions(patientId);
    if (sessions.length === 0) return 0;
    return Math.round(
      sessions.reduce((sum, s) => sum + (parseFloat(s.ai_score) || 0), 0) /
        sessions.length,
    );
  };

  const getPatientStatus = (patient) => {
    const sessions = getPatientSessions(patient.id);
    if (sessions.length === 0) return "NEW";

    const lastSession = sessions.sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at),
    )[0];

    const daysSinceLastSession = differenceInDays(
      new Date(),
      new Date(lastSession.created_at),
    );

    if (daysSinceLastSession <= 3) return "ACTIVE";
    if (daysSinceLastSession <= 7) return "REVIEW NEEDED";
    return "PAUSED";
  };

  const getLastSubmissionTime = (patient) => {
    const sessions = getPatientSessions(patient.id);
    if (sessions.length === 0) return "No sessions";

    const lastSession = sessions.sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at),
    )[0];

    const daysSince = differenceInDays(
      new Date(),
      new Date(lastSession.created_at),
    );

    if (daysSince === 0) return "Today";
    if (daysSince === 1) return "Yesterday";
    if (daysSince < 7) return `${daysSince}d ago`;
    return format(new Date(lastSession.created_at), "MMM dd");
  };

  const getRiskLevel = (patient) => {
    const avgScore = getPatientAvgScore(patient.id);
    if (avgScore >= 85) return "low";
    if (avgScore >= 70) return "medium";
    return "high";
  };

  const getStatusBadge = (status) => {
    const styles = {
      ACTIVE: { background: "#D1FAE5", color: "#065F46", text: "ACTIVE" },
      "REVIEW NEEDED": {
        background: "#FEF3C7",
        color: "#78350F",
        text: "REVIEW NEEDED",
      },
      PAUSED: { background: "#E5E7EB", color: "#1F2937", text: "PAUSED" },
      NEW: { background: "#DBEAFE", color: "#1E3A8A", text: "NEW" },
    };
    const style = styles[status] || styles["NEW"];

    return (
      <span
        style={{
          padding: "0.25rem 0.75rem",
          borderRadius: "12px",
          fontSize: "0.75rem",
          fontWeight: "600",
          background: style.background,
          color: style.color,
        }}
      >
        {style.text}
      </span>
    );
  };

  const getRiskBadge = (level) => {
    const styles = {
      low: { color: "#10B981", text: "● Low Risk" },
      medium: { color: "#F59E0B", text: "● Medium Risk" },
      high: { color: "#EF4444", text: "● High Risk" },
    };
    const style = styles[level] || styles["low"];

    return (
      <span
        style={{ color: style.color, fontSize: "0.875rem", fontWeight: "500" }}
      >
        {style.text}
      </span>
    );
  };

  const buildAIFeedback = (score) => {
    if (score >= 98)
      return "Nearly flawless — exceptional control across all speech parameters.";
    if (score >= 92)
      return "Outstanding result. Clarity, rhythm, and articulation are all excellent.";
    if (score >= 85)
      return "Very strong performance. Near-perfect execution with minor refinements possible.";
    if (score >= 78)
      return "Good session. Articulation is clear and fluency is on target.";
    if (score >= 72)
      return "Above average. Consistency is building — keep up the daily practice.";
    if (score >= 65)
      return "Satisfactory progress. Focus on slowing down and emphasising target sounds.";
    if (score >= 55)
      return "Moderate performance. Review the assigned exercises and try again tomorrow.";
    if (score >= 45)
      return "Below target. Some sounds need targeted drill work.";
    if (score >= 30)
      return "Significant difficulty detected. Revisit foundational breathing exercises.";
    return "Critical attention needed — please discuss a revised plan with the patient.";
  };

  const suggestExercise = (score, exercises) => {
    console.log('🤖 [AI] Suggesting exercise for score:', score, 'from', exercises.length, 'exercises');
    if (!exercises.length) {
      console.warn('⚠️ [AI] No exercises available for suggestion');
      return null;
    }
    let suggested;
    if (score >= 85) {
      suggested = exercises.find((e) =>
          /advanced|fluency|dual|description/i.test(e.name + e.category),
        ) || exercises[exercises.length - 1];
    } else if (score >= 65) {
      suggested = exercises.find((e) =>
          /articulation|phoneme|reading/i.test(e.name + e.category),
        ) || exercises[Math.floor(exercises.length / 2)];
    } else {
      suggested = exercises.find((e) =>
        /breath|basic|vowel|warm/i.test(e.name + e.category),
      ) || exercises[0];
    }
    console.log('🎯 [AI] Suggested exercise:', suggested?.name, 'id:', suggested?.id);
    return suggested;
  };

  const handlePendingApproval = async (userId, action) => {
    console.log('🔵 [Approval] Starting approval process for user:', userId, 'action:', action);
    setPendingActionLoading((prev) => ({ ...prev, [userId]: true }));
    try {
      const reason = pendingRejectReason[userId] || "";
      const item = pendingApprovals.find((p) => p.user_id === userId);
      console.log('📋 [Approval] Patient item:', item);
      await therapistAPI.updateApproval(userId, action, reason);
      // Remove from list immediately
      setPendingApprovals((prev) => prev.filter((p) => p.user_id !== userId));
      setShowPendingRejectBox((prev) => ({ ...prev, [userId]: false }));

      if (action === "approved") {
        console.log('✅ [Approval] Approved - starting AI processing for user:', userId);
        // ── Whisper AI scoring → NO fallback, show real errors ──
        let aiScore, grade, color, feedback, sessionId;
        let whisperIssues = [];
        let whisperTranscript = null;

        try {
          // Call real Whisper processing endpoint
          console.log('🎯 [AI] Calling Whisper endpoint for user:', userId);
          const processResult = await therapistAPI.processRecording(userId);
          console.log('📊 [AI] Whisper response:', processResult);
          const d = processResult?.data || {};
          
          if (!d.score && d.score !== 0) {
            throw new Error('Whisper returned no score - check backend logs');
          }
          
          aiScore = d.score;
          grade = d.grade || "Good";
          whisperIssues = d.issues || [];
          whisperTranscript = d.transcript || null;
          sessionId = d.session_id || null;
          color =
            aiScore >= 85 ? "#10B981" : aiScore >= 65 ? "#F59E0B" : "#EF4444";
          // Build feedback from real Whisper signals
          const issueStr = whisperIssues.length
            ? ` Key findings: ${whisperIssues.join("; ")}.`
            : "";
          feedback = `Transcript: "${whisperTranscript}". Text accuracy: ${d.text_accuracy ?? "—"}%. Speech ratio: ${d.speech_ratio ?? "—"}%. Pitch stability: ${d.pitch_stability ?? "—"}%.${issueStr}`;
          console.log(
            `✅ [AI] Whisper score for patient ${userId}: ${aiScore}% — "${whisperTranscript}"`,
          );
          console.log('📊 [AI] Breakdown:', {
            text_accuracy: d.text_accuracy,
            speech_ratio: d.speech_ratio,
            pitch_stability: d.pitch_stability,
            target_phrase: d.target_phrase
          });
        } catch (whisperErr) {
          console.error(
            "❌ [AI] Whisper processing FAILED:",
            whisperErr.message,
            whisperErr.response?.data
          );
          // Show error to user instead of fake score
          alert(
            `AI Processing Error: ${whisperErr.response?.data?.message || whisperErr.message}\n\nPlease check:\n1. Backend server is running\n2. Python dependencies are installed\n3. ffmpeg is in PATH\n\nThe recording was approved but AI scoring failed.`
          );
          return; // Don't create session with fake score
        }

        const exSuggestion = suggestExercise(aiScore, libraryExercises);

        // Create a new session with AI score
        try {
          const sessionNote = `[AI Analysis] Voice recording approved and processed. Score: ${aiScore.toFixed(1)}%. ${feedback}${
            exSuggestion ? ` Suggested exercise: "${exSuggestion.name}".` : ""
          }`;
          const created = await therapistAPI.createSession({
            user_id: userId,
            ai_score: aiScore,
            therapist_notes: sessionNote,
          });
          // Optimistically add new session to state
          const newSession = created?.data?.session || {
            id: Date.now(),
            user_id: userId,
            ai_score: aiScore,
            therapist_notes: sessionNote,
            created_at: new Date().toISOString(),
          };
          setDashboardData((prev) => ({
            ...prev,
            allSessions: [newSession, ...prev.allSessions],
          }));

          // Save AI recommendation to localStorage for ExerciseLibrary
          if (exSuggestion) {
            const pending = JSON.parse(
              localStorage.getItem("ai_exercise_queue") || "[]",
            );
            const already = pending.find(
              (p) => p.exerciseId === exSuggestion.id && p.userId === userId,
            );
            if (!already) {
              const newItem = {
                exerciseId: exSuggestion.id,
                exerciseName: exSuggestion.name,
                category: exSuggestion.category,
                userId,
                patientName: item?.patient_name || "Patient",
                score: aiScore,
                grade,
                feedback,
                createdAt: new Date().toISOString(),
              };
              pending.unshift(newItem);
              localStorage.setItem(
                "ai_exercise_queue",
                JSON.stringify(pending.slice(0, 20)),
              );
              console.log("📋 [TherapistDashboard] Added AI exercise recommendation to queue:", newItem);
              console.log("📋 [TherapistDashboard] Total in queue now:", pending.length);
            } else {
              console.log("📋 [TherapistDashboard] Exercise already in queue, skipping:", exSuggestion.name);
            }
          } else {
            console.log("⚠️ [TherapistDashboard] No exercise suggested by AI for this score:", aiScore);
          }
        } catch (createErr) {
          console.warn("Could not create AI session:", createErr.message);
        }

        // Show notification
        setAiReviewNotification({
          patientName: item?.patient_name || "Patient",
          userId,
          score: aiScore,
          grade,
          color,
          feedback,
          transcript: whisperTranscript,
          suggestedExercise: exSuggestion,
        });
      }
    } catch (e) {
      alert("Failed: " + (e.response?.data?.message || e.message));
    } finally {
      setPendingActionLoading((prev) => ({ ...prev, [userId]: false }));
    }
  };

  const handleSaveSession = async () => {
    if (!editingSession) return;
    setSavingSession(true);
    try {
      await therapistAPI.updateSession(editingSession.id, {
        therapist_notes: editingSession.notes,
        ai_score: parseFloat(editingSession.score),
      });
      setDashboardData((prev) => ({
        ...prev,
        allSessions: prev.allSessions.map((s) =>
          s.id === editingSession.id
            ? {
                ...s,
                therapist_notes: editingSession.notes,
                ai_score: editingSession.score,
              }
            : s,
        ),
      }));
      setEditingSession(null);
    } catch (e) {
      alert("Save failed: " + (e.response?.data?.message || e.message));
    } finally {
      setSavingSession(false);
    }
  };

  const handleSendInstructions = () => {
    if (!selectedPatient || !instructions.trim()) {
      alert("Please select a patient and enter instructions");
      return;
    }

    alert(`Instructions sent to ${selectedPatient}:\n\n${instructions}`);
    setInstructions("");
  };

  const handleLogout = () => {
    logout();
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <TherapistSidebar />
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
      <TherapistSidebar />
      <div className="dashboard-main">
        {/* Header */}
        <div className="dashboard-header">
          <div className="header-left">
            <h1>Therapist Dashboard</h1>
            <p className="header-welcome">
              <span
                style={{
                  display: "inline-flex",
                  gap: "0.4rem",
                  alignItems: "center",
                  flexWrap: "wrap",
                }}
              >
                <SecurityBadge type="jwt" />
                <SecurityBadge type="encrypted" />
                <SecurityBadge type="rbac" />
              </span>
            </p>
          </div>
          <div className="header-right">
            <div className="user-profile">
              <div className="user-avatar">
                {user?.full_name?.charAt(0) || "T"}
              </div>
              <div className="user-info">
                <div className="user-name">
                  {user?.full_name || "Therapist"}
                </div>
                <div className="user-role">Therapist</div>
              </div>
            </div>
            {/* <button
              className="icon-button"
              onClick={handleLogout}
              title="Logout"
            >
              <FaSignOutAlt size={18} color="#6C757D" />
            </button> */}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-4">
          <div className="stat-card">
            <div
              className="stat-icon"
              style={{ background: "#EFF6FF", color: "#1D4ED8" }}
            >
              <FaUsers size={24} />
            </div>
            <h3 className="stat-value">{dashboardData.stats.totalPatients}</h3>
            <p className="stat-label">Total Patients</p>
            <span className="stat-change" style={{ color: "#10B981" }}>
              +{dashboardData.stats.newThisWeek} this week
            </span>
          </div>

          <div className="stat-card">
            <div
              className="stat-icon"
              style={{ background: "#FEF3C7", color: "#D97706" }}
            >
              <FaClipboardList size={24} />
            </div>
            <h3 className="stat-value">{dashboardData.stats.pendingReviews}</h3>
            <p className="stat-label">Pending Reviews</p>
            <span style={{ fontSize: "0.75rem", color: "#6B7280" }}>
              Sessions from last 7 days
            </span>
          </div>

          <div className="stat-card">
            <div
              className="stat-icon"
              style={{ background: "#D1FAE5", color: "#059669" }}
            >
              <FaChartLine size={24} />
            </div>
            <h3 className="stat-value">
              {dashboardData.stats.avgProgressScore}%
            </h3>
            <p className="stat-label">Avg. Progress Score</p>
            <span className="stat-change" style={{ color: "#10B981" }}>
              {dashboardData.stats.improvement}% high performers
            </span>
          </div>

          <div className="stat-card" style={{ background: "#F9FAFB" }}>
            {(() => {
              const score = dashboardData.stats.avgProgressScore || 0;
              const aiStatus =
                score >= 80
                  ? {
                      label: "Optimal",
                      color: "#10B981",
                      bg: "#D1FAE5",
                      icon: "✓",
                    }
                  : score >= 65
                    ? {
                        label: "Good",
                        color: "#D97706",
                        bg: "#FEF3C7",
                        icon: "~",
                      }
                    : {
                        label: "Needs Attention",
                        color: "#EF4444",
                        bg: "#FEE2E2",
                        icon: "!",
                      };
              return (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    height: "100%",
                    flexDirection: "column",
                    gap: "0.5rem",
                  }}
                >
                  <div
                    style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "50%",
                      background: aiStatus.bg,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "1.25rem",
                      fontWeight: "700",
                      color: aiStatus.color,
                    }}
                  >
                    {aiStatus.icon}
                  </div>
                  <span
                    style={{
                      fontWeight: "700",
                      color: aiStatus.color,
                      fontSize: "1.05rem",
                    }}
                  >
                    {aiStatus.label}
                  </span>
                  <span
                    style={{
                      fontSize: "0.8rem",
                      color: "#374151",
                      fontWeight: "600",
                    }}
                  >
                    AI Confidence: {score}%
                  </span>
                  <span style={{ fontSize: "0.7rem", color: "#6B7280" }}>
                    System Status
                  </span>
                </div>
              );
            })()}
          </div>
        </div>

        <div className="grid grid-2" style={{ marginTop: "2rem", gap: "2rem" }}>
          {/* Left Column - Patient Management */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "2rem",
              minWidth: 0,
            }}
          >
            {/* Patient Management Table */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Patient Management</h2>
                <button
                  className="btn-primary"
                  style={{
                    padding: "0.5rem 1rem",
                    fontSize: "0.875rem",
                  }}
                >
                  View All Patients
                </button>
              </div>
              <div className="card-body" style={{ padding: "0" }}>
                <div className="table-container" style={{ overflowX: "auto" }}>
                  <table
                    className="data-table"
                    style={{ minWidth: "860px", tableLayout: "fixed" }}
                  >
                    <colgroup>
                      <col style={{ width: "180px" }} />
                      <col style={{ width: "200px" }} />
                      <col style={{ width: "90px" }} />
                      <col style={{ width: "80px" }} />
                      <col style={{ width: "90px" }} />
                      <col style={{ width: "140px" }} />
                      <col style={{ width: "80px" }} />
                    </colgroup>
                    <thead>
                      <tr>
                        <th
                          style={{
                            whiteSpace: "nowrap",
                            padding: "0.85rem 1rem",
                          }}
                        >
                          PATIENT NAME
                        </th>
                        <th
                          style={{
                            whiteSpace: "nowrap",
                            padding: "0.85rem 1rem",
                          }}
                        >
                          EMAIL
                        </th>
                        <th
                          style={{
                            whiteSpace: "nowrap",
                            padding: "0.85rem 0.75rem",
                          }}
                        >
                          STATUS
                        </th>
                        <th
                          style={{
                            whiteSpace: "nowrap",
                            padding: "0.85rem 0.75rem",
                          }}
                        >
                          SESSIONS
                        </th>
                        <th
                          style={{
                            whiteSpace: "nowrap",
                            padding: "0.85rem 0.75rem",
                          }}
                        >
                          AVG SCORE
                        </th>
                        <th
                          style={{
                            whiteSpace: "nowrap",
                            padding: "0.85rem 1rem",
                          }}
                        >
                          LAST ACTIVE
                        </th>
                        <th
                          style={{
                            whiteSpace: "nowrap",
                            padding: "0.85rem 0.75rem",
                          }}
                        >
                          RISK
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {dashboardData.patients.map((patient) => {
                        const sessions = getPatientSessions(patient.id);
                        const avgScore = getPatientAvgScore(patient.id);
                        const scoreColor =
                          avgScore >= 85
                            ? "#10B981"
                            : avgScore >= 65
                              ? "#F59E0B"
                              : "#EF4444";
                        return (
                          <tr key={patient.id}>
                            <td>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "0.75rem",
                                }}
                              >
                                <div
                                  className="user-avatar"
                                  style={{
                                    width: "32px",
                                    height: "32px",
                                    fontSize: "0.875rem",
                                  }}
                                >
                                  {patient.full_name?.charAt(0) || "P"}
                                </div>
                                <span style={{ fontWeight: "500" }}>
                                  {patient.full_name}
                                </span>
                              </div>
                            </td>
                            <td
                              style={{
                                color: "#6B7280",
                                fontSize: "0.82rem",
                                maxWidth: "200px",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                              title={patient.email}
                            >
                              {patient.email}
                            </td>
                            <td>{getStatusBadge(getPatientStatus(patient))}</td>
                            <td style={{ color: "#374151", fontWeight: 600 }}>
                              {sessions.length}
                            </td>
                            <td>
                              {sessions.length > 0 ? (
                                <span
                                  style={{ color: scoreColor, fontWeight: 700 }}
                                >
                                  {avgScore}%
                                </span>
                              ) : (
                                <span style={{ color: "#9CA3AF" }}>—</span>
                              )}
                            </td>
                            <td style={{ color: "#6B7280" }}>
                              {getLastSubmissionTime(patient)}
                            </td>
                            <td>{getRiskBadge(getRiskLevel(patient))}</td>
                          </tr>
                        );
                      })}
                      {dashboardData.patients.length === 0 && (
                        <tr>
                          <td
                            colSpan="7"
                            style={{
                              textAlign: "center",
                              padding: "3rem",
                              color: "#9CA3AF",
                            }}
                          >
                            No patients assigned yet. Ask your admin to assign
                            patients.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "2rem",
              minWidth: 0,
            }}
          >
            {/* ── Pending Biometric Approvals ── */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <FaClock
                    size={15}
                    color="#D97706"
                    style={{ marginRight: 6 }}
                  />
                  Pending Biometric Approvals
                </h2>
                {pendingApprovals.length > 0 && (
                  <span
                    style={{
                      padding: "0.2rem 0.75rem",
                      background: "#FEF3C7",
                      color: "#92400E",
                      border: "1px solid #FCD34D",
                      borderRadius: "999px",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                    }}
                  >
                    {pendingApprovals.length} pending
                  </span>
                )}
              </div>
              <div className="card-body">
                {loadingPendingApprovals ? (
                  <div
                    style={{
                      textAlign: "center",
                      padding: "2rem",
                      color: "#9CA3AF",
                      fontSize: "0.875rem",
                    }}
                  >
                    Loading…
                  </div>
                ) : pendingApprovals.length === 0 ? (
                  <div
                    style={{
                      textAlign: "center",
                      padding: "1.75rem",
                      background: "#F0FDF4",
                      borderRadius: "8px",
                      border: "1px dashed #6EE7B7",
                    }}
                  >
                    <FaCheckCircle
                      color="#10B981"
                      size={22}
                      style={{ marginBottom: "0.5rem" }}
                    />
                    <p
                      style={{
                        color: "#065F46",
                        fontWeight: 600,
                        margin: "0 0 0.2rem",
                        fontSize: "0.9rem",
                      }}
                    >
                      All clear — no pending approvals
                    </p>
                    <p
                      style={{
                        color: "#059669",
                        fontSize: "0.8rem",
                        margin: 0,
                      }}
                    >
                      New submissions will appear here
                    </p>
                  </div>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.875rem",
                    }}
                  >
                    {pendingApprovals.map((item) => (
                      <div
                        key={item.user_id}
                        style={{
                          background: "#FFFBEB",
                          border: "1px solid #FCD34D",
                          borderRadius: "10px",
                          padding: "1rem",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            flexWrap: "wrap",
                            gap: "0.5rem",
                          }}
                        >
                          <div>
                            <p
                              style={{
                                margin: 0,
                                fontWeight: 700,
                                fontSize: "0.9rem",
                                color: "#1F2937",
                              }}
                            >
                              {item.patient_name}
                            </p>
                            <p
                              style={{
                                margin: "0.1rem 0 0.5rem",
                                fontSize: "0.78rem",
                                color: "#6B7280",
                              }}
                            >
                              {item.patient_email}
                            </p>
                            <div
                              style={{
                                display: "flex",
                                gap: "0.4rem",
                                flexWrap: "wrap",
                              }}
                            >
                              {item.has_voice && (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                    fontSize: "0.72rem",
                                    fontWeight: 600,
                                    background: "#EFF6FF",
                                    color: "#1D4ED8",
                                    border: "1px solid #BFDBFE",
                                    borderRadius: "999px",
                                    padding: "0.15rem 0.5rem",
                                  }}
                                >
                                  <FaMicrophone size={9} /> Voice
                                </span>
                              )}
                              {item.has_video && (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                    fontSize: "0.72rem",
                                    fontWeight: 600,
                                    background: "#F5F3FF",
                                    color: "#6D28D9",
                                    border: "1px solid #DDD6FE",
                                    borderRadius: "999px",
                                    padding: "0.15rem 0.5rem",
                                  }}
                                >
                                  <FaVideo size={9} /> Video
                                </span>
                              )}
                              {item.uploaded_at && (
                                <span
                                  style={{
                                    fontSize: "0.72rem",
                                    color: "#9CA3AF",
                                  }}
                                >
                                  {format(
                                    new Date(item.uploaded_at),
                                    "MMM d, yyyy",
                                  )}
                                </span>
                              )}
                            </div>
                          </div>
                          <div
                            style={{
                              display: "flex",
                              gap: "0.4rem",
                              flexWrap: "wrap",
                            }}
                          >
                            {(item.has_voice || item.has_video) && (
                              <button
                                onClick={() =>
                                  openMediaModal(
                                    {
                                      user_id: item.user_id,
                                      ai_score: null,
                                      created_at: item.uploaded_at,
                                    },
                                    {
                                      full_name: item.patient_name,
                                      email: item.patient_email,
                                    },
                                  )
                                }
                                style={{
                                  background: "#EFF6FF",
                                  color: "#1D4ED8",
                                  border: "1px solid #BFDBFE",
                                  borderRadius: "7px",
                                  padding: "0.45rem 0.875rem",
                                  fontWeight: 600,
                                  fontSize: "0.8rem",
                                  cursor: "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "0.35rem",
                                }}
                              >
                                <FaPlay size={10} /> View Recording
                              </button>
                            )}
                            <button
                              onClick={() =>
                                handlePendingApproval(item.user_id, "approved")
                              }
                              disabled={pendingActionLoading[item.user_id]}
                              style={{
                                background: pendingActionLoading[item.user_id]
                                  ? "#6B7280"
                                  : "#10B981",
                                color: "#fff",
                                border: "none",
                                borderRadius: "7px",
                                padding: "0.45rem 0.875rem",
                                fontWeight: 600,
                                fontSize: "0.8rem",
                                cursor: pendingActionLoading[item.user_id]
                                  ? "not-allowed"
                                  : "pointer",
                                display: "flex",
                                alignItems: "center",
                                gap: "0.35rem",
                                minWidth: "185px",
                                justifyContent: "center",
                              }}
                            >
                              {pendingActionLoading[item.user_id] ? (
                                <>
                                  <span
                                    style={{
                                      display: "inline-block",
                                      width: "11px",
                                      height: "11px",
                                      border: "2px solid #fff",
                                      borderTopColor: "transparent",
                                      borderRadius: "50%",
                                      animation: "spin 0.7s linear infinite",
                                    }}
                                  />
                                  Processing AI...
                                </>
                              ) : (
                                <>
                                  <FaCheckCircle size={11} /> Approve
                                </>
                              )}
                            </button>
                            <button
                              onClick={() =>
                                setShowPendingRejectBox((prev) => ({
                                  ...prev,
                                  [item.user_id]: !prev[item.user_id],
                                }))
                              }
                              disabled={pendingActionLoading[item.user_id]}
                              style={{
                                background: "none",
                                color: "#DC2626",
                                border: "1px solid #DC2626",
                                borderRadius: "7px",
                                padding: "0.45rem 0.875rem",
                                fontWeight: 600,
                                fontSize: "0.8rem",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                gap: "0.35rem",
                              }}
                            >
                              <FaTimes size={11} /> Reject
                            </button>
                          </div>
                        </div>
                        {showPendingRejectBox[item.user_id] && (
                          <div
                            style={{
                              marginTop: "0.65rem",
                              display: "flex",
                              gap: "0.4rem",
                            }}
                          >
                            <input
                              type="text"
                              placeholder="Reason for rejection (optional)"
                              value={pendingRejectReason[item.user_id] || ""}
                              onChange={(e) =>
                                setPendingRejectReason((prev) => ({
                                  ...prev,
                                  [item.user_id]: e.target.value,
                                }))
                              }
                              style={{
                                flex: 1,
                                border: "1px solid #FCA5A5",
                                borderRadius: "6px",
                                padding: "0.45rem 0.65rem",
                                fontSize: "0.8rem",
                                outline: "none",
                                background: "#fff",
                              }}
                            />
                            <button
                              onClick={() =>
                                handlePendingApproval(item.user_id, "rejected")
                              }
                              disabled={pendingActionLoading[item.user_id]}
                              style={{
                                background: "#DC2626",
                                color: "#fff",
                                border: "none",
                                borderRadius: "6px",
                                padding: "0.45rem 0.875rem",
                                fontWeight: 600,
                                fontSize: "0.8rem",
                                cursor: "pointer",
                              }}
                            >
                              Confirm
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Patient Progress Monitoring - Full Width */}
        <div style={{ marginTop: "2rem" }}>
          {/* Patient Progress Monitoring */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Patient Progress Monitoring</h2>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                }}
              >
                <FaFilter size={12} color="#6B7280" />
                <select
                  value={selectedProgressPatient || ""}
                  onChange={(e) =>
                    setSelectedProgressPatient(parseInt(e.target.value))
                  }
                  style={{
                    padding: "0.4rem 0.75rem",
                    border: "1px solid #D1D5DB",
                    borderRadius: "8px",
                    fontSize: "0.875rem",
                    color: "#1F2937",
                    background: "#fff",
                    cursor: "pointer",
                    outline: "none",
                  }}
                >
                  {dashboardData.patients.length === 0 && (
                    <option value="">No patients assigned</option>
                  )}
                  {dashboardData.patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="card-body">
              {(() => {
                if (dashboardData.patients.length === 0) {
                  return (
                    <div
                      style={{
                        textAlign: "center",
                        padding: "3rem",
                        color: "#9CA3AF",
                      }}
                    >
                      No patients assigned yet.
                    </div>
                  );
                }

                const patient =
                  dashboardData.patients.find(
                    (p) => p.id === selectedProgressPatient,
                  ) || dashboardData.patients[0];

                const patientSessions = dashboardData.allSessions
                  .filter((s) => s.user_id === patient.id)
                  .sort(
                    (a, b) => new Date(b.created_at) - new Date(a.created_at),
                  );

                const scoredSessions = patientSessions.filter(
                  (s) => s.ai_score !== null && s.ai_score !== undefined,
                );
                const avgScore =
                  scoredSessions.length > 0
                    ? Math.round(
                        scoredSessions.reduce(
                          (sum, s) => sum + parseFloat(s.ai_score || 0),
                          0,
                        ) / scoredSessions.length,
                      )
                    : 0;
                const goalsHit = scoredSessions.filter(
                  (s) => parseFloat(s.ai_score) >= 85,
                ).length;
                const trend =
                  scoredSessions.length >= 2
                    ? parseFloat(scoredSessions[0].ai_score) -
                      parseFloat(
                        scoredSessions[scoredSessions.length - 1].ai_score,
                      )
                    : 0;
                const trendColor =
                  trend > 0 ? "#10B981" : trend < 0 ? "#EF4444" : "#6B7280";

                // Rich multi-signal AI feedback per session
                const getDetailedAIFeedback = (
                  session,
                  idxInSorted,
                  allSorted,
                ) => {
                  const score = parseFloat(session.ai_score);
                  // Previous session (older) is one index ahead in newest-first order
                  const prevSession = allSorted[idxInSorted + 1];
                  const prevScore = prevSession
                    ? parseFloat(prevSession.ai_score)
                    : null;
                  const delta = prevScore !== null ? score - prevScore : null;

                  // Volatility: std deviation of last 5 scored
                  const window = allSorted
                    .slice(idxInSorted, idxInSorted + 5)
                    .filter((s) => s.ai_score !== null);
                  const winScores = window.map((s) => parseFloat(s.ai_score));
                  const winAvg =
                    winScores.reduce((a, b) => a + b, 0) /
                    (winScores.length || 1);
                  const variance =
                    winScores.reduce((a, b) => a + (b - winAvg) ** 2, 0) /
                    (winScores.length || 1);
                  const stdDev = Math.sqrt(variance);
                  const isVolatile = stdDev > 10;

                  // Consecutive trend
                  const lastThree = allSorted
                    .slice(idxInSorted, idxInSorted + 3)
                    .filter((s) => s.ai_score !== null);
                  const isConsecutiveImproving =
                    lastThree.length === 3 &&
                    parseFloat(lastThree[0].ai_score) >
                      parseFloat(lastThree[1].ai_score) &&
                    parseFloat(lastThree[1].ai_score) >
                      parseFloat(lastThree[2].ai_score);
                  const isConsecutiveDeclining =
                    lastThree.length === 3 &&
                    parseFloat(lastThree[0].ai_score) <
                      parseFloat(lastThree[1].ai_score) &&
                    parseFloat(lastThree[1].ai_score) <
                      parseFloat(lastThree[2].ai_score);

                  // Primary clause: score range + sub-range differentiation
                  let primary = "";
                  if (score >= 95) {
                    primary =
                      "Near-perfect articulation and fluency. Phoneme accuracy is exceptional. Patient is operating at peak performance.";
                  } else if (score >= 90) {
                    primary =
                      "Outstanding clarity across all speech dimensions. Very strong breath support and consistent pacing observed.";
                  } else if (score >= 85) {
                    primary =
                      "Excellent session. Speech rate, clarity and fluency are all within optimal range. Minor refinement on diphthongs may further improve score.";
                  } else if (score >= 80) {
                    primary =
                      "Strong articulation with good phoneme accuracy. Occasional hesitation detected — targeted oral-motor exercises are recommended.";
                  } else if (score >= 75) {
                    primary =
                      "Good overall clarity. Some consonant cluster errors detected. Recommend continuous reading exercises focused on blends (sl, str, cr).";
                  } else if (score >= 70) {
                    primary =
                      "Adequate progress. Speech rate and clarity are acceptable but inconsistent. Focus on controlled breathing before speaking.";
                  } else if (score >= 65) {
                    primary =
                      "Moderate clarity with noticeable pause frequency. Encourage counting exercises to improve speech fluency and rhythm.";
                  } else if (score >= 55) {
                    primary =
                      "Below target. Persistent articulation errors detected. Prioritise slow, deliberate repetition exercises and vowel elongation drills.";
                  } else if (score >= 45) {
                    primary =
                      "Significant articulation difficulty. Consider reviewing baseline recordings. Fundamental phoneme drills (b, p, m) are strongly advised.";
                  } else {
                    primary =
                      "Critical attention needed. Speech clarity is severely reduced. Full re-evaluation of therapy plan recommended before next session.";
                  }

                  // Delta signal: compare to previous session
                  let deltaMsg = "";
                  if (delta !== null) {
                    if (delta >= 10)
                      deltaMsg = `Remarkable +${delta.toFixed(1)}pt jump from last session — reinforce current exercises.`;
                    else if (delta >= 5)
                      deltaMsg = `Improved by ${delta.toFixed(1)}pts vs last session — consistent practice is paying off.`;
                    else if (delta >= 1)
                      deltaMsg = `Slight improvement of ${delta.toFixed(1)}pt — maintain current routine.`;
                    else if (delta === 0)
                      deltaMsg = `Score unchanged from last session — consider introducing new stimulus material.`;
                    else if (delta >= -4)
                      deltaMsg = `Minor drop of ${Math.abs(delta).toFixed(1)}pt — likely fatigue; ensure adequate warm-up next session.`;
                    else if (delta >= -9)
                      deltaMsg = `Dropped ${Math.abs(delta).toFixed(1)}pts vs last session — identify external stressors and adjust session intensity.`;
                    else
                      deltaMsg = `Sharp drop of ${Math.abs(delta).toFixed(1)}pts — urgent review of recent exercises recommended.`;
                  }

                  // Trend signal
                  let trendMsg = "";
                  if (isConsecutiveImproving)
                    trendMsg =
                      "3 consecutive sessions of improvement — excellent trajectory.";
                  else if (isConsecutiveDeclining)
                    trendMsg =
                      "3 consecutive declining sessions — escalate to therapist review.";
                  else if (isVolatile)
                    trendMsg =
                      "High score variability detected — consider environmental and preparation factors.";

                  // Staleness signal — how old is this AI-processed session?
                  const daysSinceSession = differenceInDays(
                    new Date(),
                    new Date(session.created_at),
                  );
                  let stalenessMsg = "";
                  if (daysSinceSession > 60)
                    stalenessMsg = `⚠️ AI analysis is ${daysSinceSession} days old — new approved voice recordings have not yet been processed.`;
                  else if (daysSinceSession > 30)
                    stalenessMsg = `Analysis is ${daysSinceSession} days old — consider requesting updated voice recordings for re-scoring.`;
                  else if (daysSinceSession > 14)
                    stalenessMsg = `Processed ${daysSinceSession} days ago — monitor patient for new submissions.`;

                  return [primary, deltaMsg, trendMsg, stalenessMsg]
                    .filter(Boolean)
                    .join(" ");
                };

                // ── SVG line chart data (chronological: oldest → newest) ──────────
                const chartSessions = [...scoredSessions]
                  .sort(
                    (a, b) => new Date(a.created_at) - new Date(b.created_at),
                  )
                  .slice(-20); // last 20 scored sessions

                const renderSparklineChart = () => {
                  if (chartSessions.length < 2) return null;
                  const W = 100;
                  const H = 240;
                  const padX = 36;
                  const padY = 16;
                  const chartW = 500 - padX * 2;
                  const chartH = H - padY * 2;
                  const n = chartSessions.length;

                  const xPos = (i) => padX + (i / (n - 1)) * chartW;
                  const yPos = (score) =>
                    padY +
                    chartH -
                    (Math.min(Math.max(score, 0), 100) / 100) * chartH;

                  const points = chartSessions.map((s, i) => ({
                    x: xPos(i),
                    y: yPos(parseFloat(s.ai_score)),
                    score: parseFloat(s.ai_score),
                    date: s.created_at,
                  }));

                  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");
                  const areaPath =
                    `M${points[0].x},${H - padY} ` +
                    points.map((p) => `L${p.x},${p.y}`).join(" ") +
                    ` L${points[n - 1].x},${H - padY} Z`;

                  // colour based on last vs first
                  const overallTrend = points[n - 1].score - points[0].score;
                  const lineColor = overallTrend >= 0 ? "#0066FF" : "#EF4444";
                  const areaColor = overallTrend >= 0 ? "#0066FF" : "#EF4444";

                  // Y-axis labels
                  const yLabels = [0, 25, 50, 65, 75, 85, 100];

                  return (
                    <div>
                      <p
                        style={{
                          fontSize: "0.7rem",
                          fontWeight: 700,
                          color: "#6B7280",
                          textTransform: "uppercase",
                          letterSpacing: "0.5px",
                          marginBottom: "0.6rem",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.4rem",
                        }}
                      >
                        <FaChartLine size={10} color="#0066FF" />
                        AI SCORE PROGRESSION — LAST {chartSessions.length}{" "}
                        SCORED SESSIONS
                      </p>
                      <div
                        style={{
                          background: "#F8FAFC",
                          borderRadius: "10px",
                          border: "1px solid #E2E8F0",
                          padding: "0.75rem 0.5rem 0.5rem",
                          overflow: "hidden",
                        }}
                      >
                        <svg
                          viewBox={`0 0 500 ${H}`}
                          style={{
                            width: "100%",
                            height: 240,
                            display: "block",
                          }}
                          preserveAspectRatio="none"
                        >
                          {/* Grid lines + y labels */}
                          {yLabels.map((val) => {
                            const y = yPos(val);
                            const isThreshold = val === 85 || val === 65;
                            return (
                              <g key={val}>
                                <line
                                  x1={padX}
                                  y1={y}
                                  x2={500 - padX}
                                  y2={y}
                                  stroke={
                                    isThreshold
                                      ? val === 85
                                        ? "#10B98140"
                                        : "#F59E0B40"
                                      : "#E5E7EB"
                                  }
                                  strokeWidth={isThreshold ? 1.5 : 1}
                                  strokeDasharray={isThreshold ? "4 3" : "none"}
                                />
                                <text
                                  x={padX - 4}
                                  y={y + 4}
                                  textAnchor="end"
                                  fontSize="9"
                                  fill={
                                    isThreshold
                                      ? val === 85
                                        ? "#10B981"
                                        : "#F59E0B"
                                      : "#9CA3AF"
                                  }
                                  fontWeight={isThreshold ? "700" : "400"}
                                >
                                  {val}
                                </text>
                              </g>
                            );
                          })}

                          {/* Threshold labels */}
                          <text
                            x={500 - padX + 2}
                            y={yPos(85) + 4}
                            fontSize="8"
                            fill="#10B981"
                            fontWeight="700"
                          >
                            Goal
                          </text>
                          <text
                            x={500 - padX + 2}
                            y={yPos(65) + 4}
                            fontSize="8"
                            fill="#F59E0B"
                            fontWeight="700"
                          >
                            Min
                          </text>

                          {/* Area fill */}
                          <path
                            d={areaPath}
                            fill={areaColor}
                            fillOpacity={0.08}
                          />

                          {/* Line */}
                          <polyline
                            points={polyline}
                            fill="none"
                            stroke={lineColor}
                            strokeWidth="2.5"
                            strokeLinejoin="round"
                            strokeLinecap="round"
                          />

                          {/* Dots + score labels */}
                          {points.map((p, i) => {
                            const dotColor =
                              p.score >= 85
                                ? "#10B981"
                                : p.score >= 65
                                  ? "#F59E0B"
                                  : "#EF4444";
                            const isLast = i === points.length - 1;
                            const isFirst = i === 0;
                            const showLabel =
                              isLast || isFirst || points.length <= 8;
                            return (
                              <g key={i}>
                                <circle
                                  cx={p.x}
                                  cy={p.y}
                                  r={isLast ? 5 : 3.5}
                                  fill={dotColor}
                                  stroke="#fff"
                                  strokeWidth="1.5"
                                />
                                {showLabel && (
                                  <text
                                    x={p.x}
                                    y={p.y - 7}
                                    textAnchor="middle"
                                    fontSize="9"
                                    fontWeight="700"
                                    fill={dotColor}
                                  >
                                    {p.score.toFixed(0)}
                                  </text>
                                )}
                              </g>
                            );
                          })}

                          {/* X-axis: first and last date */}
                          <text
                            x={padX}
                            y={H - 2}
                            textAnchor="middle"
                            fontSize="8.5"
                            fill="#9CA3AF"
                          >
                            {format(
                              new Date(chartSessions[0].created_at),
                              "MMM d",
                            )}
                          </text>
                          <text
                            x={500 - padX}
                            y={H - 2}
                            textAnchor="middle"
                            fontSize="8.5"
                            fill="#9CA3AF"
                          >
                            {format(
                              new Date(
                                chartSessions[chartSessions.length - 1]
                                  .created_at,
                              ),
                              "MMM d",
                            )}
                          </text>
                        </svg>

                        {/* Legend */}
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "center",
                            gap: "1.25rem",
                            marginTop: "0.4rem",
                            paddingTop: "0.4rem",
                            borderTop: "1px solid #E2E8F0",
                          }}
                        >
                          {[
                            { color: "#10B981", label: "Excellent (≥85%)" },
                            { color: "#F59E0B", label: "Good (65–84%)" },
                            { color: "#EF4444", label: "Needs Work (<65%)" },
                          ].map(({ color, label }) => (
                            <div
                              key={label}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "0.3rem",
                                fontSize: "0.7rem",
                                color: "#6B7280",
                              }}
                            >
                              <div
                                style={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: "50%",
                                  background: color,
                                  flexShrink: 0,
                                }}
                              />
                              {label}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                };

                return (
                  <>
                    {/* Patient summary row */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.75rem",
                        padding: "0.875rem 1rem",
                        background: "#F0F7FF",
                        borderRadius: "10px",
                        marginBottom: "1.25rem",
                      }}
                    >
                      <div
                        className="user-avatar"
                        style={{
                          width: 40,
                          height: 40,
                          fontSize: "1rem",
                          flexShrink: 0,
                        }}
                      >
                        {patient.full_name?.charAt(0)}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: 700,
                            fontSize: "0.9375rem",
                            color: "#1F2937",
                          }}
                        >
                          {patient.full_name}
                        </div>
                        <div style={{ fontSize: "0.78rem", color: "#6B7280" }}>
                          {patient.email} &bull; {patientSessions.length}{" "}
                          sessions
                        </div>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          gap: "1.25rem",
                          flexShrink: 0,
                        }}
                      >
                        <div style={{ textAlign: "center" }}>
                          <div
                            style={{
                              fontSize: "1.375rem",
                              fontWeight: 700,
                              color: avgScore >= 70 ? "#10B981" : "#EF4444",
                              lineHeight: 1,
                            }}
                          >
                            {avgScore}%
                          </div>
                          <div style={{ fontSize: "0.7rem", color: "#6B7280" }}>
                            Avg Score
                          </div>
                        </div>
                        <div style={{ textAlign: "center" }}>
                          <div
                            style={{
                              fontSize: "1.375rem",
                              fontWeight: 700,
                              color: "#3B82F6",
                              lineHeight: 1,
                            }}
                          >
                            {goalsHit}
                          </div>
                          <div style={{ fontSize: "0.7rem", color: "#6B7280" }}>
                            Goals Met
                          </div>
                        </div>
                        {trend !== 0 && (
                          <div style={{ textAlign: "center" }}>
                            <div
                              style={{
                                fontSize: "1.375rem",
                                fontWeight: 700,
                                color: trendColor,
                                lineHeight: 1,
                              }}
                            >
                              {trend > 0 ? "▲" : "▼"}
                              {Math.abs(trend).toFixed(0)}
                            </div>
                            <div
                              style={{ fontSize: "0.7rem", color: "#6B7280" }}
                            >
                              Trend
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Per-session AI feedback */}
                    {patientSessions.length === 0 ? (
                      <div
                        style={{
                          textAlign: "center",
                          padding: "2.5rem",
                          color: "#9CA3AF",
                          background: "#F9FAFB",
                          borderRadius: "8px",
                        }}
                      >
                        No sessions recorded for this patient yet.
                      </div>
                    ) : (
                      <div
                        style={{
                          display: "flex",
                          gap: "1.5rem",
                          alignItems: "flex-start",
                        }}
                      >
                        <div style={{ flex: 1, minWidth: 0 }}>
                          {/* Last AI-processed banner */}
                          {scoredSessions.length > 0 ? (
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "0.5rem",
                                flexWrap: "wrap",
                                marginBottom: "0.65rem",
                                padding: "0.4rem 0.7rem",
                                background: "#F0FDF4",
                                border: "1px solid #6EE7B7",
                                borderRadius: "8px",
                                fontSize: "0.75rem",
                              }}
                            >
                              <FaCheckCircle size={11} color="#10B981" />
                              <span
                                style={{ color: "#065F46", fontWeight: 700 }}
                              >
                                Last AI-processed:{" "}
                                {format(
                                  new Date(scoredSessions[0].created_at),
                                  "MMM d, yyyy",
                                )}
                              </span>
                              {patientSessions.length - scoredSessions.length >
                                0 && (
                                <span
                                  style={{
                                    marginLeft: "auto",
                                    color: "#D97706",
                                    fontWeight: 600,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "0.3rem",
                                  }}
                                >
                                  <FaClock size={10} />
                                  {patientSessions.length -
                                    scoredSessions.length}{" "}
                                  session(s) pending AI scoring
                                </span>
                              )}
                            </div>
                          ) : (
                            <div
                              style={{
                                marginBottom: "0.65rem",
                                padding: "0.4rem 0.7rem",
                                background: "#FEF3C7",
                                border: "1px solid #FCD34D",
                                borderRadius: "8px",
                                fontSize: "0.75rem",
                                color: "#92400E",
                                fontWeight: 600,
                                display: "flex",
                                alignItems: "center",
                                gap: "0.4rem",
                              }}
                            >
                              <FaClock size={11} color="#D97706" />
                              No AI-processed sessions yet — voice recordings
                              pending approval
                            </div>
                          )}
                          <p
                            style={{
                              fontSize: "0.7rem",
                              fontWeight: 700,
                              color: "#6B7280",
                              textTransform: "uppercase",
                              letterSpacing: "0.5px",
                              marginBottom: "0.75rem",
                              display: "flex",
                              alignItems: "center",
                              gap: "0.4rem",
                            }}
                          >
                            <FaChartLine size={11} />
                            AI FEEDBACK &amp; NOTES &mdash; LAST{" "}
                            {Math.min(scoredSessions.length, 2)} SESSIONS
                          </p>
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "0.55rem",
                              maxHeight: "220px",
                              overflowY: "auto",
                              paddingRight: "0.25rem",
                            }}
                          >
                            {scoredSessions.length === 0 ? (
                              <div
                                style={{
                                  textAlign: "center",
                                  padding: "2rem",
                                  color: "#9CA3AF",
                                  background: "#F9FAFB",
                                  borderRadius: "8px",
                                  fontSize: "0.875rem",
                                }}
                              >
                                No AI feedback available — approve voice
                                recordings to begin scoring.
                              </div>
                            ) : (
                              scoredSessions.slice(0, 2).map((s, idx) => {
                                const score =
                                  s.ai_score !== null
                                    ? parseFloat(s.ai_score)
                                    : null;
                                const scoreColor =
                                  score === null
                                    ? "#9CA3AF"
                                    : score >= 85
                                      ? "#10B981"
                                      : score >= 65
                                        ? "#F59E0B"
                                        : "#EF4444";
                                const label =
                                  score === null
                                    ? "Not scored"
                                    : score >= 85
                                      ? "Excellent"
                                      : score >= 65
                                        ? "Good"
                                        : "Needs Attention";
                                return (
                                  <div
                                    key={s.id}
                                    style={{
                                      padding: "0.75rem 0.875rem",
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
                                        marginBottom: "0.35rem",
                                      }}
                                    >
                                      <div
                                        style={{
                                          display: "flex",
                                          alignItems: "center",
                                          gap: "0.4rem",
                                          fontSize: "0.8rem",
                                          fontWeight: 600,
                                          color: "#374151",
                                        }}
                                      >
                                        <FaCalendarAlt
                                          size={11}
                                          color="#6B7280"
                                        />
                                        {s.created_at
                                          ? format(
                                              new Date(s.created_at),
                                              "MMM d, yyyy · h:mm a",
                                            )
                                          : "Unknown"}
                                      </div>
                                      <span
                                        style={{
                                          display: "flex",
                                          alignItems: "center",
                                          gap: "0.25rem",
                                          fontSize: "0.75rem",
                                          fontWeight: 700,
                                          color: scoreColor,
                                          background: `${scoreColor}18`,
                                          padding: "0.15rem 0.55rem",
                                          borderRadius: "10px",
                                        }}
                                      >
                                        <FaStar size={9} /> {label} ·{" "}
                                        {score.toFixed(1)}%
                                      </span>
                                    </div>
                                    {/* AI score bar */}
                                    {score !== null && (
                                      <div
                                        style={{
                                          height: 4,
                                          background: "#E5E7EB",
                                          borderRadius: 2,
                                          overflow: "hidden",
                                          marginBottom: "0.4rem",
                                        }}
                                      >
                                        <div
                                          style={{
                                            width: `${score}%`,
                                            height: "100%",
                                            background: scoreColor,
                                            transition: "width 0.3s",
                                          }}
                                        />
                                      </div>
                                    )}
                                    {/* Real session data: exercise + message + notes */}
                                    {(() => {
                                      const raw = s.therapist_notes || "";
                                      // Parse exercise name if assigned via message
                                      const exMatch = raw.match(
                                        /📋 Exercise Assigned:\s*"([^"]+)"/,
                                      );
                                      const exerciseName = exMatch
                                        ? exMatch[1]
                                        : null;
                                      // Parse category/difficulty line
                                      const catMatch = raw.match(
                                        /Category:\s*([^\n·]+)/,
                                      );
                                      const catLine = catMatch
                                        ? catMatch[1].trim()
                                        : null;
                                      // Parse therapist name tag
                                      const therapistMatch = raw.match(
                                        /\[Therapist:\s*([^\]]+)\]/,
                                      );
                                      const therapistName = therapistMatch
                                        ? therapistMatch[1].trim()
                                        : null;
                                      // Clean note: remove exercise block and therapist tag, show remainder
                                      let noteText = raw
                                        .replace(/\[Therapist:[^\]]*\]\s*/g, "")
                                        .replace(
                                          /📋 Exercise Assigned:[^\n]*/g,
                                          "",
                                        )
                                        .replace(/Category:[^\n]*/g, "")
                                        .replace(/Difficulty:[^\n]*/g, "")
                                        .replace(/Duration:[^\n]*/g, "")
                                        .replace(/📝 Instructions:[^\n]*/g, "")
                                        .replace(/🎯 Goal:[^\n]*/g, "")
                                        .replace(/Target Score:[^\n]*/g, "")
                                        .replace(/\n{2,}/g, "\n")
                                        .trim();
                                      // If note is just the description line keep it
                                      return (
                                        <div
                                          style={{
                                            display: "flex",
                                            flexDirection: "column",
                                            gap: "0.4rem",
                                            marginTop: "0.1rem",
                                          }}
                                        >
                                          {exerciseName && (
                                            <div
                                              style={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: "0.4rem",
                                                flexWrap: "wrap",
                                              }}
                                            >
                                              <span
                                                style={{
                                                  display: "inline-flex",
                                                  alignItems: "center",
                                                  gap: "0.3rem",
                                                  background: "#EEF2FF",
                                                  color: "#4F46E5",
                                                  borderRadius: "6px",
                                                  padding: "0.2rem 0.6rem",
                                                  fontSize: "0.75rem",
                                                  fontWeight: 700,
                                                }}
                                              >
                                                📋 {exerciseName}
                                              </span>
                                              {catLine && (
                                                <span
                                                  style={{
                                                    fontSize: "0.72rem",
                                                    color: "#6B7280",
                                                  }}
                                                >
                                                  {catLine}
                                                </span>
                                              )}
                                            </div>
                                          )}
                                          <div
                                            style={{
                                              display: "flex",
                                              gap: "0.4rem",
                                              alignItems: "flex-start",
                                            }}
                                          >
                                            <FaUserMd
                                              size={10}
                                              color="#4F46E5"
                                              style={{
                                                marginTop: 3,
                                                flexShrink: 0,
                                              }}
                                            />
                                            <div>
                                              {therapistName && (
                                                <span
                                                  style={{
                                                    fontSize: "0.72rem",
                                                    fontWeight: 700,
                                                    color: "#4F46E5",
                                                    marginRight: "0.35rem",
                                                  }}
                                                >
                                                  {therapistName}:
                                                </span>
                                              )}
                                              <span
                                                style={{
                                                  fontSize: "0.78rem",
                                                  color: "#374151",
                                                  lineHeight: 1.5,
                                                }}
                                              >
                                                {noteText ||
                                                  (exerciseName
                                                    ? raw.split("\n\n")[1] || ""
                                                    : "No notes recorded.")}
                                              </span>
                                            </div>
                                          </div>
                                        </div>
                                      );
                                    })()}
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          {renderSparklineChart()}
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* ── Media Playback Modal ── */}
      {mediaModal.open && (
        <div
          onClick={closeMediaModal}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fff",
              borderRadius: "12px",
              padding: "1.5rem",
              width: "100%",
              maxWidth: "620px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
            }}
          >
            {/* Header */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: "1.25rem",
              }}
            >
              <div>
                <h3
                  style={{
                    margin: 0,
                    fontSize: "1.125rem",
                    fontWeight: "700",
                    color: "#111827",
                  }}
                >
                  {mediaModal.patient?.full_name}
                </h3>
                <p
                  style={{
                    margin: "0.25rem 0 0",
                    fontSize: "0.8125rem",
                    color: "#6B7280",
                  }}
                >
                  Session &bull;{" "}
                  {mediaModal.session &&
                    format(
                      new Date(mediaModal.session.created_at),
                      "MMM dd, yyyy • h:mm a",
                    )}
                  &ensp;|&ensp; AI Score:{" "}
                  <strong>
                    {parseFloat(mediaModal.session?.ai_score || 0).toFixed(1)}%
                  </strong>
                </p>
              </div>
              <button
                onClick={closeMediaModal}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  padding: "0.25rem",
                  color: "#6B7280",
                }}
              >
                <FaTimes size={18} />
              </button>
            </div>

            {/* Voice Recording */}
            <div style={{ marginBottom: "1.5rem" }}>
              <p
                style={{
                  fontSize: "0.75rem",
                  fontWeight: "700",
                  color: "#374151",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: "0.75rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                }}
              >
                <FaMicrophone size={12} /> Voice Recording
              </p>
              {mediaModal.voiceLoading ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    padding: "1rem",
                    background: "#F9FAFB",
                    borderRadius: "8px",
                    color: "#6B7280",
                    fontSize: "0.875rem",
                  }}
                >
                  <FaSpinner style={{ animation: "spin 1s linear infinite" }} />{" "}
                  Decrypting voice recording…
                </div>
              ) : mediaModal.voiceError ? (
                <div
                  style={{
                    padding: "1rem",
                    background: "#FEF2F2",
                    borderRadius: "8px",
                    color: "#DC2626",
                    fontSize: "0.875rem",
                  }}
                >
                  {mediaModal.voiceError}
                </div>
              ) : (
                <audio
                  controls
                  src={mediaModal.voiceUrl}
                  style={{ width: "100%", borderRadius: "8px" }}
                />
              )}
            </div>

            {/* Video Recording */}
            <div>
              <p
                style={{
                  fontSize: "0.75rem",
                  fontWeight: "700",
                  color: "#374151",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: "0.75rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                }}
              >
                <FaVideo size={12} /> Video Recording
              </p>
              {mediaModal.videoLoading ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    padding: "1rem",
                    background: "#F9FAFB",
                    borderRadius: "8px",
                    color: "#6B7280",
                    fontSize: "0.875rem",
                  }}
                >
                  <FaSpinner style={{ animation: "spin 1s linear infinite" }} />{" "}
                  Decrypting video recording…
                </div>
              ) : mediaModal.videoError ? (
                <div
                  style={{
                    padding: "1rem",
                    background: "#FEF2F2",
                    borderRadius: "8px",
                    color: "#DC2626",
                    fontSize: "0.875rem",
                  }}
                >
                  {mediaModal.videoError}
                </div>
              ) : (
                <video
                  controls
                  src={mediaModal.videoUrl}
                  style={{
                    width: "100%",
                    borderRadius: "8px",
                    maxHeight: "280px",
                    background: "#000",
                  }}
                />
              )}
            </div>

            {/* Therapist notes if present */}
            {mediaModal.session?.therapist_notes && (
              <div
                style={{
                  marginTop: "1.25rem",
                  padding: "1rem",
                  background: "#F0FDF4",
                  borderRadius: "8px",
                  borderLeft: "3px solid #10B981",
                }}
              >
                <p
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: "700",
                    color: "#065F46",
                    marginBottom: "0.375rem",
                    textTransform: "uppercase",
                  }}
                >
                  Therapist Notes
                </p>
                <p style={{ fontSize: "0.9rem", color: "#1F2937", margin: 0 }}>
                  {mediaModal.session.therapist_notes}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>

      {/* ── AI Review Notification Modal ── */}
      {aiReviewNotification && (
        <div
          onClick={() => setAiReviewNotification(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.55)",
            zIndex: 1100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fff",
              borderRadius: "16px",
              padding: "2rem",
              maxWidth: 440,
              width: "100%",
              boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
              position: "relative",
            }}
          >
            {/* Close */}
            <button
              onClick={() => setAiReviewNotification(null)}
              style={{
                position: "absolute",
                top: "0.75rem",
                right: "0.75rem",
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#9CA3AF",
                fontSize: "1.2rem",
              }}
            >
              <FaTimes />
            </button>

            {/* Header */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                marginBottom: "1.25rem",
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  background: "#EEF2FF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <FaRobot size={22} color="#4F46E5" />
              </div>
              <div>
                <p
                  style={{
                    margin: 0,
                    fontWeight: 700,
                    fontSize: "1rem",
                    color: "#1F2937",
                  }}
                >
                  AI Analysis Complete
                </p>
                <p style={{ margin: 0, fontSize: "0.8rem", color: "#6B7280" }}>
                  {aiReviewNotification.patientName}
                </p>
              </div>
              <div
                style={{
                  marginLeft: "auto",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                }}
              >
                <FaBell size={14} color="#F59E0B" />
                <span
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    color: "#D97706",
                  }}
                >
                  Ready for Review
                </span>
              </div>
            </div>

            {/* Score */}
            <div
              style={{
                background: `${aiReviewNotification.color}12`,
                border: `1px solid ${aiReviewNotification.color}40`,
                borderRadius: "12px",
                padding: "1rem 1.25rem",
                marginBottom: "1rem",
                display: "flex",
                alignItems: "center",
                gap: "1rem",
              }}
            >
              <div style={{ textAlign: "center", minWidth: 64 }}>
                <div
                  style={{
                    fontSize: "2rem",
                    fontWeight: 800,
                    color: aiReviewNotification.color,
                    lineHeight: 1,
                  }}
                >
                  {aiReviewNotification.score.toFixed(1)}%
                </div>
                <div
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    color: aiReviewNotification.color,
                    marginTop: "0.2rem",
                  }}
                >
                  {aiReviewNotification.grade}
                </div>
              </div>
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    height: 8,
                    background: "#E5E7EB",
                    borderRadius: 4,
                    overflow: "hidden",
                    marginBottom: "0.5rem",
                  }}
                >
                  <div
                    style={{
                      width: `${aiReviewNotification.score}%`,
                      height: "100%",
                      background: aiReviewNotification.color,
                      transition: "width 0.4s",
                    }}
                  />
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.8rem",
                    color: "#374151",
                    lineHeight: 1.5,
                  }}
                >
                  <FaRobot
                    size={11}
                    color="#6B7280"
                    style={{ marginRight: 4 }}
                  />
                  {aiReviewNotification.feedback}
                </p>

                {/* Whisper transcript */}
                {aiReviewNotification.transcript && (
                  <div
                    style={{
                      marginTop: "0.6rem",
                      background: "#F9FAFB",
                      border: "1px solid #E5E7EB",
                      borderRadius: "6px",
                      padding: "0.55rem 0.75rem",
                    }}
                  >
                    <p
                      style={{
                        margin: "0 0 0.2rem",
                        fontSize: "0.68rem",
                        fontWeight: 700,
                        color: "#6B7280",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      Whisper Transcript
                    </p>
                    <p
                      style={{
                        margin: 0,
                        fontSize: "0.8rem",
                        color: "#1F2937",
                        fontStyle: "italic",
                        lineHeight: 1.4,
                      }}
                    >
                      &ldquo;{aiReviewNotification.transcript}&rdquo;
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Suggested exercise */}
            {aiReviewNotification.suggestedExercise && (
              <div
                style={{
                  background: "#EEF2FF",
                  border: "1px solid #C7D2FE",
                  borderRadius: "10px",
                  padding: "0.75rem 1rem",
                  marginBottom: "1rem",
                }}
              >
                <p
                  style={{
                    margin: "0 0 0.3rem",
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    color: "#4F46E5",
                    textTransform: "uppercase",
                    letterSpacing: "0.4px",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.3rem",
                  }}
                >
                  <FaDumbbell size={10} /> Suggested Exercise
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.85rem",
                    fontWeight: 700,
                    color: "#1F2937",
                  }}
                >
                  {aiReviewNotification.suggestedExercise.name}
                </p>
                <p
                  style={{
                    margin: "0.15rem 0 0",
                    fontSize: "0.75rem",
                    color: "#6B7280",
                  }}
                >
                  {aiReviewNotification.suggestedExercise.category} ·{" "}
                  {aiReviewNotification.suggestedExercise.difficulty}
                </p>
                <p
                  style={{
                    margin: "0.35rem 0 0",
                    fontSize: "0.8rem",
                    color: "#0066FF",
                    fontWeight: 600,
                  }}
                >
                  ✅ Saved to Exercise Library as "AI Recommended" for your
                  review
                </p>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                onClick={() => setAiReviewNotification(null)}
                style={{
                  background: "#4F46E5",
                  color: "#fff",
                  border: "none",
                  borderRadius: "8px",
                  padding: "0.6rem 1.5rem",
                  fontWeight: 700,
                  fontSize: "0.875rem",
                  cursor: "pointer",
                }}
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TherapistDashboard;
