import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { adminAPI } from "../services/api";
import { format, parseISO } from "date-fns";
import { FaArrowLeft, FaSearch, FaCalendar } from "react-icons/fa";
import AdminSidebar from "../components/layout/AdminSidebar";
import "../styles/dashboard.css";

const AuditLogs = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [auditLogs, setAuditLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  useEffect(() => {
    fetchAuditLogs();
  }, []);

  useEffect(() => {
    filterLogs();
  }, [searchTerm, filterStatus, auditLogs]);

  const fetchAuditLogs = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getAuditLogs({ limit: 500 });
      setAuditLogs(response.data?.logs || []);
      setFilteredLogs(response.data?.logs || []);
    } catch (error) {
      console.error("Error fetching audit logs:", error);
    } finally {
      setLoading(false);
    }
  };

  const filterLogs = () => {
    let filtered = [...auditLogs];

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter((log) => {
        const admin = log.user?.full_name?.toLowerCase() || "";
        const action = log.action?.toLowerCase() || "";
        const ip = log.ip_address?.toLowerCase() || "";
        const search = searchTerm.toLowerCase();
        return (
          admin.includes(search) ||
          action.includes(search) ||
          ip.includes(search)
        );
      });
    }

    // Filter by status
    if (filterStatus !== "all") {
      filtered = filtered.filter((log) => {
        const status =
          log.details?.response_status >= 400 ? "error" : "success";
        return status === filterStatus;
      });
    }

    setFilteredLogs(filtered);
  };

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
      responseStatus: log.details?.response_status || 200,
    };
  };

  const getStatusColor = (status) => {
    if (status === "success") return "badge-success";
    if (status === "error") return "badge-danger";
    return "badge-secondary";
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <AdminSidebar />
        <div className="loading-container">
          <div className="spinner"></div>
          <p style={{ marginTop: "1rem", color: "#6C757D" }}>
            Loading audit logs...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <AdminSidebar />
      <div className="dashboard-main">
        {/* Header */}
        <div className="dashboard-header">
          <div className="header-left">
            <button
              className="btn btn-outline"
              onClick={() => navigate("/admin/dashboard")}
              style={{ marginRight: "1rem" }}
            >
              <FaArrowLeft style={{ marginRight: "0.5rem" }} />
              Back to Dashboard
            </button>
            <div>
              <h1>System Audit Logs</h1>
              <p className="header-welcome">
                <span className="badge badge-success">🔒 HIPAA COMPLIANT</span>{" "}
                Complete system activity log - {filteredLogs.length} of{" "}
                {auditLogs.length} entries
              </p>
            </div>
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

        {/* Filters */}
        <div className="card mb-4">
          <div className="card-body">
            <div className="d-flex gap-3 align-items-center">
              <div
                className="search-box"
                style={{ flex: 1, maxWidth: "400px" }}
              >
                <FaSearch size={14} color="#6C757D" />
                <input
                  type="text"
                  placeholder="Search by admin, action, or IP address..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="d-flex gap-2 align-items-center">
                <span className="text-small text-muted">Filter by Status:</span>
                <button
                  className={`btn btn-sm ${filterStatus === "all" ? "btn-primary" : "btn-outline"}`}
                  onClick={() => setFilterStatus("all")}
                >
                  All
                </button>
                <button
                  className={`btn btn-sm ${filterStatus === "success" ? "btn-primary" : "btn-outline"}`}
                  onClick={() => setFilterStatus("success")}
                >
                  Success
                </button>
                <button
                  className={`btn btn-sm ${filterStatus === "error" ? "btn-primary" : "btn-outline"}`}
                  onClick={() => setFilterStatus("error")}
                >
                  Errors
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Audit Logs Table */}
        <div className="card">
          <div className="card-header">
            <h5 className="card-title">
              All Audit Logs ({filteredLogs.length} entries)
            </h5>
            <button className="btn btn-outline btn-sm" onClick={fetchAuditLogs}>
              Refresh
            </button>
          </div>
          <div className="card-body">
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>TIMESTAMP</th>
                    <th>ADMINISTRATOR</th>
                    <th>ACTION</th>
                    <th>STATUS</th>
                    <th>RESPONSE CODE</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((log, index) => {
                    const formattedLog = formatAuditLog(log);
                    return (
                      <tr key={index}>
                        <td className="text-muted text-small">
                          {formattedLog.timestamp}
                        </td>
                        <td>{formattedLog.admin}</td>
                        <td>{formattedLog.action}</td>
                        <td>
                          <span
                            className={`badge ${getStatusColor(formattedLog.status)}`}
                          >
                            {formattedLog.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="text-muted text-small">
                          {formattedLog.responseStatus}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filteredLogs.length === 0 && (
                <div className="text-center py-5">
                  <p className="text-muted">
                    {searchTerm || filterStatus !== "all"
                      ? "No audit logs match your filters"
                      : "No audit logs found"}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuditLogs;
