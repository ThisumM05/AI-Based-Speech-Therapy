import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FaChartLine,
  FaCalendar,
  FaFileAlt,
  FaCog,
  FaSignOutAlt,
} from "react-icons/fa";
import { useAuth } from "../../context/AuthContext";
import "../../styles/sidebar.css";

const PatientSidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();

  const isActive = (path) => {
    return location.pathname === path ? "active" : "";
  };

  const handleSectionClick = (e, sectionId) => {
    e.preventDefault();
    if (location.pathname === "/patient/dashboard") {
      const element = document.getElementById(sectionId);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } else {
      navigate("/patient/dashboard");
      setTimeout(() => {
        const element = document.getElementById(sectionId);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 100);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="patient-sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon">
          <span className="logo-blue-box">▐▌</span>
        </div>
        <span className="logo-text">AI Therapy</span>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <Link
          to="/patient/dashboard"
          className={`nav-link ${isActive("/patient/dashboard")}`}
        >
          <span className="nav-icon">⊞</span>
          <span className="nav-text">Dashboard</span>
        </Link>

        <a
          href="#progress-section"
          className="nav-link"
          onClick={(e) => handleSectionClick(e, "progress-section")}
        >
          <FaChartLine className="nav-icon" />
          <span className="nav-text">Progress</span>
        </a>

        <Link
          to="/patient/documents"
          className={`nav-link ${isActive("/patient/documents")}`}
        >
          <FaFileAlt className="nav-icon" />
          <span className="nav-text">Sessions</span>
        </Link>
      </nav>

      {/* Bottom Section */}
      <div className="sidebar-bottom">
        <Link
          to="/patient/settings"
          className={`nav-link ${isActive("/patient/settings")}`}
        >
          {/* <FaCog className="nav-icon" /> */}
          {/* <span className="nav-text">Settings</span> */}
        </Link>

        <div className="help-support">
          {/* <p className="support-label">HELP & SUPPORT</p>
          <button className="contact-clinic-btn">Contact Clinic</button> */}
        </div>

        <button
          onClick={handleLogout}
          className="btn btn-outline"
          style={{
            width: "100%",
            marginTop: "1rem",
            color: "#EF4444",
            borderColor: "#EF4444",
          }}
        >
          <FaSignOutAlt style={{ marginRight: "0.5rem" }} />
          Safe Logout
        </button>
      </div>
    </div>
  );
};

export default PatientSidebar;
