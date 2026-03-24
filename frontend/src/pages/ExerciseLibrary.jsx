import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  FaDumbbell,
  FaSearch,
  FaPlus,
  FaTimes,
  FaFilter,
  FaUserPlus,
  FaCheck,
  FaTrash,
  FaEdit,
  FaBookOpen,
  FaClock,
  FaBullseye,
  FaTag,
  FaChartLine,
  FaStar,
  FaRobot,
  FaBell,
} from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import TherapistSidebar from "../components/layout/TherapistSidebar";
import { therapistAPI } from "../services/api";
import "../styles/dashboard.css";

const CATEGORIES = ["All", "Articulation", "Fluency", "Voice", "Language"];
const DIFFICULTIES = ["All", "Beginner", "Intermediate", "Advanced"];

const DIFF_COLORS = {
  Beginner: { bg: "#D1FAE5", color: "#065F46", border: "#6EE7B7" },
  Intermediate: { bg: "#FEF3C7", color: "#92400E", border: "#FCD34D" },
  Advanced: { bg: "#FEE2E2", color: "#991B1B", border: "#FCA5A5" },
};
const CAT_COLORS = {
  Articulation: "#4F46E5",
  Fluency: "#0EA5E9",
  Voice: "#7C3AED",
  Language: "#059669",
};

export default function ExerciseLibrary() {
  const { user } = useAuth();
  const [exercises, setExercises] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [diffFilter, setDiffFilter] = useState("All");

  // Pending biometric approvals
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [loadingPendingApprovals, setLoadingPendingApprovals] = useState(true);
  const [pendingActionLoading, setPendingActionLoading] = useState({});

  // AI Processing Result Modal
  const [aiProcessing, setAiProcessing] = useState(false);
  const [aiResult, setAiResult] = useState(null);

  // Auto-refresh timer
  const autoRefreshTimerRef = useRef(null);
  const [countdown, setCountdown] = useState(null);

  // Assign modal
  const [assignTarget, setAssignTarget] = useState(null); // exercise object
  const [assignPatientId, setAssignPatientId] = useState("");
  const [assignNotes, setAssignNotes] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [assignSuccess, setAssignSuccess] = useState(false);

  // Create form
  const [showCreate, setShowCreate] = useState(false);
  const [editExercise, setEditExercise] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    category: "Articulation",
    difficulty: "Beginner",
    duration_minutes: 10,
    description: "",
    instructions: "",
    goals: "",
    target_score_min: 65,
  });
  const [saving, setSaving] = useState(false);

  // Detail modal
  const [detailExercise, setDetailExercise] = useState(null);

  // AI Recommended queue from localStorage
  const [aiQueue, setAiQueue] = useState([]);
  useEffect(() => {
    const load = () => {
      try {
        const q = JSON.parse(localStorage.getItem("ai_exercise_queue") || "[]");
        setAiQueue(q);
      } catch (_) {}
    };
    load();
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, []);

  const dismissAiQueueItem = (exerciseId, userId) => {
    const updated = aiQueue.filter(
      (q) => !(q.exerciseId === exerciseId && q.userId === userId),
    );
    setAiQueue(updated);
    localStorage.setItem("ai_exercise_queue", JSON.stringify(updated));
    console.log(
      "✅ [ExerciseLibrary] Dismissed AI queue item. Remaining:",
      updated.length,
    );
  };

  // DEBUG: Log queue on mount and whenever it changes
  useEffect(() => {
    console.log("🔄 [ExerciseLibrary] AI Queue updated:", {
      count: aiQueue.length,
      items: aiQueue,
    });
  }, [aiQueue]);

  const loadExercises = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (catFilter !== "All") params.append("category", catFilter);
      if (diffFilter !== "All") params.append("difficulty", diffFilter);
      const res = await therapistAPI.getExercises(params.toString());
      setExercises(res.data || []);
    } catch (e) {
      console.error(e);
    }
  }, [search, catFilter, diffFilter]);

  // Load pending approvals
  const loadPendingApprovals = useCallback(async () => {
    try {
      setLoadingPendingApprovals(true);
      const res = await therapistAPI.getPendingApprovals();
      setPendingApprovals(res.data?.pending || []);
      console.log(
        "📋 [ExerciseLibrary] Loaded pending approvals:",
        res.data?.pending?.length || 0,
      );
    } catch (e) {
      console.error(
        "❌ [ExerciseLibrary] Could not fetch pending approvals:",
        e.message,
      );
    } finally {
      setLoadingPendingApprovals(false);
    }
  }, []);

  // Helper: Recommend exercise based on score
  const getExerciseRecommendation = (score) => {
    if (score >= 90) {
      return {
        level: "Advanced",
        message:
          "Exceptional performance! Patient is ready for advanced articulation challenges.",
        color: "#991B1B",
        bg: "#FEE2E2",
      };
    } else if (score >= 75) {
      return {
        level: "Intermediate",
        message:
          "Great progress! Patient can handle intermediate difficulty exercises.",
        color: "#92400E",
        bg: "#FEF3C7",
      };
    } else if (score >= 60) {
      return {
        level: "Beginner",
        message:
          "Good start! Continue with beginner exercises to build confidence.",
        color: "#065F46",
        bg: "#D1FAE5",
      };
    } else {
      return {
        level: "Beginner",
        message:
          "Needs practice. Assign foundational beginner exercises with close monitoring.",
        color: "#065F46",
        bg: "#D1FAE5",
      };
    }
  };

  // Helper: Auto-assign exercises and refresh
  const autoAssignAndRefresh = useCallback(async () => {
    console.log("⏰ [ExerciseLibrary] Auto-refresh timer triggered");

    // If AI result exists with selected exercises, auto-assign them
    if (
      aiResult &&
      aiResult.selectedExercises &&
      aiResult.selectedExercises.length > 0
    ) {
      console.log(
        "✅ [ExerciseLibrary] Auto-assigning",
        aiResult.selectedExercises.length,
        "exercises",
      );
      try {
        const patient = patients.find((p) => p.id === aiResult.patientId);

        for (const exerciseId of aiResult.selectedExercises) {
          await therapistAPI.assignExercise(exerciseId, {
            patient_id: aiResult.patientId,
            patient_name: patient?.full_name || aiResult.patientName,
            notes: aiResult.assignmentNotes || "",
          });
        }
        console.log("✅ [ExerciseLibrary] Auto-assignment complete");
      } catch (err) {
        console.error("❌ [ExerciseLibrary] Auto-assignment failed:", err);
      }
    }

    // Refresh page
    console.log("🔄 [ExerciseLibrary] Refreshing page...");
    window.location.reload();
  }, [aiResult, patients]);

  // Start auto-refresh timer
  const startAutoRefreshTimer = useCallback(() => {
    // Clear any existing timer
    if (autoRefreshTimerRef.current) {
      clearTimeout(autoRefreshTimerRef.current);
    }

    // Set countdown to 12 seconds
    setCountdown(12);

    // Update countdown every second
    const countdownInterval = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(countdownInterval);
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    // Set new timer for 12 seconds
    autoRefreshTimerRef.current = setTimeout(() => {
      clearInterval(countdownInterval);
      autoAssignAndRefresh();
    }, 12000);

    console.log("⏰ [ExerciseLibrary] Auto-refresh timer started (12 seconds)");
  }, [autoAssignAndRefresh]);

  // Clear timer on unmount
  useEffect(() => {
    return () => {
      if (autoRefreshTimerRef.current) {
        clearTimeout(autoRefreshTimerRef.current);
      }
    };
  }, []);

  // Helper: Close AI result modal and clear timer
  const closeAiResultModal = useCallback(() => {
    console.log("❌ [ExerciseLibrary] Closing AI result modal, clearing timer");
    if (autoRefreshTimerRef.current) {
      clearTimeout(autoRefreshTimerRef.current);
      autoRefreshTimerRef.current = null;
    }
    setCountdown(null);
    setAiResult(null);
  }, []);

  // Handle approval (with AI processing)
  const handlePendingApproval = async (userId, action) => {
    console.log("🔵 [ExerciseLibrary] Approval:", userId, action);
    setPendingActionLoading((prev) => ({ ...prev, [userId]: true }));

    try {
      const item = pendingApprovals.find((p) => p.user_id === userId);

      if (action === "approved") {
        // Show AI processing loader
        setAiProcessing(true);
        console.log("🎯 [ExerciseLibrary] Running AI analysis...");

        try {
          const processResult = await therapistAPI.processRecording(userId);
          const d = processResult?.data || {};

          if (!d.score && d.score !== 0) {
            throw new Error("AI processing returned no score");
          }

          console.log(
            "✅ [ExerciseLibrary] AI score:",
            d.score,
            "% for patient",
            item?.patient_name,
          );

          // Approve the biometric data
          await therapistAPI.updateApproval(userId, action, "");

          // Remove from pending list
          setPendingApprovals((prev) =>
            prev.filter((p) => p.user_id !== userId),
          );

          // Show result with recommendation
          const recommendation = getExerciseRecommendation(d.score);

          // Get suggested exercises based on recommended difficulty
          const suggestedExercises = exercises
            .filter((ex) => ex.difficulty === recommendation.level)
            .slice(0, 5); // Top 5 exercises

          // Auto-select all suggested exercises
          const autoSelectedIds = suggestedExercises.map((ex) => ex.id);

          setAiResult({
            patientId: userId,
            patientName: item?.patient_name,
            score: d.score,
            transcript: d.transcript,
            textAccuracy: d.text_accuracy,
            issues: d.issues || [],
            recommendation,
            suggestedExercises,
            selectedExercises: autoSelectedIds, // Auto-select all suggested exercises
            assignmentNotes: recommendation.message, // Pre-fill with recommendation
          });
        } catch (aiErr) {
          console.error("❌ [ExerciseLibrary] AI processing failed:", aiErr);
          setAiProcessing(false);
          alert(
            `AI Processing Failed: ${aiErr.response?.data?.message || aiErr.message}\n\nPlease check backend logs.`,
          );
          return;
        } finally {
          setAiProcessing(false);
        }
      } else {
        // Rejected - just update approval status
        await therapistAPI.updateApproval(
          userId,
          action,
          "Rejected from ExerciseLibrary",
        );
        setPendingApprovals((prev) => prev.filter((p) => p.user_id !== userId));
        alert(`Biometric data rejected for ${item?.patient_name}`);
      }
    } catch (err) {
      console.error("❌ [ExerciseLibrary] Approval error:", err);
      alert("Approval failed: " + err.message);
    } finally {
      setPendingActionLoading((prev) => ({ ...prev, [userId]: false }));
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const [, pRes] = await Promise.all([
          loadExercises(),
          therapistAPI.getPatients(),
          loadPendingApprovals(),
        ]);
        const patientsList = pRes?.data?.patients || [];
        setPatients(patientsList);
        console.log(
          "📊 [ExerciseLibrary] Loaded patients:",
          patientsList.length,
          patientsList,
        );
        console.log(
          "📊 [ExerciseLibrary] AI Queue from localStorage:",
          aiQueue.length,
          aiQueue,
        );
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [loadExercises, loadPendingApprovals]);

  useEffect(() => {
    if (!loading) loadExercises();
  }, [search, catFilter, diffFilter]);

  const openAssign = (ex) => {
    setAssignTarget(ex);
    setAssignPatientId("");
    setAssignNotes("");
    setAssignSuccess(false);
  };

  const handleAssign = async () => {
    if (!assignPatientId) return;
    setAssigning(true);
    try {
      const p = patients.find((p) => String(p.id) === String(assignPatientId));
      await therapistAPI.assignExercise(assignTarget.id, {
        patient_id: assignPatientId,
        patient_name: p?.full_name,
        notes: assignNotes,
      });
      setAssignSuccess(true);
      loadExercises();
      setTimeout(() => setAssignTarget(null), 1500);
    } catch (e) {
      alert("Failed to assign: " + (e.response?.data?.message || e.message));
    } finally {
      setAssigning(false);
    }
  };

  const openCreate = () => {
    setEditExercise(null);
    setFormData({
      name: "",
      category: "Articulation",
      difficulty: "Beginner",
      duration_minutes: 10,
      description: "",
      instructions: "",
      goals: "",
      target_score_min: 65,
    });
    setShowCreate(true);
  };

  const openEdit = (ex) => {
    setEditExercise(ex);
    setFormData({
      name: ex.name,
      category: ex.category,
      difficulty: ex.difficulty,
      duration_minutes: ex.duration_minutes,
      description: ex.description,
      instructions: ex.instructions,
      goals: ex.goals,
      target_score_min: ex.target_score_min,
    });
    setShowCreate(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) return alert("Name is required");
    setSaving(true);
    try {
      if (editExercise) {
        await therapistAPI.updateExercise(editExercise.id, formData);
      } else {
        await therapistAPI.createExercise(formData);
      }
      setShowCreate(false);
      loadExercises();
    } catch (e) {
      alert("Failed: " + (e.response?.data?.message || e.message));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (ex) => {
    if (!window.confirm(`Delete "${ex.name}"?`)) return;
    try {
      await therapistAPI.deleteExercise(ex.id);
      loadExercises();
    } catch (e) {
      alert("Failed: " + (e.response?.data?.message || e.message));
    }
  };

  const builtIn = exercises.filter((e) => e.built_in);
  const myExercises = exercises.filter((e) => !e.built_in);

  if (loading) {
    return (
      <div className="dashboard-container">
        <TherapistSidebar />
        <div
          className="dashboard-main"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div className="spinner" />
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
            <h1
              style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}
            >
              <FaDumbbell color="#4F46E5" size={24} /> Exercise Library
            </h1>
            <p className="header-welcome">
              Browse, assign, and create speech therapy exercises for your
              patients
            </p>
          </div>
          <div className="header-right">
            <button
              onClick={() => {
                const queue = JSON.parse(
                  localStorage.getItem("ai_exercise_queue") || "[]",
                );
                console.log("🔍 [DEBUG] Current AI Queue:", queue);
                console.log(
                  "🔍 [DEBUG] Assigned Patients:",
                  patients.map((p) => ({ id: p.id, name: p.full_name })),
                );
                alert(
                  `AI Queue: ${queue.length} items\nPatients: ${patients.length}\n\nCheck browser console for details`,
                );
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                background: "#F3F4F6",
                color: "#374151",
                border: "1px solid #D1D5DB",
                borderRadius: "8px",
                padding: "0.6rem 1.25rem",
                fontWeight: 600,
                fontSize: "0.875rem",
                cursor: "pointer",
                marginRight: "0.75rem",
              }}
            >
              🐛 Debug Queue ({aiQueue.length})
            </button>
            <button
              onClick={openCreate}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                background: "#4F46E5",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                padding: "0.6rem 1.25rem",
                fontWeight: 600,
                fontSize: "0.875rem",
                cursor: "pointer",
              }}
            >
              <FaPlus size={12} /> Create Exercise
            </button>
          </div>
        </div>

        {/* Pending Approvals Section */}
        {pendingApprovals.length > 0 && (
          <div
            style={{
              background: "#FFFBEB",
              borderRadius: "12px",
              border: "2px solid #FCD34D",
              padding: "1.25rem",
              marginBottom: "1.5rem",
              boxShadow: "0 2px 8px rgba(217, 119, 6, 0.1)",
            }}
          >
            <h3
              style={{
                margin: "0 0 0.75rem",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                color: "#92400E",
              }}
            >
              <FaBell size={16} /> Pending Biometric Approvals (
              {pendingApprovals.length})
            </h3>
            <p
              style={{
                margin: "0 0 1rem",
                fontSize: "0.875rem",
                color: "#78350F",
              }}
            >
              Voice recordings submitted by patients, awaiting AI analysis and
              approval.
            </p>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
              }}
            >
              {pendingApprovals.map((item) => (
                <div
                  key={item.user_id}
                  style={{
                    background: "#FFF",
                    border: "1px solid #FCD34D",
                    borderRadius: "8px",
                    padding: "0.875rem",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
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
                        margin: "0.2rem 0 0",
                        fontSize: "0.78rem",
                        color: "#6B7280",
                      }}
                    >
                      {item.patient_email} • {item.has_voice && "🎙️ Voice"}{" "}
                      {item.has_video && "📹 Video"}
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button
                      onClick={() =>
                        handlePendingApproval(item.user_id, "approved")
                      }
                      disabled={pendingActionLoading[item.user_id]}
                      style={{
                        background: pendingActionLoading[item.user_id]
                          ? "#9CA3AF"
                          : "#10B981",
                        color: "#fff",
                        border: "none",
                        borderRadius: "6px",
                        padding: "0.5rem 1rem",
                        fontWeight: 600,
                        fontSize: "0.8rem",
                        cursor: pendingActionLoading[item.user_id]
                          ? "not-allowed"
                          : "pointer",
                        minWidth: "140px",
                      }}
                    >
                      {pendingActionLoading[item.user_id]
                        ? "Processing AI..."
                        : "✓ Approve & Analyze"}
                    </button>
                    <button
                      onClick={() =>
                        handlePendingApproval(item.user_id, "rejected")
                      }
                      disabled={pendingActionLoading[item.user_id]}
                      style={{
                        background: "#FEE2E2",
                        color: "#991B1B",
                        border: "1px solid #FCA5A5",
                        borderRadius: "6px",
                        padding: "0.5rem 1rem",
                        fontWeight: 600,
                        fontSize: "0.8rem",
                        cursor: pendingActionLoading[item.user_id]
                          ? "not-allowed"
                          : "pointer",
                      }}
                    >
                      ✗ Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Search + Filters */}
        <div
          style={{
            background: "#fff",
            borderRadius: "12px",
            border: "1px solid #E5E7EB",
            padding: "1.25rem",
            marginBottom: "1.5rem",
            boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.75rem",
              alignItems: "center",
            }}
          >
            {/* Search */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                background: "#F9FAFB",
                border: "1px solid #E5E7EB",
                borderRadius: "8px",
                padding: "0.5rem 0.875rem",
                flex: "1 1 220px",
                minWidth: "200px",
              }}
            >
              <FaSearch color="#9CA3AF" size={13} />
              <input
                type="text"
                placeholder="Search exercises…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  border: "none",
                  outline: "none",
                  background: "transparent",
                  fontSize: "0.875rem",
                  flex: 1,
                  color: "#374151",
                }}
              />
            </div>

            {/* Category filter */}
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}
            >
              <FaFilter size={11} color="#6B7280" />
              <span
                style={{
                  fontSize: "0.8rem",
                  color: "#6B7280",
                  fontWeight: 500,
                }}
              >
                Category:
              </span>
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setCatFilter(c)}
                  style={{
                    padding: "0.3rem 0.75rem",
                    borderRadius: "999px",
                    fontSize: "0.78rem",
                    fontWeight: 600,
                    border:
                      catFilter === c
                        ? `2px solid ${c === "All" ? "#4F46E5" : CAT_COLORS[c] || "#4F46E5"}`
                        : "1px solid #E5E7EB",
                    background:
                      catFilter === c
                        ? c === "All"
                          ? "#EEF2FF"
                          : (CAT_COLORS[c] || "#4F46E5") + "18"
                        : "#fff",
                    color:
                      catFilter === c
                        ? c === "All"
                          ? "#4F46E5"
                          : CAT_COLORS[c] || "#4F46E5"
                        : "#6B7280",
                    cursor: "pointer",
                  }}
                >
                  {c}
                </button>
              ))}
            </div>

            {/* Difficulty filter */}
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}
            >
              <span
                style={{
                  fontSize: "0.8rem",
                  color: "#6B7280",
                  fontWeight: 500,
                }}
              >
                Level:
              </span>
              {DIFFICULTIES.map((d) => (
                <button
                  key={d}
                  onClick={() => setDiffFilter(d)}
                  style={{
                    padding: "0.3rem 0.75rem",
                    borderRadius: "999px",
                    fontSize: "0.78rem",
                    fontWeight: 600,
                    border:
                      diffFilter === d
                        ? "2px solid #0066FF"
                        : "1px solid #E5E7EB",
                    background: diffFilter === d ? "#EFF6FF" : "#fff",
                    color: diffFilter === d ? "#0066FF" : "#6B7280",
                    cursor: "pointer",
                  }}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div
          style={{
            display: "flex",
            gap: "1rem",
            marginBottom: "1.5rem",
            flexWrap: "wrap",
          }}
        >
          {[
            {
              label: "Total Exercises",
              value: exercises.length,
              icon: FaBookOpen,
              color: "#4F46E5",
            },
            {
              label: "Built-In",
              value: builtIn.length,
              icon: FaStar,
              color: "#0EA5E9",
            },
            {
              label: "Custom Created",
              value: myExercises.length,
              icon: FaPlus,
              color: "#059669",
            },
            {
              label: "Total Assigned",
              value: exercises.reduce(
                (s, e) => s + (e.assignment_count || 0),
                0,
              ),
              icon: FaUserPlus,
              color: "#D97706",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                background: "#fff",
                borderRadius: "10px",
                border: "1px solid #E5E7EB",
                padding: "1rem 1.25rem",
                flex: "1 1 150px",
                display: "flex",
                alignItems: "center",
                gap: "0.875rem",
                boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "10px",
                  background: stat.color + "15",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <stat.icon color={stat.color} size={16} />
              </div>
              <div>
                <p
                  style={{
                    margin: 0,
                    fontSize: "1.375rem",
                    fontWeight: 700,
                    color: "#111827",
                    lineHeight: 1,
                  }}
                >
                  {stat.value}
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.75rem",
                    color: "#6B7280",
                    marginTop: "0.15rem",
                  }}
                >
                  {stat.label}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* My Custom Exercises */}
        {myExercises.length > 0 && (
          <div style={{ marginBottom: "2rem" }}>
            <h3
              style={{
                fontSize: "1rem",
                fontWeight: 700,
                color: "#111827",
                marginBottom: "1rem",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
              }}
            >
              <FaEdit color="#059669" size={14} /> My Custom Exercises
            </h3>
            <ExerciseGrid
              exercises={myExercises}
              patients={patients}
              onAssign={openAssign}
              onDetail={setDetailExercise}
              onEdit={openEdit}
              onDelete={handleDelete}
              showActions
            />
          </div>
        )}

        {/* ── AI Recommended (only for this therapist's assigned patients) ── */}
        {(() => {
          const assignedIds = new Set(patients.map((p) => String(p.id)));
          const filteredQueue = aiQueue.filter((item) =>
            assignedIds.has(String(item.userId)),
          );
          console.log("📊 [ExerciseLibrary] Filtering AI queue:", {
            totalInQueue: aiQueue.length,
            assignedPatients: assignedIds.size,
            filteredCount: filteredQueue.length,
            assignedIds: Array.from(assignedIds),
            queueUserIds: aiQueue.map((q) => q.userId),
          });
          if (!filteredQueue.length) return null;
          return (
            <div style={{ marginBottom: "2rem" }}>
              <h3
                style={{
                  fontSize: "1rem",
                  fontWeight: 700,
                  color: "#4F46E5",
                  marginBottom: "0.75rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                }}
              >
                <FaRobot color="#4F46E5" size={14} />
                AI Recommended
                <span
                  style={{
                    background: "#EEF2FF",
                    color: "#4F46E5",
                    borderRadius: "999px",
                    padding: "0.1rem 0.6rem",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    border: "1px solid #C7D2FE",
                  }}
                >
                  {filteredQueue.length} pending review
                </span>
              </h3>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.75rem",
                }}
              >
                {filteredQueue.map((item) => {
                  const ex = exercises.find((e) => e.id === item.exerciseId);
                  const col =
                    item.score >= 85
                      ? "#10B981"
                      : item.score >= 65
                        ? "#F59E0B"
                        : "#EF4444";
                  return (
                    <div
                      key={`${item.exerciseId}-${item.userId}`}
                      style={{
                        background: "#FAFAFE",
                        border: "1px solid #C7D2FE",
                        borderLeft: "4px solid #4F46E5",
                        borderRadius: "10px",
                        padding: "0.9rem 1rem",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          gap: "0.5rem",
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "0.5rem",
                              flexWrap: "wrap",
                              marginBottom: "0.3rem",
                            }}
                          >
                            <span
                              style={{
                                fontWeight: 700,
                                fontSize: "0.9rem",
                                color: "#1F2937",
                              }}
                            >
                              {item.exerciseName}
                            </span>
                            <span
                              style={{
                                fontSize: "0.72rem",
                                background: `${col}18`,
                                color: col,
                                border: `1px solid ${col}40`,
                                borderRadius: "999px",
                                padding: "0.1rem 0.5rem",
                                fontWeight: 700,
                              }}
                            >
                              {item.grade} · {item.score?.toFixed(1)}%
                            </span>
                            <span
                              style={{ fontSize: "0.72rem", color: "#9CA3AF" }}
                            >
                              For:{" "}
                              <strong style={{ color: "#374151" }}>
                                {item.patientName}
                              </strong>
                            </span>
                          </div>
                          <p
                            style={{
                              margin: "0 0 0.4rem",
                              fontSize: "0.79rem",
                              color: "#6B7280",
                              lineHeight: 1.45,
                            }}
                          >
                            <FaRobot
                              size={10}
                              color="#6B7280"
                              style={{ marginRight: 4 }}
                            />
                            {item.feedback}
                          </p>
                          {item.category && (
                            <span
                              style={{
                                fontSize: "0.72rem",
                                color: "#4F46E5",
                                background: "#EEF2FF",
                                borderRadius: "5px",
                                padding: "0.15rem 0.5rem",
                                fontWeight: 600,
                              }}
                            >
                              {item.category}
                            </span>
                          )}
                        </div>
                        <div
                          style={{
                            display: "flex",
                            gap: "0.4rem",
                            flexShrink: 0,
                          }}
                        >
                          {ex && (
                            <button
                              onClick={() => {
                                openAssign(ex);
                                setAssignPatientId(String(item.userId));
                              }}
                              style={{
                                background: "#4F46E5",
                                color: "#fff",
                                border: "none",
                                borderRadius: "7px",
                                padding: "0.4rem 0.9rem",
                                fontWeight: 700,
                                fontSize: "0.8rem",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                gap: "0.35rem",
                              }}
                            >
                              <FaUserPlus size={11} /> Assign
                            </button>
                          )}
                          <button
                            onClick={() =>
                              dismissAiQueueItem(item.exerciseId, item.userId)
                            }
                            style={{
                              background: "none",
                              border: "1px solid #E5E7EB",
                              borderRadius: "7px",
                              padding: "0.4rem 0.6rem",
                              color: "#9CA3AF",
                              cursor: "pointer",
                              fontSize: "0.8rem",
                            }}
                            title="Dismiss"
                          >
                            <FaTimes size={11} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Built-in Library */}
        <div>
          <h3
            style={{
              fontSize: "1rem",
              fontWeight: 700,
              color: "#111827",
              marginBottom: "1rem",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
            }}
          >
            <FaBookOpen color="#4F46E5" size={14} /> Standard Exercise Library{" "}
            {builtIn.length === 0 && exercises.length > 0 && (
              <span
                style={{
                  fontWeight: 400,
                  color: "#6B7280",
                  fontSize: "0.85rem",
                }}
              >
                — No built-in exercises match your filters
              </span>
            )}
          </h3>
          {exercises.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "3rem",
                background: "#fff",
                borderRadius: "12px",
                border: "1px dashed #D1D5DB",
              }}
            >
              <FaDumbbell size={32} color="#D1D5DB" />
              <p style={{ color: "#9CA3AF", marginTop: "0.75rem" }}>
                No exercises match your search.
              </p>
            </div>
          ) : (
            <ExerciseGrid
              exercises={builtIn}
              patients={patients}
              onAssign={openAssign}
              onDetail={setDetailExercise}
            />
          )}
        </div>
      </div>

      {/* ── Assign Modal ── */}
      {assignTarget && (
        <Modal
          onClose={() => setAssignTarget(null)}
          title={`Assign — ${assignTarget.name}`}
        >
          {assignSuccess ? (
            <div style={{ textAlign: "center", padding: "2rem" }}>
              <FaCheck size={40} color="#10B981" />
              <p
                style={{
                  fontWeight: 600,
                  color: "#065F46",
                  marginTop: "0.75rem",
                }}
              >
                Exercise assigned successfully!
              </p>
            </div>
          ) : (
            <>
              <p
                style={{
                  fontSize: "0.875rem",
                  color: "#6B7280",
                  margin: "0 0 1.25rem",
                }}
              >
                Choose which patient should receive this exercise.
              </p>
              <label style={labelStyle}>Select Patient *</label>
              <select
                value={assignPatientId}
                onChange={(e) => setAssignPatientId(e.target.value)}
                style={inputStyle}
              >
                <option value="">— Choose a patient —</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name}
                  </option>
                ))}
              </select>
              <label style={{ ...labelStyle, marginTop: "0.875rem" }}>
                Notes (optional)
              </label>
              <textarea
                value={assignNotes}
                onChange={(e) => setAssignNotes(e.target.value)}
                placeholder="e.g. Focus on the 'S' sound this week"
                rows={3}
                style={{ ...inputStyle, resize: "vertical" }}
              />
              <div
                style={{
                  display: "flex",
                  gap: "0.75rem",
                  marginTop: "1.25rem",
                }}
              >
                <button
                  onClick={() => setAssignTarget(null)}
                  style={cancelBtnStyle}
                >
                  Cancel
                </button>
                <button
                  onClick={handleAssign}
                  disabled={assigning || !assignPatientId}
                  style={{
                    ...primaryBtnStyle,
                    opacity: assigning || !assignPatientId ? 0.6 : 1,
                  }}
                >
                  {assigning ? "Assigning…" : "Assign Exercise"}
                </button>
              </div>
            </>
          )}
        </Modal>
      )}

      {/* ── Create / Edit Modal ── */}
      {showCreate && (
        <Modal
          onClose={() => setShowCreate(false)}
          title={
            editExercise ? `Edit — ${editExercise.name}` : "Create New Exercise"
          }
          wide
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "0.875rem",
            }}
          >
            <div style={{ gridColumn: "1/-1" }}>
              <label style={labelStyle}>Exercise Name *</label>
              <input
                value={formData.name}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, name: e.target.value }))
                }
                placeholder="e.g. Lip Rounding Drill"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Category</label>
              <select
                value={formData.category}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, category: e.target.value }))
                }
                style={inputStyle}
              >
                {CATEGORIES.filter((c) => c !== "All").map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Difficulty</label>
              <select
                value={formData.difficulty}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, difficulty: e.target.value }))
                }
                style={inputStyle}
              >
                {DIFFICULTIES.filter((d) => d !== "All").map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Duration (minutes)</label>
              <input
                type="number"
                min={1}
                max={60}
                value={formData.duration_minutes}
                onChange={(e) =>
                  setFormData((f) => ({
                    ...f,
                    duration_minutes: parseInt(e.target.value) || 10,
                  }))
                }
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Target AI Score (min %)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={formData.target_score_min}
                onChange={(e) =>
                  setFormData((f) => ({
                    ...f,
                    target_score_min: parseInt(e.target.value) || 65,
                  }))
                }
                style={inputStyle}
              />
            </div>
            <div style={{ gridColumn: "1/-1" }}>
              <label style={labelStyle}>Description</label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, description: e.target.value }))
                }
                placeholder="Brief overview of the exercise"
                rows={2}
                style={{ ...inputStyle, resize: "vertical" }}
              />
            </div>
            <div style={{ gridColumn: "1/-1" }}>
              <label style={labelStyle}>Step-by-Step Instructions</label>
              <textarea
                value={formData.instructions}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, instructions: e.target.value }))
                }
                placeholder="1. Do this…&#10;2. Then this…"
                rows={5}
                style={{ ...inputStyle, resize: "vertical" }}
              />
            </div>
            <div style={{ gridColumn: "1/-1" }}>
              <label style={labelStyle}>Goals</label>
              <textarea
                value={formData.goals}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, goals: e.target.value }))
                }
                placeholder="What should the patient achieve?"
                rows={2}
                style={{ ...inputStyle, resize: "vertical" }}
              />
            </div>
          </div>
          <div
            style={{ display: "flex", gap: "0.75rem", marginTop: "1.25rem" }}
          >
            <button onClick={() => setShowCreate(false)} style={cancelBtnStyle}>
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              style={{ ...primaryBtnStyle, opacity: saving ? 0.6 : 1 }}
            >
              {saving
                ? "Saving…"
                : editExercise
                  ? "Save Changes"
                  : "Create Exercise"}
            </button>
          </div>
        </Modal>
      )}

      {/* ── Detail Modal ── */}
      {detailExercise && (
        <Modal
          onClose={() => setDetailExercise(null)}
          title={detailExercise.name}
          wide
        >
          <div
            style={{
              display: "flex",
              gap: "0.5rem",
              flexWrap: "wrap",
              marginBottom: "1rem",
            }}
          >
            <DiffBadge d={detailExercise.difficulty} />
            <CatBadge c={detailExercise.category} />
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.3rem",
                fontSize: "0.78rem",
                color: "#6B7280",
                background: "#F3F4F6",
                padding: "0.25rem 0.65rem",
                borderRadius: "999px",
              }}
            >
              <FaClock size={10} /> {detailExercise.duration_minutes} min
            </span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.3rem",
                fontSize: "0.78rem",
                color: "#6B7280",
                background: "#F3F4F6",
                padding: "0.25rem 0.65rem",
                borderRadius: "999px",
              }}
            >
              <FaChartLine size={10} /> Target ≥{" "}
              {detailExercise.target_score_min}%
            </span>
          </div>
          <p
            style={{
              fontSize: "0.9rem",
              color: "#374151",
              marginBottom: "1.25rem",
              lineHeight: 1.6,
            }}
          >
            {detailExercise.description}
          </p>
          {detailExercise.instructions && (
            <div
              style={{
                background: "#F8FAFC",
                borderRadius: "8px",
                padding: "1rem",
                marginBottom: "1rem",
                border: "1px solid #E2E8F0",
              }}
            >
              <p
                style={{
                  margin: "0 0 0.5rem",
                  fontWeight: 600,
                  fontSize: "0.85rem",
                  color: "#374151",
                }}
              >
                Instructions
              </p>
              <pre
                style={{
                  margin: 0,
                  fontSize: "0.85rem",
                  color: "#4B5563",
                  whiteSpace: "pre-wrap",
                  fontFamily: "inherit",
                  lineHeight: 1.7,
                }}
              >
                {detailExercise.instructions}
              </pre>
            </div>
          )}
          {detailExercise.goals && (
            <div
              style={{
                background: "#F0FDF4",
                borderRadius: "8px",
                padding: "1rem",
                border: "1px solid #BBF7D0",
              }}
            >
              <p
                style={{
                  margin: "0 0 0.4rem",
                  fontWeight: 600,
                  fontSize: "0.85rem",
                  color: "#065F46",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                }}
              >
                <FaBullseye size={12} /> Goals
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: "0.85rem",
                  color: "#065F46",
                  lineHeight: 1.6,
                }}
              >
                {detailExercise.goals}
              </p>
            </div>
          )}
          {detailExercise.tags?.length > 0 && (
            <div
              style={{
                display: "flex",
                gap: "0.4rem",
                flexWrap: "wrap",
                marginTop: "1rem",
              }}
            >
              {detailExercise.tags.map((t) => (
                <span
                  key={t}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.25rem",
                    fontSize: "0.75rem",
                    color: "#6B7280",
                    background: "#F3F4F6",
                    padding: "0.2rem 0.55rem",
                    borderRadius: "999px",
                    border: "1px solid #E5E7EB",
                  }}
                >
                  <FaTag size={9} /> {t}
                </span>
              ))}
            </div>
          )}
          <div
            style={{ marginTop: "1.25rem", display: "flex", gap: "0.75rem" }}
          >
            <button
              onClick={() => {
                setDetailExercise(null);
                openAssign(detailExercise);
              }}
              style={primaryBtnStyle}
            >
              <FaUserPlus size={12} style={{ marginRight: 6 }} /> Assign to
              Patient
            </button>
            <button
              onClick={() => setDetailExercise(null)}
              style={cancelBtnStyle}
            >
              Close
            </button>
          </div>
        </Modal>
      )}

      {/* ── AI Processing Loading ── */}
      {aiProcessing && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(79, 70, 229, 0.15)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
          }}
        >
          <div
            style={{
              background: "rgba(255, 255, 255, 0.95)",
              borderRadius: "24px",
              padding: "3rem 2.5rem",
              textAlign: "center",
              boxShadow: "0 25px 50px rgba(79, 70, 229, 0.3)",
              border: "2px solid rgba(79, 70, 229, 0.2)",
              maxWidth: "400px",
            }}
          >
            <div
              style={{
                width: "80px",
                height: "80px",
                margin: "0 auto 1.5rem",
                position: "relative",
              }}
            >
              {/* Animated brain icon */}
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  borderRadius: "50%",
                  border: "4px solid #E0E7FF",
                  borderTopColor: "#4F46E5",
                  animation: "spin 1s linear infinite",
                }}
              />
              <FaRobot
                size={40}
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  color: "#4F46E5",
                }}
              />
            </div>
            <h3
              style={{
                margin: "0 0 0.5rem",
                fontSize: "1.25rem",
                fontWeight: 700,
                color: "#1F2937",
              }}
            >
              AI Analysis in Progress
            </h3>
            <p
              style={{
                margin: 0,
                fontSize: "0.875rem",
                color: "#6B7280",
                lineHeight: 1.5,
              }}
            >
              Running Whisper AI speech analysis...
              <br />
              This may take 10-15 seconds
            </p>
          </div>
          <style>
            {`
              @keyframes spin {
                to { transform: rotate(360deg); }
              }
            `}
          </style>
        </div>
      )}

      {/* ── AI Result Modal ── */}
      {aiResult && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10001,
            padding: "1rem",
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: "20px",
              padding: "2rem",
              width: "100%",
              maxWidth: "700px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px rgba(0,0,0,0.25)",
            }}
          >
            {/* Header */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "1.5rem",
              }}
            >
              <h3
                style={{
                  margin: 0,
                  fontSize: "1.25rem",
                  fontWeight: 700,
                  color: "#111827",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                }}
              >
                <FaRobot color="#4F46E5" /> AI Analysis Complete
              </h3>
              <button
                onClick={closeAiResultModal}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "#9CA3AF",
                  padding: "0.25rem",
                }}
              >
                <FaTimes size={18} />
              </button>
            </div>

            {/* Patient Info */}
            <div
              style={{
                background: "#F3F4F6",
                borderRadius: "12px",
                padding: "1rem",
                marginBottom: "1.5rem",
              }}
            >
              <p
                style={{
                  margin: "0 0 0.25rem",
                  fontSize: "0.75rem",
                  color: "#6B7280",
                  textTransform: "uppercase",
                  fontWeight: 600,
                  letterSpacing: "0.05em",
                }}
              >
                Patient
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: "1.125rem",
                  fontWeight: 700,
                  color: "#1F2937",
                }}
              >
                {aiResult.patientName}
              </p>
            </div>

            {/* Auto-Refresh Countdown */}
            {countdown !== null && countdown > 0 && (
              <div
                style={{
                  background:
                    "linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)",
                  borderRadius: "10px",
                  padding: "0.875rem",
                  marginBottom: "1.25rem",
                  border: "2px solid #BFDBFE",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                  }}
                >
                  <FaClock color="#1E40AF" size={14} />
                  <span
                    style={{
                      fontSize: "0.85rem",
                      fontWeight: 600,
                      color: "#1E40AF",
                    }}
                  >
                    Auto-assigning and refreshing in {countdown} second
                    {countdown !== 1 ? "s" : ""}
                  </span>
                </div>
                <span
                  style={{
                    background: "#1E40AF",
                    color: "#fff",
                    borderRadius: "50%",
                    width: "28px",
                    height: "28px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 700,
                    fontSize: "0.875rem",
                  }}
                >
                  {countdown}
                </span>
              </div>
            )}

            {/* Score Display */}
            <div
              style={{
                background:
                  aiResult.score >= 75
                    ? "linear-gradient(135deg, #D1FAE5 0%, #A7F3D0 100%)"
                    : aiResult.score >= 60
                      ? "linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)"
                      : "linear-gradient(135deg, #FEE2E2 0%, #FECACA 100%)",
                borderRadius: "16px",
                padding: "1.5rem",
                textAlign: "center",
                marginBottom: "1.25rem",
                border: `2px solid ${
                  aiResult.score >= 75
                    ? "#6EE7B7"
                    : aiResult.score >= 60
                      ? "#FCD34D"
                      : "#FCA5A5"
                }`,
              }}
            >
              <p
                style={{
                  margin: "0 0 0.4rem",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  color:
                    aiResult.score >= 75
                      ? "#065F46"
                      : aiResult.score >= 60
                        ? "#92400E"
                        : "#991B1B",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Pronunciation Score
              </p>
              <div
                style={{
                  fontSize: "3rem",
                  fontWeight: 800,
                  color:
                    aiResult.score >= 75
                      ? "#047857"
                      : aiResult.score >= 60
                        ? "#D97706"
                        : "#DC2626",
                  lineHeight: 1,
                  marginBottom: "0.25rem",
                }}
              >
                {aiResult.score}
                <span style={{ fontSize: "1.5rem" }}>%</span>
              </div>
              {aiResult.textAccuracy !== undefined && (
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.75rem",
                    color:
                      aiResult.score >= 75
                        ? "#065F46"
                        : aiResult.score >= 60
                          ? "#92400E"
                          : "#991B1B",
                  }}
                >
                  Text Accuracy: {aiResult.textAccuracy}%
                </p>
              )}
            </div>

            {/* Transcript */}
            {aiResult.transcript && (
              <div
                style={{
                  background: "#F8FAFC",
                  borderRadius: "10px",
                  padding: "0.875rem",
                  marginBottom: "1.25rem",
                  border: "1px solid #E2E8F0",
                }}
              >
                <p
                  style={{
                    margin: "0 0 0.4rem",
                    fontSize: "0.7rem",
                    fontWeight: 600,
                    color: "#64748B",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  📝 Transcript
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.875rem",
                    color: "#1E293B",
                    fontStyle: "italic",
                    lineHeight: 1.5,
                  }}
                >
                  "{aiResult.transcript}"
                </p>
              </div>
            )}

            {/* Exercise Recommendation */}
            <div
              style={{
                background: aiResult.recommendation.bg,
                borderRadius: "12px",
                padding: "1rem",
                marginBottom: "1.25rem",
                border: `2px solid ${aiResult.recommendation.color}40`,
              }}
            >
              <p
                style={{
                  margin: "0 0 0.35rem",
                  fontSize: "0.7rem",
                  fontWeight: 600,
                  color: aiResult.recommendation.color,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                }}
              >
                <FaBullseye size={11} /> Recommended Exercise Level
              </p>
              <p
                style={{
                  margin: "0 0 0.5rem",
                  fontSize: "1rem",
                  fontWeight: 700,
                  color: aiResult.recommendation.color,
                }}
              >
                {aiResult.recommendation.level}
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: "0.85rem",
                  color: aiResult.recommendation.color,
                  lineHeight: 1.5,
                }}
              >
                {aiResult.recommendation.message}
              </p>
            </div>

            {/* Issues */}
            {aiResult.issues && aiResult.issues.length > 0 && (
              <div
                style={{
                  background: "#FEF3C7",
                  borderRadius: "10px",
                  padding: "0.875rem",
                  marginBottom: "1.25rem",
                  border: "1px solid #FCD34D",
                }}
              >
                <p
                  style={{
                    margin: "0 0 0.5rem",
                    fontSize: "0.7rem",
                    fontWeight: 600,
                    color: "#92400E",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  ⚠️ Areas for Improvement
                </p>
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: "1.25rem",
                    fontSize: "0.8rem",
                    color: "#78350F",
                    lineHeight: 1.6,
                  }}
                >
                  {aiResult.issues.map((issue, idx) => (
                    <li key={idx} style={{ marginBottom: "0.25rem" }}>
                      {issue}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Suggested Exercises */}
            <div
              style={{
                background: "#EFF6FF",
                borderRadius: "12px",
                padding: "1rem",
                marginBottom: "1.25rem",
                border: "2px solid #BFDBFE",
              }}
            >
              <p
                style={{
                  margin: "0 0 0.75rem",
                  fontSize: "0.7rem",
                  fontWeight: 600,
                  color: "#1E40AF",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                }}
              >
                <FaDumbbell size={11} /> Suggested Exercises (
                {aiResult.recommendation.level})
              </p>
              {aiResult.suggestedExercises &&
              aiResult.suggestedExercises.length > 0 ? (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.5rem",
                  }}
                >
                  {aiResult.suggestedExercises.map((ex) => (
                    <label
                      key={ex.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.75rem",
                        padding: "0.75rem",
                        background: "#fff",
                        borderRadius: "8px",
                        border: aiResult.selectedExercises?.includes(ex.id)
                          ? "2px solid #4F46E5"
                          : "1px solid #E5E7EB",
                        cursor: "pointer",
                        transition: "all 0.2s",
                      }}
                      onMouseEnter={(e) => {
                        if (!aiResult.selectedExercises?.includes(ex.id)) {
                          e.currentTarget.style.borderColor = "#4F46E5";
                          e.currentTarget.style.background = "#F9FAFB";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!aiResult.selectedExercises?.includes(ex.id)) {
                          e.currentTarget.style.borderColor = "#E5E7EB";
                          e.currentTarget.style.background = "#fff";
                        }
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={
                          aiResult.selectedExercises?.includes(ex.id) || false
                        }
                        onChange={(e) => {
                          const selected = aiResult.selectedExercises || [];
                          if (e.target.checked) {
                            setAiResult({
                              ...aiResult,
                              selectedExercises: [...selected, ex.id],
                            });
                          } else {
                            setAiResult({
                              ...aiResult,
                              selectedExercises: selected.filter(
                                (id) => id !== ex.id,
                              ),
                            });
                          }
                        }}
                        style={{
                          width: "18px",
                          height: "18px",
                          cursor: "pointer",
                          accentColor: "#4F46E5",
                        }}
                      />
                      <div style={{ flex: 1 }}>
                        <p
                          style={{
                            margin: "0 0 0.2rem",
                            fontSize: "0.875rem",
                            fontWeight: 600,
                            color: "#111827",
                          }}
                        >
                          {ex.name}
                        </p>
                        <p
                          style={{
                            margin: 0,
                            fontSize: "0.75rem",
                            color: "#6B7280",
                          }}
                        >
                          {ex.category} • {ex.duration_minutes} min • Target ≥
                          {ex.target_score_min}%
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              ) : (
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.85rem",
                    color: "#6B7280",
                    fontStyle: "italic",
                  }}
                >
                  No {aiResult.recommendation.level} exercises available. Create
                  some or select from all exercises.
                </p>
              )}
            </div>

            {/* Assignment Notes */}
            <div style={{ marginBottom: "1.25rem" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  color: "#374151",
                  marginBottom: "0.5rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                📋 Assignment Notes
              </label>
              <textarea
                value={aiResult.assignmentNotes || ""}
                onChange={(e) =>
                  setAiResult({ ...aiResult, assignmentNotes: e.target.value })
                }
                placeholder="Add notes for patient assignment..."
                rows={3}
                style={{
                  width: "100%",
                  border: "1px solid #D1D5DB",
                  borderRadius: "8px",
                  padding: "0.75rem",
                  fontSize: "0.875rem",
                  outline: "none",
                  background: "#FAFAFA",
                  boxSizing: "border-box",
                  fontFamily: "inherit",
                  resize: "vertical",
                }}
              />
            </div>

            {/* Action Buttons */}
            <div style={{ display: "flex", gap: "0.75rem" }}>
              <button
                onClick={async () => {
                  const selectedCount = aiResult.selectedExercises?.length || 0;
                  if (selectedCount === 0) {
                    alert("Please select at least one exercise to assign.");
                    return;
                  }

                  try {
                    setAssigning(true);

                    // Clear the auto-refresh timer since we're manually assigning
                    if (autoRefreshTimerRef.current) {
                      clearTimeout(autoRefreshTimerRef.current);
                      autoRefreshTimerRef.current = null;
                    }

                    const patient = patients.find(
                      (p) => p.id === aiResult.patientId,
                    );

                    // Assign each selected exercise
                    for (const exerciseId of aiResult.selectedExercises) {
                      const exercise = exercises.find(
                        (e) => e.id === exerciseId,
                      );
                      await therapistAPI.assignExercise(exerciseId, {
                        patient_id: aiResult.patientId,
                        patient_name:
                          patient?.full_name || aiResult.patientName,
                        notes: aiResult.assignmentNotes || "",
                      });
                    }

                    alert(
                      `✅ Successfully assigned ${selectedCount} exercise${selectedCount > 1 ? "s" : ""} to ${aiResult.patientName}!`,
                    );

                    // Refresh page after manual assignment
                    window.location.reload();
                  } catch (err) {
                    console.error("Assignment error:", err);
                    alert(
                      "Failed to assign exercises: " +
                        (err.response?.data?.message || err.message),
                    );
                  } finally {
                    setAssigning(false);
                  }
                }}
                disabled={assigning || !aiResult.selectedExercises?.length}
                style={{
                  flex: 1,
                  background:
                    assigning || !aiResult.selectedExercises?.length
                      ? "#9CA3AF"
                      : "#10B981",
                  color: "#fff",
                  border: "none",
                  borderRadius: "10px",
                  padding: "0.875rem",
                  fontWeight: 600,
                  fontSize: "0.9375rem",
                  cursor:
                    assigning || !aiResult.selectedExercises?.length
                      ? "not-allowed"
                      : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.5rem",
                }}
              >
                {assigning ? (
                  "Assigning..."
                ) : (
                  <>
                    <FaCheck /> Approve & Assign (
                    {aiResult.selectedExercises?.length || 0})
                  </>
                )}
              </button>
              <button
                onClick={closeAiResultModal}
                disabled={assigning}
                style={{
                  background: "#F3F4F6",
                  color: "#374151",
                  border: "1px solid #D1D5DB",
                  borderRadius: "10px",
                  padding: "0.875rem 1.5rem",
                  fontWeight: 600,
                  fontSize: "0.9375rem",
                  cursor: assigning ? "not-allowed" : "pointer",
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Exercise Grid ── */
function ExerciseGrid({
  exercises,
  patients,
  onAssign,
  onDetail,
  onEdit,
  onDelete,
  showActions,
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
        gap: "1rem",
      }}
    >
      {exercises.map((ex) => (
        <div
          key={ex.id}
          style={{
            background: "#fff",
            borderRadius: "12px",
            border: "1px solid #E5E7EB",
            padding: "1.25rem",
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            display: "flex",
            flexDirection: "column",
            gap: "0.6rem",
            transition: "box-shadow 0.2s",
            cursor: "pointer",
          }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.boxShadow = "0 4px 14px rgba(0,0,0,0.08)")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.04)")
          }
        >
          {/* Top row */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
            }}
          >
            <h4
              style={{
                margin: 0,
                fontSize: "0.9375rem",
                fontWeight: 700,
                color: "#111827",
                lineHeight: 1.3,
                flex: 1,
                paddingRight: "0.5rem",
              }}
            >
              {ex.name}
            </h4>
            <div style={{ display: "flex", gap: "0.3rem", flexShrink: 0 }}>
              {showActions && onEdit && !ex.built_in && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(ex);
                  }}
                  style={iconBtnStyle}
                  title="Edit"
                >
                  <FaEdit size={12} color="#6B7280" />
                </button>
              )}
              {showActions && onDelete && !ex.built_in && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(ex);
                  }}
                  style={{ ...iconBtnStyle, borderColor: "#FCA5A5" }}
                  title="Delete"
                >
                  <FaTrash size={12} color="#EF4444" />
                </button>
              )}
            </div>
          </div>

          {/* Badges */}
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            <CatBadge c={ex.category} />
            <DiffBadge d={ex.difficulty} />
          </div>

          <p
            style={{
              margin: 0,
              fontSize: "0.82rem",
              color: "#6B7280",
              lineHeight: 1.55,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {ex.description}
          </p>

          {/* Meta row */}
          <div
            style={{
              display: "flex",
              gap: "1rem",
              fontSize: "0.78rem",
              color: "#9CA3AF",
            }}
          >
            <span
              style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}
            >
              <FaClock size={10} /> {ex.duration_minutes} min
            </span>
            <span
              style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}
            >
              <FaBullseye size={10} /> ≥{ex.target_score_min}%
            </span>
            {ex.assignment_count > 0 && (
              <span
                style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}
              >
                <FaUserPlus size={10} /> {ex.assignment_count} assigned
              </span>
            )}
          </div>

          {/* Action buttons */}
          <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.25rem" }}>
            <button
              onClick={() => onDetail(ex)}
              style={{
                flex: 1,
                fontSize: "0.8rem",
                fontWeight: 600,
                padding: "0.45rem 0",
                borderRadius: "7px",
                border: "1px solid #E5E7EB",
                background: "#F9FAFB",
                color: "#374151",
                cursor: "pointer",
              }}
            >
              View Details
            </button>
            <button
              onClick={() => onAssign(ex)}
              style={{
                flex: 1,
                fontSize: "0.8rem",
                fontWeight: 600,
                padding: "0.45rem 0",
                borderRadius: "7px",
                border: "none",
                background: "#4F46E5",
                color: "#fff",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.3rem",
              }}
            >
              <FaUserPlus size={10} /> Assign
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Helpers ── */
function CatBadge({ c }) {
  const color = CAT_COLORS[c] || "#4F46E5";
  return (
    <span
      style={{
        fontSize: "0.73rem",
        fontWeight: 600,
        padding: "0.2rem 0.6rem",
        borderRadius: "999px",
        background: color + "18",
        color,
        border: `1px solid ${color}40`,
      }}
    >
      {c}
    </span>
  );
}

function DiffBadge({ d }) {
  const s = DIFF_COLORS[d] || DIFF_COLORS.Beginner;
  return (
    <span
      style={{
        fontSize: "0.73rem",
        fontWeight: 600,
        padding: "0.2rem 0.6rem",
        borderRadius: "999px",
        background: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
      }}
    >
      {d}
    </span>
  );
}

function Modal({ onClose, title, children, wide }) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.45)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: "1rem",
      }}
    >
      <div
        style={{
          background: "#fff",
          borderRadius: "14px",
          padding: "1.75rem",
          width: "100%",
          maxWidth: wide ? 680 : 440,
          maxHeight: "90vh",
          overflowY: "auto",
          boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "1.25rem",
          }}
        >
          <h3
            style={{
              margin: 0,
              fontSize: "1.0625rem",
              fontWeight: 700,
              color: "#111827",
            }}
          >
            {title}
          </h3>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "#9CA3AF",
              padding: "0.25rem",
            }}
          >
            <FaTimes size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const labelStyle = {
  display: "block",
  fontSize: "0.8rem",
  fontWeight: 600,
  color: "#374151",
  marginBottom: "0.35rem",
};
const inputStyle = {
  width: "100%",
  border: "1px solid #D1D5DB",
  borderRadius: "7px",
  padding: "0.5rem 0.75rem",
  fontSize: "0.875rem",
  outline: "none",
  background: "#FAFAFA",
  boxSizing: "border-box",
  fontFamily: "inherit",
};
const primaryBtnStyle = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  background: "#4F46E5",
  color: "#fff",
  border: "none",
  borderRadius: "7px",
  padding: "0.55rem 1.25rem",
  fontWeight: 600,
  fontSize: "0.875rem",
  cursor: "pointer",
};
const cancelBtnStyle = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  background: "#fff",
  color: "#374151",
  border: "1px solid #D1D5DB",
  borderRadius: "7px",
  padding: "0.55rem 1.25rem",
  fontWeight: 600,
  fontSize: "0.875rem",
  cursor: "pointer",
};
const iconBtnStyle = {
  background: "#fff",
  border: "1px solid #E5E7EB",
  borderRadius: "6px",
  padding: "0.3rem 0.4rem",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};
