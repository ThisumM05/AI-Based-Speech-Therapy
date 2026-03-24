import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  FaTh,
  FaUsers,
  FaShieldAlt,
  FaClipboardList,
  FaCog,
  FaSignOutAlt,
  FaLock,
} from "react-icons/fa";
import { useAuth } from "../../context/AuthContext";
import "../../styles/sidebar.css";

const AdminSidebar = () => {
  const { logout, user } = useAuth();
  const location = useLocation();

  const isActive = (path) => {
    return location.pathname === path ? "active" : "";
  };

  return (
    <div className="admin-sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "6px",
              background: "#EF4444",
              color: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginRight: "0.5rem",
            }}
          >
            <FaShieldAlt size={16} />
          </div>
          <span style={{ fontWeight: 600 }}>Admin Panel</span>
        </div>
      </div>

      {/* Admin Info */}
      <div
        style={{
          padding: "1rem",
          marginBottom: "1rem",
          background: "#F8F9FA",
          borderRadius: "8px",
          margin: "1rem",
        }}
      >
        <div className="d-flex align-items-center gap-2">
          <div
            className="user-avatar"
            style={{ width: "40px", height: "40px", background: "#EF4444" }}
          >
            {user?.full_name?.charAt(0) || "A"}
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
              {user?.full_name || "Administrator"}
            </div>
            <div style={{ fontSize: "0.75rem", color: "#6C757D" }}>
              System Administrator
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <Link
          to="/admin/dashboard"
          className={`nav-link ${isActive("/admin/dashboard")}`}
        >
          <FaTh className="nav-icon" />
          <span className="nav-text">Dashboard</span>
        </Link>
        <Link
          to="/admin/users"
          className={`nav-link ${isActive("/admin/users")}`}
        >
          <FaUsers className="nav-icon" />
          <span className="nav-text">User Management</span>
        </Link>
        <Link
          to="/admin/audit-logs"
          className={`nav-link ${isActive("/admin/audit-logs")}`}
        >
          <FaClipboardList className="nav-icon" />
          <span className="nav-text">System Audit Logs</span>
        </Link>
        <Link
          to="/admin/security"
          className={`nav-link ${isActive("/admin/security")}`}
        >
          <FaLock className="nav-icon" />
          <span className="nav-text">Security Report</span>
        </Link>
        <Link
          to="/admin/settings"
          className={`nav-link ${isActive("/admin/settings")}`}
        >
          <FaCog className="nav-icon" />
          <span className="nav-text">Settings</span>
        </Link>
      </nav>

      {/* Logout Button */}
      <div className="sidebar-bottom">
        <button
          className="btn btn-outline"
          style={{
            width: "100%",
            color: "#EF4444",
            borderColor: "#EF4444",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          onClick={logout}
        >
          <FaSignOutAlt style={{ marginRight: "0.5rem" }} />
          Secure Logout
        </button>
      </div>
    </div>
  );
};

export default AdminSidebar;
