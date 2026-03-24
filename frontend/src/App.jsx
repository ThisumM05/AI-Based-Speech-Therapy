import React, { useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";
import PageLoader from "./components/PageLoader";
import { AuthProvider } from "./context/AuthContext";
import Login from "./components/auth/Login";
import Register from "./components/auth/Register";
import PatientDashboard from "./pages/PatientDashboard";
import BiometricUpload from "./pages/BiometricUpload";
import PatientDocuments from "./pages/PatientDocuments";
import TherapistDashboard from "./pages/TherapistDashboard";
import TherapistAnalytics from "./pages/TherapistAnalytics";
import ExerciseLibrary from "./pages/ExerciseLibrary";
import TherapistMessages from "./pages/TherapistMessages";
import AdminDashboard from "./pages/AdminDashboard";
import UserManagement from "./pages/UserManagement";
import AuditLogs from "./pages/AuditLogs";
import Settings from "./pages/Settings";
import SecurityReport from "./pages/SecurityReport";
import PrivateRoute from "./components/auth/PrivateRoute";
import RoleDashboard from "./components/RoleDashboard";

/* Route-level loading overlay ─── shown for ~600 ms on every navigation */
const RouteTransitionLoader = ({ children }) => {
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const firstRender = React.useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 650);
    return () => clearTimeout(t);
  }, [location.pathname]);

  return (
    <>
      {loading && <PageLoader />}
      {children}
    </>
  );
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: "#363636",
              color: "#fff",
            },
            success: {
              iconTheme: {
                primary: "#28A745",
                secondary: "#fff",
              },
            },
            error: {
              iconTheme: {
                primary: "#DC3545",
                secondary: "#fff",
              },
            },
          }}
        />
        <RouteTransitionLoader>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Protected routes - Role-based dashboards */}
            <Route element={<PrivateRoute />}>
              <Route path="/dashboard" element={<RoleDashboard />} />
              <Route path="/patient/dashboard" element={<PatientDashboard />} />
              <Route path="/patient/upload" element={<BiometricUpload />} />
              <Route path="/patient/documents" element={<PatientDocuments />} />
              <Route
                path="/therapist/dashboard"
                element={<TherapistDashboard />}
              />
              <Route
                path="/therapist/analytics"
                element={<TherapistAnalytics />}
              />
              <Route
                path="/therapist/exercises"
                element={<ExerciseLibrary />}
              />
              <Route
                path="/therapist/messages"
                element={<TherapistMessages />}
              />
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/users" element={<UserManagement />} />
              <Route path="/admin/audit-logs" element={<AuditLogs />} />
              <Route path="/admin/settings" element={<Settings />} />
              <Route path="/admin/security" element={<SecurityReport />} />
            </Route>

            {/* Redirect root to login */}
            <Route path="/" element={<Navigate to="/login" replace />} />

            {/* 404 redirect */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </RouteTransitionLoader>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
