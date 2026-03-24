import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { adminAPI } from "../services/api";
import { format, parseISO } from "date-fns";
import {
  FaShieldAlt,
  FaDatabase,
  FaChartLine,
  FaExclamationTriangle,
  FaCheckCircle,
  FaUsers,
  FaUserMd,
  FaClipboardList,
  FaLock,
  FaServer,
} from "react-icons/fa";
import AdminSidebar from "../components/layout/AdminSidebar";
import SecurityBadge from "../components/SecurityBadge";
import "../styles/dashboard.css";

/**
 * Admin Dashboard - Main Overview Page
 *
 * AI Model Integration:
 * - Currently shows untrained AI model stats (default state)
 * - To simulate a trained model for testing, modify the aiModel state in fetchDashboardData():
 *   aiModel: {
 *     isTrained: true,
 *     status: 'Ready',
 *     trainingProgress: 100,
 *     accuracy: 95.8,
 *     lastUpdated: '2026-02-27T10:30:00Z'
 *   }
 * - When backend AI endpoint is ready, uncomment the API call in fetchDashboardData()
 */

const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    users: [],
    auditLogs: [],
    stats: {
      totalPatients: 0,
      activeTherapists: 0,
      totalSessions: 0,
      totalUsers: 0,
    },
    recentActivity: {},
    aiModel: {
      isTrained: false,
      status: "Not Trained",
      trainingProgress: 0,
      accuracy: null,
      lastUpdated: null,
      processedSessions: 0,
      successRate: 0,
    },
    systemMetrics: {
      avgResponseTime: 45,
      requestsLast24h: 0,
      databaseRecords: 0,
    },
  });
  const [timeRange, setTimeRange] = useState("24h");
  const [securityStatus, setSecurityStatus] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch all data in parallel
      const [usersResponse, statsResponse, auditResponse] = await Promise.all([
        adminAPI.getUsers(1, 1000), // Get all users (high limit)
        adminAPI.getStats(),
        adminAPI.getAuditLogs({ limit: 20, page: 1 }),
        // TODO: Add AI model stats when backend endpoint is ready
        // adminAPI.getAIModelStats()
      ]);

      // Fetch security status separately (non-blocking)
      adminAPI
        .getSecurityStatus()
        .then((r) => setSecurityStatus(r.data))
        .catch(() => {});

      const users = usersResponse.data?.users || [];
      const statsData = statsResponse.data || {};
      const auditLogs = auditResponse.data?.logs || [];

      // TODO: When AI training is implemented, fetch real AI stats from backend
      // Example of what the AI stats should look like when trained:
      // const aiModelData = aiResponse.data || {};
      // aiModel: {
      //     isTrained: aiModelData.isTrained || false,
      //     status: aiModelData.status || 'Not Trained',
      //     trainingProgress: aiModelData.trainingProgress || 0,
      //     accuracy: aiModelData.accuracy || null,
      //     lastUpdated: aiModelData.lastUpdated || null
      // }

      setDashboardData({
        users,
        auditLogs,
        stats: {
          totalPatients: statsData.users?.patients || 0,
          activeTherapists: statsData.users?.therapists || 0,
          totalSessions: statsData.sessions?.total || 0,
          totalUsers: statsData.users?.total || 0,
        },
        recentActivity: statsData.recentActivity || {},
        aiModel: {
          isTrained: statsData.aiModel?.isTrained || false,
          status: statsData.aiModel?.status || "Not Trained",
          trainingProgress: statsData.aiModel?.trainingProgress || 0,
          accuracy: statsData.aiModel?.accuracy || null,
          lastUpdated: statsData.aiModel?.lastUpdated || null,
          processedSessions: statsData.aiModel?.processedSessions || 0,
          successRate: statsData.aiModel?.successRate || 0,
        },
        systemMetrics: {
          avgResponseTime: statsData.systemMetrics?.avgResponseTime || 45,
          requestsLast24h: statsData.systemMetrics?.requestsLast24h || 0,
          databaseRecords: statsData.systemMetrics?.databaseRecords || 0,
        },
      });
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const statusLower = status?.toLowerCase();
    if (statusLower === "success") return "badge-success";
    if (statusLower === "blocked") return "badge-danger";
    return "badge-secondary";
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <AdminSidebar />
        <div className="loading-container">
          <div className="spinner"></div>
          <p style={{ marginTop: "1rem", color: "#6C757D" }}>
            Loading dashboard...
          </p>
        </div>
      </div>
    );
  }

  const formatAuditLog = (log) => {
    const timestamp = log.created_at
      ? format(parseISO(log.created_at), "yyyy-MM-dd HH:mm:ss")
      : "N/A";
    const admin = log.user?.full_name || "System";
    const action =
      log.action?.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()) ||
      "Unknown";
    const details = log.ip_address ? ` (IP: ${log.ip_address})` : "";
    return {
      timestamp,
      admin,
      action: action + details,
      status: log.details?.response_status >= 400 ? "error" : "success",
    };
  };

  const auditMetrics = dashboardData.auditLogs.slice(0, 10).map(formatAuditLog);

  return (
    <div className="dashboard-container">
      <AdminSidebar />
      <div
        className="dashboard-main"
        style={{ overflowX: "hidden", minWidth: 0 }}
      >
        {/* Header */}
        <div className="dashboard-header">
          <div className="header-left">
            <h1>Admin Dashboard</h1>
            <p className="header-welcome">
              <span
                className="badge badge-success"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.3rem",
                  width: "fit-content",
                }}
              >
                <FaLock size={12} /> HIPAA COMPLIANT
              </span>{" "}
              Monitoring AI infrastructure and user access levels.
            </p>
          </div>
          <div className="header-right">
            <div className="user-profile">
              <div className="user-avatar" style={{ background: "#EF4444" }}>
                {user?.full_name?.charAt(0) || "A"}
              </div>
              <div className="user-info">
                <div className="user-name">
                  {user?.full_name || "Administrator"}
                </div>
                <div className="user-role">Admin</div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-4 mb-4" style={{ gap: "0.75rem" }}>
          <div className="stat-card" style={{ padding: "1rem" }}>
            <div className="stat-icon">
              <FaUsers size={24} color="#0066FF" />
            </div>
            <h3 className="stat-value">
              {dashboardData.stats.totalPatients.toLocaleString()}
            </h3>
            <p className="stat-label">Total Patients</p>
            <span className="stat-change positive">Active</span>
          </div>
          <div className="stat-card" style={{ padding: "1rem" }}>
            <div className="stat-icon">
              <FaUserMd size={24} color="#10B981" />
            </div>
            <h3 className="stat-value">
              {dashboardData.stats.activeTherapists}
            </h3>
            <p className="stat-label">Active Therapists</p>
            <span className="stat-change positive">Online</span>
          </div>
          <div className="stat-card" style={{ padding: "1rem" }}>
            <div className="stat-icon">
              <FaClipboardList size={24} color="#F59E0B" />
            </div>
            <h3 className="stat-value">
              {dashboardData.stats.totalSessions.toLocaleString()}
            </h3>
            <p className="stat-label">Total Sessions</p>
            <span className="stat-change positive">All time</span>
          </div>
          <div
            className="stat-card"
            style={{
              background: "linear-gradient(135deg, #EF4444 0%, #DC2626 100%)",
              color: "white",
            }}
          >
            <div className="stat-icon">
              <FaLock size={24} color="white" />
            </div>
            <h3 className="stat-value" style={{ color: "white" }}>
              {dashboardData.stats.totalUsers}
            </h3>
            <p
              className="stat-label"
              style={{ color: "rgba(255,255,255,0.9)" }}
            >
              Total Users
            </p>
            <span
              className="text-small"
              style={{ color: "rgba(255,255,255,0.8)" }}
            >
              System-wide
            </span>
          </div>
        </div>

        {/* ── Security Overview Panel ── */}
        <div className="card mb-4" style={{ border: "1px solid #E0E7FF" }}>
          <div
            className="card-header"
            style={{
              background: "linear-gradient(90deg,#0066FF 0%,#4F46E5 100%)",
              borderRadius: "12px 12px 0 0",
              padding: "0.875rem 1.25rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}
              >
                <FaShieldAlt size={16} color="#fff" />
                <h5
                  className="card-title mb-0"
                  style={{ color: "#fff", fontSize: "0.9375rem" }}
                >
                  Security Overview
                </h5>
              </div>
              <div style={{ display: "flex", gap: "0.4rem" }}>
                <SecurityBadge
                  type="jwt"
                  style={{
                    background: "rgba(255,255,255,0.15)",
                    borderColor: "rgba(255,255,255,0.3)",
                    color: "#fff",
                  }}
                />
                <SecurityBadge
                  type="rbac"
                  style={{
                    background: "rgba(255,255,255,0.15)",
                    borderColor: "rgba(255,255,255,0.3)",
                    color: "#fff",
                  }}
                />
              </div>
            </div>
          </div>
          <div className="card-body" style={{ padding: "1.25rem" }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))",
                gap: "0.875rem",
                marginBottom: "1.25rem",
              }}
            >
              {/* DB Status */}
              <SecurityStatusItem
                icon="🗂️"
                label="Database"
                value={
                  securityStatus?.dbStatus === "connected"
                    ? "Connected"
                    : securityStatus
                      ? "Disconnected"
                      : "Checking…"
                }
                ok={securityStatus?.dbStatus === "connected"}
              />
              {/* JWT */}
              <SecurityStatusItem
                icon="🔐"
                label="JWT Auth"
                value="Active"
                ok={true}
              />
              {/* Encryption */}
              <SecurityStatusItem
                icon="🔏"
                label="AES-256 Encryption"
                value={securityStatus?.encryptionStatus || "AES-256 active"}
                ok={true}
              />
              {/* Helmet */}
              <SecurityStatusItem
                icon="🛡️"
                label="Security Headers"
                value="Helmet applied"
                ok={true}
              />
              {/* RBAC */}
              <SecurityStatusItem
                icon="👥"
                label="RBAC"
                value="Role controls active"
                ok={true}
              />
              {/* HTTPS */}
              <SecurityStatusItem
                icon="🌐"
                label="Transport"
                value={
                  securityStatus?.httpsEnforced
                    ? "HTTPS enforced"
                    : "HTTP (dev mode)"
                }
                ok={securityStatus?.httpsEnforced}
                neutral={!securityStatus?.httpsEnforced}
              />
            </div>

            {/* Counters row */}
            <div
              style={{
                display: "flex",
                gap: "1rem",
                flexWrap: "wrap",
                padding: "0.875rem",
                background: "#F8FAFF",
                borderRadius: "10px",
                marginBottom:
                  securityStatus?.recentEvents?.length > 0 ? "1.25rem" : 0,
              }}
            >
              <SecurityCounter
                label="Audit Log Events"
                value={securityStatus?.auditLogCount ?? "…"}
                color="#0066FF"
              />
              <SecurityCounter
                label="Failed Logins (24 h)"
                value={securityStatus?.failedLoginsLast24h ?? "…"}
                color={
                  securityStatus?.failedLoginsLast24h > 5
                    ? "#EF4444"
                    : "#10B981"
                }
              />
              <SecurityCounter
                label="Registered Users"
                value={securityStatus?.totalUsers ?? "…"}
                color="#7C3AED"
              />
            </div>

            {/* Recent security events */}
            {securityStatus?.recentEvents?.length > 0 && (
              <div>
                <p
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    color: "#6B7280",
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                    margin: "0 0 0.6rem",
                  }}
                >
                  Recent Security Events
                </p>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.3rem",
                    maxHeight: 180,
                    overflowY: "auto",
                  }}
                >
                  {securityStatus.recentEvents.map((ev) => (
                    <div
                      key={ev.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.75rem",
                        padding: "0.4rem 0.7rem",
                        background: "#fff",
                        border: "1px solid #E5E7EB",
                        borderRadius: "7px",
                        fontSize: "0.78rem",
                      }}
                    >
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          background:
                            ev.action?.includes("failed") ||
                            ev.action?.includes("FAIL")
                              ? "#EF4444"
                              : "#10B981",
                          flexShrink: 0,
                        }}
                      />
                      <span
                        style={{ flex: 1, color: "#374151", fontWeight: 500 }}
                      >
                        {ev.action?.replace(/_/g, " ")}
                      </span>
                      <span style={{ color: "#9CA3AF", flexShrink: 0 }}>
                        {ev.ip || "—"}
                      </span>
                      <span
                        style={{
                          color: "#9CA3AF",
                          flexShrink: 0,
                          minWidth: 100,
                          textAlign: "right",
                        }}
                      >
                        {ev.time
                          ? new Date(ev.time).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : ""}{" "}
                        {ev.time
                          ? new Date(ev.time).toLocaleDateString([], {
                              month: "short",
                              day: "numeric",
                            })
                          : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="two-columns" style={{ minWidth: 0 }}>
          {/* Left Column - System Health & Audit Logs */}
          <div style={{ minWidth: 0, overflow: "hidden" }}>
            {/* System Health */}
            <div className="mb-4">
              <p
                className="text-tiny text-muted fw-semibold mb-3"
                style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
              >
                <FaServer size={12} /> SYSTEM HEALTH
              </p>
              <div className="grid grid-2 mb-3">
                {/* AI Performance Card */}
                <div
                  className="card h-100 d-flex flex-column justify-content-between"
                  style={{ padding: "1rem" }}
                >
                  <div>
                    <div className="d-flex align-items-center gap-2 mb-3">
                      <FaChartLine
                        color={
                          dashboardData.aiModel.isTrained
                            ? "#10B981"
                            : "#0066FF"
                        }
                        size={20}
                      />
                      <h6 className="mb-0">AI Performance</h6>
                    </div>
                    <div className="mb-2">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="text-tiny text-muted">
                          Model Status
                        </span>
                        <span
                          className={`badge ${dashboardData.aiModel.isTrained ? "badge-success" : "badge-warning"}`}
                          style={{ fontSize: "0.7rem" }}
                        >
                          {dashboardData.aiModel.status}
                        </span>
                      </div>
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="text-tiny text-muted">
                          Processed Sessions
                        </span>
                        <span className="text-small fw-semibold">
                          {dashboardData.aiModel.processedSessions}
                        </span>
                      </div>
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="text-tiny text-muted">
                          Avg Accuracy
                        </span>
                        <span
                          className={`text-small ${dashboardData.aiModel.accuracy ? "fw-semibold" : "text-muted"}`}
                        >
                          {dashboardData.aiModel.accuracy
                            ? `${dashboardData.aiModel.accuracy}%`
                            : "N/A"}
                        </span>
                      </div>
                      <div className="d-flex justify-content-between align-items-center">
                        <span className="text-tiny text-muted">
                          Success Rate
                        </span>
                        <span
                          className="text-small fw-semibold"
                          style={{ color: "#10B981" }}
                        >
                          {dashboardData.aiModel.successRate}%
                        </span>
                      </div>
                    </div>
                    {/* Progress Bar */}
                    <div
                      style={{
                        width: "100%",
                        height: "4px",
                        background: "#E9ECEF",
                        borderRadius: "2px",
                        marginTop: "0.5rem",
                      }}
                    >
                      <div
                        style={{
                          width: `${dashboardData.aiModel.trainingProgress}%`,
                          height: "100%",
                          background: dashboardData.aiModel.isTrained
                            ? "#10B981"
                            : "#0066FF",
                          borderRadius: "2px",
                          transition: "width 0.3s ease",
                        }}
                      ></div>
                    </div>
                  </div>
                  <p className="text-tiny text-muted mt-2 mb-0">
                    {dashboardData.aiModel.isTrained
                      ? "AI model ready for speech analysis"
                      : "AI model requires training data to begin"}
                  </p>
                </div>

                {/* Database Card */}
                <div
                  className="card h-100 d-flex flex-column justify-content-between"
                  style={{ padding: "1rem" }}
                >
                  <div>
                    <div className="d-flex align-items-center gap-2 mb-3">
                      <FaDatabase color="#10B981" size={20} />
                      <h6 className="mb-0">Database</h6>
                    </div>
                    <div className="mb-2">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="text-tiny text-muted">Connection</span>
                        <span
                          className="badge badge-success"
                          style={{ fontSize: "0.7rem" }}
                        >
                          ● Connected
                        </span>
                      </div>
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="text-tiny text-muted">
                          Total Records
                        </span>
                        <span className="text-small fw-semibold">
                          {(
                            dashboardData.stats.totalUsers +
                            dashboardData.stats.totalSessions
                          ).toLocaleString()}
                        </span>
                      </div>
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="text-tiny text-muted">Users</span>
                        <span className="text-small">
                          {dashboardData.stats.totalUsers} accounts
                        </span>
                      </div>
                      <div className="d-flex justify-content-between align-items-center">
                        <span className="text-tiny text-muted">Sessions</span>
                        <span className="text-small">
                          {dashboardData.stats.totalSessions} records
                        </span>
                      </div>
                    </div>
                    <div
                      className="d-flex justify-content-between align-items-center"
                      style={{
                        marginTop: "0.5rem",
                        padding: "0.5rem",
                        background: "#F0FDF4",
                        borderRadius: "4px",
                      }}
                    >
                      <span className="text-tiny" style={{ color: "#10B981" }}>
                        Avg Response Time
                      </span>
                      <span
                        className="text-small fw-semibold"
                        style={{ color: "#10B981" }}
                      >
                        {dashboardData.systemMetrics.avgResponseTime}ms
                      </span>
                    </div>
                  </div>
                  <p className="text-tiny text-muted mt-2 mb-0">
                    MariaDB • Optimized for HIPAA compliance
                  </p>
                </div>
              </div>
            </div>

            {/* System Audit Logs */}
            <div className="card" id="audit-logs-section">
              <div className="card-header">
                <h5 className="card-title">System Audit Logs</h5>
                <div className="d-flex gap-2 align-items-center">
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={fetchDashboardData}
                    title="Refresh audit logs"
                  >
                    ↻ Refresh
                  </button>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => navigate("/admin/audit-logs")}
                  >
                    View All
                  </button>
                </div>
              </div>
              <div className="card-body">
                <div className="table-container">
                  <table className="table" style={{ fontSize: "0.8rem" }}>
                    <thead>
                      <tr>
                        <th
                          style={{
                            fontSize: "0.7rem",
                            padding: "0.4rem 0.6rem",
                          }}
                        >
                          TIME
                        </th>
                        <th
                          style={{
                            fontSize: "0.7rem",
                            padding: "0.4rem 0.6rem",
                          }}
                        >
                          USER
                        </th>
                        <th
                          style={{
                            fontSize: "0.7rem",
                            padding: "0.4rem 0.6rem",
                          }}
                        >
                          ACTION
                        </th>
                        <th
                          style={{
                            fontSize: "0.7rem",
                            padding: "0.4rem 0.6rem",
                          }}
                        >
                          ST
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditMetrics.map((log, index) => (
                        <tr key={index}>
                          <td
                            className="text-muted"
                            style={{
                              fontSize: "0.75rem",
                              padding: "0.4rem 0.6rem",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {log.timestamp}
                          </td>
                          <td
                            style={{
                              padding: "0.4rem 0.6rem",
                              maxWidth: 90,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {log.admin}
                          </td>
                          <td
                            style={{
                              padding: "0.4rem 0.6rem",
                              maxWidth: 140,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {log.action}
                          </td>
                          <td style={{ padding: "0.4rem 0.6rem" }}>
                            <span
                              className={`badge ${getStatusColor(log.status)}`}
                              style={{
                                fontSize: "0.65rem",
                                padding: "2px 5px",
                              }}
                            >
                              {log.status.toUpperCase()}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Security & Access Control */}
          <div>
            <div className="mb-4">
              <p
                className="text-tiny text-muted fw-semibold mb-3"
                style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
              >
                <FaLock size={12} /> SECURITY & ACCESS
              </p>

              {/* Secure Data Shield */}
              <div
                className="card mb-4"
                style={{
                  background:
                    "linear-gradient(135deg, #0066FF 0%, #0052CC 100%)",
                  color: "white",
                  marginBottom: "1.5rem",
                }}
              >
                <div
                  className="card-header"
                  style={{
                    borderBottom: "1px solid rgba(255,255,255,0.2)",
                    paddingBottom: "1rem",
                  }}
                >
                  <div className="d-flex align-items-center gap-2">
                    <FaShieldAlt size={24} />
                    <h5 className="card-title mb-0" style={{ color: "white" }}>
                      Secure Data Shield
                    </h5>
                  </div>
                </div>
                <div className="card-body">
                  <div className="mb-3">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="text-small">AES-256 Encryption</span>
                      <span className="badge badge-success">ACTIVE</span>
                    </div>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="text-small">Total Users</span>
                      <span className="text-small">
                        {dashboardData.stats.totalUsers}
                      </span>
                    </div>
                    <div className="d-flex justify-content-between align-items-center">
                      <span className="text-small">HIPAA Compliant</span>
                      <span
                        className="text-small"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.3rem",
                        }}
                      >
                        <FaCheckCircle size={12} color="#10B981" /> Verified
                      </span>
                    </div>
                  </div>
                  <button
                    className="btn"
                    style={{
                      width: "100%",
                      background: "white",
                      color: "#0066FF",
                    }}
                    onClick={() => navigate("/admin/security")}
                  >
                    View Security Report
                  </button>
                </div>
              </div>
            </div>

            {/* Access Control */}
            <div className="card mb-4">
              <div className="card-header">
                <h5 className="card-title">User Activity (7 days)</h5>
              </div>
              <div className="card-body">
                <div
                  className="d-flex justify-content-between align-items-center mb-3 pb-3"
                  style={{ borderBottom: "1px solid #E9ECEF" }}
                >
                  <div>
                    <div className="text-tiny text-muted">User Logins</div>
                    <h6 className="mb-0 mt-1">
                      {dashboardData.recentActivity.user_login || 0}
                    </h6>
                  </div>
                  <span
                    className="badge badge-success"
                    style={{ fontSize: "0.9rem", padding: "0.5rem 0.75rem" }}
                  >
                    {dashboardData.recentActivity.user_login || 0}
                  </span>
                </div>
                <div
                  className="d-flex justify-content-between align-items-center mb-3 pb-3"
                  style={{ borderBottom: "1px solid #E9ECEF" }}
                >
                  <div>
                    <div className="text-tiny text-muted">Sessions Created</div>
                    <h6 className="mb-0 mt-1">
                      {dashboardData.recentActivity.session_created || 0}
                    </h6>
                  </div>
                  <span
                    className="badge badge-primary"
                    style={{ fontSize: "0.9rem", padding: "0.5rem 0.75rem" }}
                  >
                    {dashboardData.recentActivity.session_created || 0}
                  </span>
                </div>
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <div className="text-tiny text-muted">
                      Failed Login Attempts
                    </div>
                    <h6 className="mb-0 mt-1">
                      {dashboardData.recentActivity.failed_login_attempt || 0}
                    </h6>
                  </div>
                  <span
                    className="badge badge-warning"
                    style={{ fontSize: "0.9rem", padding: "0.5rem 0.75rem" }}
                  >
                    {dashboardData.recentActivity.failed_login_attempt || 0}
                  </span>
                </div>
              </div>
            </div>

            {/* Session Statistics */}
            <div className="card">
              <div className="card-header">
                <div className="d-flex align-items-center gap-2">
                  <FaChartLine size={18} color="#0066FF" />
                  <h5 className="card-title mb-0">Session Statistics</h5>
                </div>
              </div>
              <div className="card-body">
                <p className="text-tiny text-muted mb-3">
                  THERAPY SESSION OVERVIEW
                </p>
                <div
                  className="text-center p-4"
                  style={{ background: "#F8F9FA", borderRadius: "8px" }}
                >
                  <div className="mb-3">
                    <h2
                      className="mb-2"
                      style={{
                        color: "#0066FF",
                        fontSize: "2.5rem",
                        fontWeight: "bold",
                      }}
                    >
                      {dashboardData.stats.totalSessions.toLocaleString()}
                    </h2>
                    <p className="text-small text-muted mb-0">
                      Total therapy sessions recorded
                    </p>
                  </div>
                  <div className="text-small text-muted">
                    Avg:{" "}
                    {dashboardData.stats.totalPatients > 0
                      ? Math.round(
                          dashboardData.stats.totalSessions /
                            dashboardData.stats.totalPatients,
                        )
                      : 0}{" "}
                    sessions per patient
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          className="mt-4 d-flex justify-content-between align-items-center"
          style={{ padding: "1rem 0", borderTop: "1px solid #E9ECEF" }}
        >
          <div className="text-small text-muted">
            <span
              className="badge badge-success"
              style={{ marginRight: "0.5rem" }}
            >
              ●
            </span>
            System Online • API v2.4.1 • Last scan: 2 mins ago
          </div>
          <div className="text-tiny text-muted">
            Uptime: 00:59:32 (Last 3d) • © 2025 AI Therapy • Legal • Privacy
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;

/* ── Security panel helpers ── */
function SecurityStatusItem({ icon, label, value, ok, neutral = false }) {
  const color = neutral ? "#F59E0B" : ok ? "#10B981" : "#EF4444";
  return (
    <div
      style={{
        padding: "0.75rem",
        background: "#fff",
        border: "1px solid #E5E7EB",
        borderRadius: "10px",
        borderLeft: `3px solid ${color}`,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.4rem",
          marginBottom: "0.3rem",
        }}
      >
        <span style={{ fontSize: "0.95rem" }}>{icon}</span>
        <span
          style={{
            fontSize: "0.72rem",
            fontWeight: 700,
            color: "#6B7280",
            textTransform: "uppercase",
            letterSpacing: "0.04em",
          }}
        >
          {label}
        </span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
        <span
          style={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            background: color,
            flexShrink: 0,
          }}
        />
        <span
          style={{ fontSize: "0.82rem", fontWeight: 600, color: "#111827" }}
        >
          {value}
        </span>
      </div>
    </div>
  );
}

function SecurityCounter({ label, value, color }) {
  return (
    <div style={{ flex: 1, minWidth: 120 }}>
      <div
        style={{
          fontSize: "0.7rem",
          fontWeight: 700,
          color: "#9CA3AF",
          textTransform: "uppercase",
          letterSpacing: "0.04em",
          marginBottom: "0.2rem",
        }}
      >
        {label}
      </div>
      <div
        style={{ fontSize: "1.5rem", fontWeight: 800, color, lineHeight: 1 }}
      >
        {value}
      </div>
    </div>
  );
}
