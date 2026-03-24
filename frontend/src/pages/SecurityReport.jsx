import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaShieldAlt,
  FaExclamationTriangle,
  FaCheckCircle,
  FaBug,
  FaUserLock,
  FaNetworkWired,
  FaArrowLeft,
  FaSync,
  FaDownload,
  FaDatabase,
  FaLock,
  FaHistory,
  FaGlobe,
  FaBan,
  FaEye,
} from "react-icons/fa";
import { format } from "date-fns";
import toast from "react-hot-toast";
import { adminAPI } from "../services/api";
import AdminSidebar from "../components/layout/AdminSidebar";
import "../styles/dashboard.css";

const SecurityReport = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [securityData, setSecurityData] = useState({
    threatLevel: "LOW",
    lastScan: new Date(),
    totalThreats: 0,
    failedLoginsLast24h: 0,
    auditLogCount: 0,
    failedLogins: [],
    unauthorizedAccess: [],
    suspiciousIPs: [],
    securityEvents: [],
    systemHealth: {
      dbStatus: "—",
      jwtActive: false,
      encryptionStatus: "—",
      httpsEnforced: false,
      rbacActive: false,
    },
  });
  const [filter, setFilter] = useState("all"); // all, critical, warning, info

  useEffect(() => {
    fetchSecurityData();
  }, []);

  const fetchSecurityData = async () => {
    try {
      setLoading(true);
      const res = await adminAPI.getSecurityReport();
      const d = res.data;

      setSecurityData({
        threatLevel: d.threatLevel || "LOW",
        lastScan: new Date(d.lastScan),
        totalThreats: d.totalThreats || 0,
        failedLoginsLast24h: d.failedLoginsLast24h || 0,
        auditLogCount: d.auditLogCount || 0,
        failedLogins: (d.failedLogins || []).map((f) => ({
          id: f.id,
          username: f.username,
          ip: f.ip,
          timestamp: new Date(f.lastTime),
          attempts: f.attempts,
          status: f.status,
        })),
        unauthorizedAccess: (d.unauthorizedAccess || []).map((u) => ({
          id: u.id,
          type: u.type,
          ip: u.ip,
          endpoint: u.endpoint,
          timestamp: new Date(u.timestamp),
          severity: u.severity,
          action: u.action,
          user: u.user,
        })),
        suspiciousIPs: (d.suspiciousIPs || []).map((ip) => ({
          ip: ip.ip,
          requests: ip.requests,
          failedAttempts: ip.failedAttempts || 0,
          lastSeen: new Date(ip.lastSeen),
          threatLevel: ip.threatLevel,
          blocked: ip.blocked,
        })),
        securityEvents: (d.securityEvents || []).map((e) => ({
          id: e.id,
          type: e.type,
          event: e.event,
          details: e.details,
          ip: e.ip,
          user: e.user,
          timestamp: new Date(e.timestamp),
        })),
        systemHealth: {
          dbStatus: d.dbStatus || "unknown",
          jwtActive: d.jwtActive === true,
          encryptionStatus: d.encryptionStatus || "—",
          httpsEnforced: d.httpsEnforced === true,
          rbacActive: d.rbacActive === true,
        },
      });
    } catch (error) {
      console.error("Error fetching security data:", error);
      toast.error("Failed to load security report");
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchSecurityData();
    setRefreshing(false);
    toast.success("Security report refreshed");
  };

  const handleExportReport = () => {
    try {
      // Prepare report data
      const reportData = {
        reportGenerated: new Date().toISOString(),
        threatLevel: securityData.threatLevel,
        lastScan: securityData.lastScan,
        summary: {
          totalThreats: securityData.totalThreats,
          failedLoginAttempts: securityData.failedLogins.length,
          unauthorizedAccessAttempts: securityData.unauthorizedAccess.length,
          suspiciousIPs: securityData.suspiciousIPs.length,
          auditLogCount: securityData.auditLogCount,
        },
        unauthorizedAccess: securityData.unauthorizedAccess.map((attempt) => ({
          type: attempt.type,
          ip: attempt.ip,
          endpoint: attempt.endpoint,
          timestamp: format(attempt.timestamp, "yyyy-MM-dd HH:mm:ss"),
          severity: attempt.severity,
          action: attempt.action,
        })),
        failedLogins: securityData.failedLogins.map((login) => ({
          username: login.username,
          ip: login.ip,
          attempts: login.attempts,
          timestamp: format(login.timestamp, "yyyy-MM-dd HH:mm:ss"),
          status: login.status,
        })),
        suspiciousIPs: securityData.suspiciousIPs.map((ip) => ({
          ip: ip.ip,
          requests: ip.requests,
          failedAttempts: ip.failedAttempts,
          lastSeen: format(ip.lastSeen, "yyyy-MM-dd HH:mm:ss"),
          threatLevel: ip.threatLevel,
          blocked: ip.blocked,
        })),
        securityEvents: securityData.securityEvents.map((event) => ({
          type: event.type,
          event: event.event,
          details: event.details,
          timestamp: format(event.timestamp, "yyyy-MM-dd HH:mm:ss"),
        })),
      };

      // Option 1: Export as JSON (for programmatic use)
      const jsonBlob = new Blob([JSON.stringify(reportData, null, 2)], {
        type: "application/json",
      });
      const jsonUrl = URL.createObjectURL(jsonBlob);
      const jsonLink = document.createElement("a");
      jsonLink.href = jsonUrl;
      jsonLink.download = `security_report_${format(new Date(), "yyyy-MM-dd_HHmmss")}.json`;
      document.body.appendChild(jsonLink);
      jsonLink.click();
      document.body.removeChild(jsonLink);
      URL.revokeObjectURL(jsonUrl);

      // Option 2: Export as CSV (for spreadsheet analysis)
      let csvContent = "Security Report - AI Therapy\n";
      csvContent += `Generated: ${format(new Date(), "yyyy-MM-dd HH:mm:ss")}\n`;
      csvContent += `Threat Level: ${securityData.threatLevel}\n\n`;

      // Unauthorized Access Attempts
      csvContent += "UNAUTHORIZED ACCESS ATTEMPTS\n";
      csvContent +=
        "Type,IP Address,Endpoint,Timestamp,Severity,Action Taken\n";
      securityData.unauthorizedAccess.forEach((attempt) => {
        csvContent += `"${attempt.type}","${attempt.ip}","${attempt.endpoint}","${format(attempt.timestamp, "yyyy-MM-dd HH:mm:ss")}","${attempt.severity}","${attempt.action}"\n`;
      });

      csvContent += "\nFAILED LOGIN ATTEMPTS\n";
      csvContent += "Username,IP Address,Attempts,Timestamp,Status\n";
      securityData.failedLogins.forEach((login) => {
        csvContent += `"${login.username}","${login.ip}",${login.attempts},"${format(login.timestamp, "yyyy-MM-dd HH:mm:ss")}","${login.status}"\n`;
      });

      csvContent += "\nSUSPICIOUS IP ADDRESSES\n";
      csvContent +=
        "IP Address,Country,Total Requests,Last Seen,Threat Level,Status\n";
      securityData.suspiciousIPs.forEach((ip) => {
        csvContent += `"${ip.ip}","${ip.country}",${ip.requests},"${format(ip.lastSeen, "yyyy-MM-dd HH:mm:ss")}","${ip.threatLevel}","${ip.blocked ? "BLOCKED" : "MONITORING"}"\n`;
      });

      const csvBlob = new Blob([csvContent], {
        type: "text/csv;charset=utf-8;",
      });
      const csvUrl = URL.createObjectURL(csvBlob);
      const csvLink = document.createElement("a");
      csvLink.href = csvUrl;
      csvLink.download = `security_report_${format(new Date(), "yyyy-MM-dd_HHmmss")}.csv`;
      document.body.appendChild(csvLink);
      csvLink.click();
      document.body.removeChild(csvLink);
      URL.revokeObjectURL(csvUrl);

      toast.success("Security reports exported successfully (JSON + CSV)");
    } catch (error) {
      console.error("Error exporting report:", error);
      toast.error("Failed to export security report");
    }
  };

  const getThreatLevelColor = (level) => {
    switch (level) {
      case "CRITICAL":
        return "#DC3545";
      case "HIGH":
        return "#FD7E14";
      case "MEDIUM":
        return "#FFC107";
      case "LOW":
        return "#28A745";
      default:
        return "#6C757D";
    }
  };

  const getEventTypeColor = (type) => {
    switch (type) {
      case "CRITICAL":
        return "#DC3545";
      case "WARNING":
        return "#FFC107";
      case "INFO":
        return "#0D6EFD";
      default:
        return "#6C757D";
    }
  };

  const filteredEvents = securityData.securityEvents.filter((event) => {
    if (filter === "all") return true;
    if (filter === "critical") return event.type === "CRITICAL";
    if (filter === "warning") return event.type === "WARNING";
    if (filter === "info") return event.type === "INFO";
    return true;
  });

  if (loading) {
    return (
      <div className="dashboard-container">
        <AdminSidebar />
        <div className="dashboard-main">
          <div
            className="d-flex justify-content-center align-items-center"
            style={{ height: "100vh" }}
          >
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <AdminSidebar />
      <div className="dashboard-main">
        {/* Header */}
        <div className="dashboard-header" style={{ marginBottom: "2rem" }}>
          <div className="header-left">
            <div className="d-flex align-items-center gap-3">
              <button
                className="btn btn-outline"
                onClick={() => navigate("/admin/dashboard")}
                style={{ padding: "0.5rem 1rem" }}
              >
                <FaArrowLeft />
              </button>
              <div>
                <h1 style={{ marginBottom: "0.25rem" }}>Security Report</h1>
                <p
                  className="text-muted"
                  style={{ fontSize: "0.9rem", marginBottom: 0 }}
                >
                  Real-time security monitoring and threat detection
                </p>
              </div>
            </div>
          </div>
          <div className="header-right">
            <button
              className="btn btn-outline"
              onClick={handleRefresh}
              disabled={refreshing}
              style={{ marginRight: "0.5rem" }}
            >
              <FaSync
                className={refreshing ? "fa-spin" : ""}
                style={{ marginRight: "0.5rem" }}
              />
              Refresh
            </button>
            <button className="btn btn-primary" onClick={handleExportReport}>
              <FaDownload style={{ marginRight: "0.5rem" }} />
              Export Report
            </button>
          </div>
        </div>

        {/* Threat Level Overview */}
        <div className="grid grid-4 mb-4">
          <div
            className="card"
            style={{
              background: `linear-gradient(135deg, ${getThreatLevelColor(securityData.threatLevel)} 0%, ${getThreatLevelColor(securityData.threatLevel)}dd 100%)`,
              color: "white",
              border: "none",
            }}
          >
            <div className="card-body text-center">
              <FaShieldAlt size={48} style={{ marginBottom: "1rem" }} />
              <h3 className="mb-0">{securityData.threatLevel}</h3>
              <p className="text-small mb-0" style={{ opacity: 0.9 }}>
                Current Threat Level
              </p>
            </div>
          </div>
          <div className="card">
            <div className="card-body text-center">
              <FaBug
                size={32}
                style={{ color: "#DC3545", marginBottom: "0.5rem" }}
              />
              <h3 className="mb-0">{securityData.totalThreats}</h3>
              <p className="text-small text-muted mb-0">
                Total Threats Blocked
              </p>
            </div>
          </div>
          <div className="card">
            <div className="card-body text-center">
              <FaUserLock
                size={32}
                style={{ color: "#FFC107", marginBottom: "0.5rem" }}
              />
              <h3 className="mb-0">{securityData.failedLogins.length}</h3>
              <p className="text-small text-muted mb-0">
                Failed Login Attempts
              </p>
            </div>
          </div>
          <div className="card">
            <div className="card-body text-center">
              <FaCheckCircle
                size={32}
                style={{ color: "#28A745", marginBottom: "0.5rem" }}
              />
              <h3 className="mb-0">
                {securityData.auditLogCount.toLocaleString()}
              </h3>
              <p className="text-small text-muted mb-0">
                Total Audit Log Events
              </p>
            </div>
          </div>
        </div>

        {/* Unauthorized Access Attempts */}
        <div className="card mb-4">
          <div className="card-header">
            <div className="d-flex align-items-center gap-2">
              <FaExclamationTriangle style={{ color: "#DC3545" }} />
              <h5 className="mb-0">Unauthorized Access Attempts</h5>
              {securityData.unauthorizedAccess.length > 0 && (
                <span
                  className="badge badge-danger"
                  style={{ marginLeft: "0.5rem" }}
                >
                  {securityData.unauthorizedAccess.length} detected
                </span>
              )}
            </div>
          </div>
          <div className="card-body">
            {securityData.unauthorizedAccess.length === 0 ? (
              <div className="text-center py-4">
                <FaCheckCircle
                  size={48}
                  style={{ color: "#28A745", marginBottom: "1rem" }}
                />
                <p className="text-muted mb-0">
                  No unauthorized access attempts detected
                </p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>User</th>
                      <th>IP Address</th>
                      <th>Timestamp</th>
                      <th>Severity</th>
                      <th>Action Taken</th>
                    </tr>
                  </thead>
                  <tbody>
                    {securityData.unauthorizedAccess.map((attempt) => (
                      <tr key={attempt.id}>
                        <td>
                          <span
                            style={{
                              fontWeight: 600,
                              fontSize: "0.82rem",
                              color:
                                attempt.severity === "HIGH"
                                  ? "#DC3545"
                                  : "inherit",
                            }}
                          >
                            {attempt.type}
                          </span>
                        </td>
                        <td style={{ fontSize: "0.85rem" }}>
                          {attempt.user ? (
                            <span style={{ color: "#0D6EFD" }}>
                              {attempt.user}
                            </span>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td>
                          <code
                            style={{
                              background: "#F8F9FA",
                              padding: "0.25rem 0.5rem",
                              borderRadius: "4px",
                              fontSize: "0.85rem",
                            }}
                          >
                            {attempt.ip}
                          </code>
                        </td>
                        <td
                          style={{ fontSize: "0.85rem", whiteSpace: "nowrap" }}
                        >
                          {format(attempt.timestamp, "MMM dd, yyyy HH:mm:ss")}
                        </td>
                        <td>
                          <span
                            className={`badge badge-${
                              attempt.severity === "CRITICAL"
                                ? "danger"
                                : attempt.severity === "HIGH"
                                  ? "warning"
                                  : attempt.severity === "MEDIUM"
                                    ? "info"
                                    : "secondary"
                            }`}
                          >
                            {attempt.severity}
                          </span>
                        </td>
                        <td>{attempt.action}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-2 mb-4">
          {/* Failed Login Attempts */}
          <div className="card">
            <div className="card-header">
              <div className="d-flex align-items-center gap-2">
                <FaUserLock style={{ color: "#FFC107" }} />
                <h5 className="mb-0">Failed Login Attempts</h5>
              </div>
            </div>
            <div className="card-body">
              {securityData.failedLogins.length === 0 ? (
                <div className="text-center py-3">
                  <p className="text-muted mb-0">No failed login attempts</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-sm">
                    <thead>
                      <tr>
                        <th>Username</th>
                        <th>IP Address</th>
                        <th>Attempts</th>
                        <th>Time</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {securityData.failedLogins.map((login) => (
                        <tr key={login.id}>
                          <td>{login.username}</td>
                          <td>
                            <code style={{ fontSize: "0.85rem" }}>
                              {login.ip}
                            </code>
                          </td>
                          <td>
                            <span className="badge badge-danger">
                              {login.attempts}x
                            </span>
                          </td>
                          <td>{format(login.timestamp, "HH:mm:ss")}</td>
                          <td>
                            <span className="badge badge-warning">
                              {login.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* System Health */}
          <div className="card">
            <div className="card-header">
              <div className="d-flex align-items-center gap-2">
                <FaDatabase style={{ color: "#0D6EFD" }} />
                <h5 className="mb-0">System Security Health</h5>
              </div>
            </div>
            <div className="card-body">
              {[
                {
                  label: "Database",
                  value: securityData.systemHealth.dbStatus,
                  ok: securityData.systemHealth.dbStatus === "connected",
                  icon: <FaDatabase size={16} />,
                },
                {
                  label: "JWT Auth",
                  value: securityData.systemHealth.jwtActive
                    ? "Active"
                    : "Inactive",
                  ok: securityData.systemHealth.jwtActive,
                  icon: <FaLock size={16} />,
                },
                {
                  label: "Encryption",
                  value: securityData.systemHealth.encryptionStatus,
                  ok: securityData.systemHealth.encryptionStatus.includes(
                    "AES",
                  ),
                  icon: <FaShieldAlt size={16} />,
                },
                {
                  label: "HTTPS",
                  value: securityData.systemHealth.httpsEnforced
                    ? "Enforced"
                    : "Dev mode",
                  ok: securityData.systemHealth.httpsEnforced,
                  icon: <FaGlobe size={16} />,
                },
                {
                  label: "RBAC",
                  value: securityData.systemHealth.rbacActive
                    ? "Active"
                    : "Inactive",
                  ok: securityData.systemHealth.rbacActive,
                  icon: <FaUserLock size={16} />,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="d-flex justify-content-between align-items-center mb-3 pb-2"
                  style={{ borderBottom: "1px solid #DEE2E6" }}
                >
                  <div className="d-flex align-items-center gap-2">
                    <span style={{ color: "#6C757D" }}>{item.icon}</span>
                    <span style={{ fontSize: "0.9rem", fontWeight: 500 }}>
                      {item.label}
                    </span>
                  </div>
                  <span
                    className={`badge badge-${item.ok ? "success" : "warning"}`}
                    style={{ fontSize: "0.8rem" }}
                  >
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Suspicious IPs */}
        {securityData.suspiciousIPs.length > 0 && (
          <div className="card mb-4">
            <div className="card-header">
              <div className="d-flex align-items-center gap-2">
                <FaNetworkWired style={{ color: "#FD7E14" }} />
                <h5 className="mb-0">Suspicious IP Addresses</h5>
                <span
                  className="badge badge-warning"
                  style={{ marginLeft: "auto" }}
                >
                  {securityData.suspiciousIPs.length} detected
                </span>
              </div>
            </div>
            <div className="card-body">
              <div className="table-responsive">
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th>IP Address</th>
                      <th>Total Requests</th>
                      <th>Failed Attempts</th>
                      <th>Last Seen</th>
                      <th>Threat Level</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {securityData.suspiciousIPs.map((ip, idx) => (
                      <tr key={idx}>
                        <td>
                          <code
                            style={{
                              background: "#F8F9FA",
                              padding: "0.25rem 0.5rem",
                              borderRadius: "4px",
                              fontSize: "0.85rem",
                            }}
                          >
                            {ip.ip}
                          </code>
                        </td>
                        <td>{ip.requests}</td>
                        <td>
                          {ip.failedAttempts > 0 ? (
                            <span className="badge badge-danger">
                              {ip.failedAttempts}x
                            </span>
                          ) : (
                            <span className="text-muted">0</span>
                          )}
                        </td>
                        <td style={{ fontSize: "0.85rem" }}>
                          {format(ip.lastSeen, "MMM dd HH:mm")}
                        </td>
                        <td>
                          <span
                            className="badge"
                            style={{
                              background: getThreatLevelColor(ip.threatLevel),
                              color: "white",
                            }}
                          >
                            {ip.threatLevel}
                          </span>
                        </td>
                        <td>
                          {ip.blocked ? (
                            <span
                              className="d-flex align-items-center gap-1"
                              style={{ color: "#DC3545", fontSize: "0.85rem" }}
                            >
                              <FaBan size={12} /> Flagged
                            </span>
                          ) : (
                            <span
                              className="d-flex align-items-center gap-1"
                              style={{ color: "#FFC107", fontSize: "0.85rem" }}
                            >
                              <FaEye size={12} /> Monitoring
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Security Events Timeline */}
        <div className="card mb-4">
          <div className="card-header">
            <div className="d-flex align-items-center gap-2">
              <FaHistory style={{ color: "#6C757D" }} />
              <h5 className="mb-0">Security Events Timeline</h5>
              <div className="d-flex gap-2" style={{ marginLeft: "auto" }}>
                {["all", "critical", "warning", "info"].map((f) => (
                  <button
                    key={f}
                    className={`btn btn-sm ${
                      filter === f ? "btn-primary" : "btn-outline"
                    }`}
                    onClick={() => setFilter(f)}
                    style={{
                      padding: "0.25rem 0.75rem",
                      textTransform: "capitalize",
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="card-body">
            {filteredEvents.length === 0 ? (
              <div className="text-center py-4">
                <FaCheckCircle
                  size={36}
                  style={{ color: "#28A745", marginBottom: "0.75rem" }}
                />
                <p className="text-muted mb-0">
                  No security events for the selected filter
                </p>
              </div>
            ) : (
              <div style={{ maxHeight: "400px", overflowY: "auto" }}>
                {filteredEvents.map((event) => (
                  <div
                    key={event.id}
                    className="d-flex gap-3 mb-3 pb-3"
                    style={{ borderBottom: "1px solid #DEE2E6" }}
                  >
                    <div
                      style={{
                        width: "10px",
                        minWidth: "10px",
                        height: "10px",
                        borderRadius: "50%",
                        background: getEventTypeColor(event.type),
                        marginTop: "5px",
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <div className="d-flex justify-content-between align-items-start">
                        <div>
                          <strong style={{ fontSize: "0.9rem" }}>
                            {event.event.replace(/_/g, " ")}
                          </strong>
                          {event.user && (
                            <span
                              className="text-muted"
                              style={{
                                fontSize: "0.8rem",
                                marginLeft: "0.5rem",
                              }}
                            >
                              — {event.user}
                            </span>
                          )}
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <span
                            className="badge"
                            style={{
                              background: getEventTypeColor(event.type),
                              color: "white",
                              fontSize: "0.75rem",
                            }}
                          >
                            {event.type}
                          </span>
                          <span
                            className="text-muted"
                            style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}
                          >
                            {format(event.timestamp, "MMM dd HH:mm:ss")}
                          </span>
                        </div>
                      </div>
                      <p
                        className="text-muted mb-0"
                        style={{ fontSize: "0.85rem", marginTop: "0.25rem" }}
                      >
                        {event.details}
                        {event.ip && (
                          <code
                            style={{
                              marginLeft: "0.5rem",
                              fontSize: "0.8rem",
                              background: "#F8F9FA",
                              padding: "0.1rem 0.4rem",
                              borderRadius: "3px",
                            }}
                          >
                            {event.ip}
                          </code>
                        )}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SecurityReport;
