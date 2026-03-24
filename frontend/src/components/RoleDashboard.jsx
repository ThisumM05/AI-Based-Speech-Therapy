import React, { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * RoleDashboard Component
 * Redirects users to their role-specific dashboard
 */
const RoleDashboard = () => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Redirect based on user role
  switch (user.role) {
    case "patient":
      return <Navigate to="/patient/dashboard" replace />;
    case "therapist":
      return <Navigate to="/therapist/dashboard" replace />;
    case "admin":
      return <Navigate to="/admin/dashboard" replace />;
    default:
      return <Navigate to="/login" replace />;
  }
};

export default RoleDashboard;
