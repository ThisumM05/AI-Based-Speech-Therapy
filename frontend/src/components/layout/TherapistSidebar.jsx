import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FaUsers,
  FaChartBar,
  FaDumbbell,
  FaShieldAlt,
  FaEnvelope,
  FaSignOutAlt,
} from "react-icons/fa";
import { useAuth } from "../../context/AuthContext";
import "../../styles/sidebar.css";

const TherapistSidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const isActive = (path) => {
    return location.pathname === path ? "active" : "";
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="therapist-sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon therapist-logo">
          <span className="logo-blue-box">⊞</span>
        </div>
        <span className="logo-text">AI Therapy</span>
      </div>

      {/* Profile Section */}
      <div
        className="therapist-profile"
        style={{
          padding: "1rem",
          background: "#F8F9FA",
          borderRadius: "8px",
          margin: "1rem",
        }}
      >
        <div className="d-flex align-items-center gap-2">
          <div
            className="user-avatar"
            style={{ width: "40px", height: "40px", fontSize: "1rem" }}
          >
            {user?.full_name?.charAt(0) || "D"}
          </div>
          <div>
            <h6 style={{ margin: 0, fontSize: "0.9rem", fontWeight: 600 }}>
              {user?.full_name || "Dr. Sarah Miller"}
            </h6>
            <p style={{ margin: 0, fontSize: "0.75rem", color: "#6C757D" }}>
              Senior Pathologist
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <Link
          to="/therapist/dashboard"
          className={`nav-link ${isActive("/therapist/dashboard")}`}
        >
          <FaUsers className="nav-icon" />
          <span className="nav-text">My Patients</span>
        </Link>

        <Link
          to="/therapist/analytics"
          className={`nav-link ${isActive("/therapist/analytics")}`}
        >
          <FaChartBar className="nav-icon" />
          <span className="nav-text">Analytics</span>
        </Link>

        <Link
          to="/therapist/exercises"
          className={`nav-link ${isActive("/therapist/exercises")}`}
        >
          <FaDumbbell className="nav-icon" />
          <span className="nav-text">Exercise Library</span>
        </Link>

 
        <Link
          to="/therapist/messages"
          className={`nav-link ${isActive("/therapist/messages")}`}
        >
          <FaEnvelope className="nav-icon" />
          <span className="nav-text">Messages</span>
        </Link>
      </nav>

      {/* Bottom Logout Button */}
      <div className="sidebar-bottom">
        <button
          className="btn btn-outline"
          style={{ width: "100%", color: "#EF4444", borderColor: "#EF4444" }}
          onClick={handleLogout}
        >
          <FaSignOutAlt style={{ marginRight: "0.5rem" }} />
          Secure Logout
        </button>
      </div>
    </div>
  );
};

export default TherapistSidebar;
