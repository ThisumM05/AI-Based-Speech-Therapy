import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { adminAPI } from "../services/api";
import { format, parseISO } from "date-fns";
import {
  FaUsers,
  FaUserPlus,
  FaEdit,
  FaTrash,
  FaUserMd,
  FaSearch,
  FaTimes,
  FaLock,
  FaUnlock,
  FaBan,
  FaCheckCircle,
  FaUserInjured,
  FaSave,
  FaExclamationTriangle,
} from "react-icons/fa";
import AdminSidebar from "../components/layout/AdminSidebar";
import toast from "react-hot-toast";
import "../styles/dashboard.css";

const MAX_PATIENTS_PER_THERAPIST = 5;

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
const getUserStatus = (u) => {
  if (u.is_active === false) return "deactivated";
  if (u.locked_until && new Date(u.locked_until) > new Date()) return "locked";
  return "active";
};

const StatusBadge = ({ u }) => {
  const status = getUserStatus(u);
  const remainingMs =
    status === "locked" ? new Date(u.locked_until) - new Date() : 0;
  const remainingMin = status === "locked" ? Math.ceil(remainingMs / 60000) : 0;
  if (status === "locked")
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <span
          className="badge badge-danger"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            fontSize: "0.7rem",
          }}
        >
          <FaLock size={8} /> LOCKED
        </span>
        <span style={{ fontSize: "0.68rem", color: "#DC2626" }}>
          {remainingMin}m left
        </span>
      </div>
    );
  if (status === "deactivated")
    return (
      <span
        className="badge"
        style={{
          background: "#6B7280",
          color: "white",
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          fontSize: "0.7rem",
        }}
      >
        <FaBan size={8} /> DEACT.
      </span>
    );
  return (
    <span
      className="badge badge-success"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        fontSize: "0.7rem",
      }}
    >
      <FaCheckCircle size={8} /> ACTIVE
    </span>
  );
};

const Avatar = ({ name, color }) => (
  <div
    style={{
      background: color,
      width: 30,
      height: 30,
      borderRadius: "50%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: "white",
      fontSize: 13,
      fontWeight: 700,
      flexShrink: 0,
    }}
  >
    {name?.charAt(0)?.toUpperCase() || "?"}
  </div>
);

function FormField({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  required,
  hint,
}) {
  return (
    <div style={{ marginBottom: "1rem" }}>
      <label
        style={{
          display: "block",
          fontSize: "0.82rem",
          fontWeight: 600,
          color: "#374151",
          marginBottom: 4,
        }}
      >
        {label} {required && <span style={{ color: "#EF4444" }}>*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        style={{
          width: "100%",
          padding: "0.5rem 0.75rem",
          border: "1px solid #D1D5DB",
          borderRadius: 6,
          fontSize: "0.875rem",
          outline: "none",
          boxSizing: "border-box",
        }}
      />
      {hint && (
        <p style={{ fontSize: "0.73rem", color: "#9CA3AF", marginTop: 3 }}>
          {hint}
        </p>
      )}
    </div>
  );
}

/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 main component \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
const UserManagement = () => {
  const { user: adminUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [patients, setPatients] = useState([]);
  const [therapists, setTherapists] = useState([]);
  const [assignments, setAssignments] = useState([]);

  /* search */
  const [searchTherapist, setSearchTherapist] = useState("");
  const [searchPatient, setSearchPatient] = useState("");

  /* modals */
  const [createModal, setCreateModal] = useState(null);
  const [editModal, setEditModal] = useState(null);
  const [deleteModal, setDeleteModal] = useState(null);
  const [assignModal, setAssignModal] = useState(null);
  const [selectedTherapistId, setSelectedTherapistId] = useState(null);

  /* form */
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");

  /* \u2500\u2500 data \u2500\u2500 */
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [usersRes, assignmentsRes] = await Promise.all([
        adminAPI.getUsers(1, 1000),
        adminAPI.getAssignments(),
      ]);
      const allUsers = usersRes.data?.users || [];
      setPatients(allUsers.filter((u) => u.role === "patient"));
      setTherapists(allUsers.filter((u) => u.role === "therapist"));
      setAssignments(assignmentsRes.data?.assignments || []);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /* \u2500\u2500 computed \u2500\u2500 */
  const getTherapistPatientCount = (therapistId) =>
    assignments.filter((a) => a.therapist_id === therapistId).length;

  const getPatientTherapist = (patientId) => {
    const a = assignments.find((a) => a.patient_id === patientId);
    return a ? a.therapist : null;
  };

  /* \u2500\u2500 handlers \u2500\u2500 */
  const handleUnlock = async (u) => {
    try {
      await adminAPI.unlockUser(u.id);
      toast.success(`Account unlocked for ${u.email}`);
      fetchData();
    } catch {
      toast.error("Failed to unlock account");
    }
  };

  const handleDelete = async () => {
    if (!deleteModal) return;
    try {
      setFormLoading(true);
      await adminAPI.deleteUser(deleteModal.id);
      toast.success(`${deleteModal.full_name} deleted`);
      setDeleteModal(null);
      fetchData();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete user");
    } finally {
      setFormLoading(false);
    }
  };

  const openCreate = (role) => {
    setForm({ full_name: "", email: "", password: "", confirmPassword: "" });
    setFormError("");
    setCreateModal(role);
  };

  const openEdit = (u) => {
    setForm({
      full_name: u.full_name,
      email: u.email,
      password: "",
      confirmPassword: "",
    });
    setFormError("");
    setEditModal(u);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!form.full_name.trim() || !form.email.trim() || !form.password) {
      setFormError("All fields are required");
      return;
    }
    if (form.password.length < 8) {
      setFormError("Password must be at least 8 characters");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setFormError("Passwords do not match");
      return;
    }
    try {
      setFormLoading(true);
      await adminAPI.createUser({
        full_name: form.full_name,
        email: form.email,
        password: form.password,
        role: createModal,
      });
      toast.success(
        `${createModal === "patient" ? "Patient" : "Therapist"} created successfully`,
      );
      setCreateModal(null);
      fetchData();
    } catch (err) {
      setFormError(err?.response?.data?.message || "Failed to create user");
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setFormError("");
    const payload = {};
    if (form.full_name.trim() !== editModal.full_name)
      payload.full_name = form.full_name.trim();
    if (form.email.trim() !== editModal.email)
      payload.email = form.email.trim();
    if (form.password) {
      if (form.password.length < 8) {
        setFormError("Password must be at least 8 characters");
        return;
      }
      if (form.password !== form.confirmPassword) {
        setFormError("Passwords do not match");
        return;
      }
      payload.password = form.password;
    }
    if (Object.keys(payload).length === 0) {
      setFormError("No changes made");
      return;
    }
    try {
      setFormLoading(true);
      await adminAPI.updateUser(editModal.id, payload);
      toast.success("User updated successfully");
      setEditModal(null);
      fetchData();
    } catch (err) {
      setFormError(err?.response?.data?.message || "Failed to update user");
    } finally {
      setFormLoading(false);
    }
  };

  const openAssign = (patient) => {
    const current = assignments.find((a) => a.patient_id === patient.id);
    setSelectedTherapistId(current?.therapist_id || null);
    setFormError("");
    setAssignModal(patient);
  };

  const handleAssign = async () => {
    if (!assignModal) return;
    try {
      setFormLoading(true);
      await adminAPI.assignTherapists(
        assignModal.id,
        selectedTherapistId ? [selectedTherapistId] : [],
      );
      toast.success("Therapist assigned successfully");
      setAssignModal(null);
      fetchData();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to assign therapist");
    } finally {
      setFormLoading(false);
    }
  };

  /* \u2500\u2500 filtered lists \u2500\u2500 */
  const filteredTherapists = therapists.filter(
    (t) =>
      t.full_name.toLowerCase().includes(searchTherapist.toLowerCase()) ||
      t.email.toLowerCase().includes(searchTherapist.toLowerCase()),
  );
  const filteredPatients = patients.filter(
    (p) =>
      p.full_name.toLowerCase().includes(searchPatient.toLowerCase()) ||
      p.email.toLowerCase().includes(searchPatient.toLowerCase()),
  );

  if (loading) {
    return (
      <div className="dashboard-container">
        <AdminSidebar />
        <div className="loading-container">
          <div className="spinner"></div>
          <p style={{ marginTop: "1rem", color: "#6C757D" }}>
            Loading users...
          </p>
        </div>
      </div>
    );
  }

  /* \u2500\u2500 shared table styles \u2500\u2500 */
  const thStyle = {
    fontSize: "0.72rem",
    fontWeight: 700,
    color: "#6B7280",
    textTransform: "uppercase",
    letterSpacing: "0.04em",
    padding: "0.5rem 0.75rem",
    background: "#F9FAFB",
    borderBottom: "1px solid #E5E7EB",
  };
  const tdStyle = {
    fontSize: "0.82rem",
    padding: "0.55rem 0.75rem",
    borderBottom: "1px solid #F3F4F6",
    verticalAlign: "middle",
  };

  return (
    <div className="dashboard-container">
      <AdminSidebar />
      <div className="dashboard-main" style={{ overflowX: "hidden" }}>
        {/* Header */}
        <div className="dashboard-header" style={{ marginBottom: "1.25rem" }}>
          <div className="header-left">
            <h1 style={{ fontSize: "1.5rem", marginBottom: 4 }}>
              User Management
            </h1>
            <p className="header-welcome" style={{ margin: 0 }}>
              <span className="badge badge-primary" style={{ marginRight: 6 }}>
                <FaUsers size={11} style={{ marginRight: 4 }} />
                {therapists.length} Therapists
              </span>
              <span className="badge badge-success">
                <FaUserInjured size={11} style={{ marginRight: 4 }} />
                {patients.length} Patients
              </span>
            </p>
          </div>
        </div>

        {/* \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 THERAPISTS SECTION \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 */}
        <div className="card mb-4">
          <div
            className="card-header"
            style={{
              background: "linear-gradient(90deg,#0066FF 0%,#4F46E5 100%)",
              borderRadius: "12px 12px 0 0",
              padding: "0.75rem 1.25rem",
            }}
          >
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
            >
              <FaUserMd size={15} color="#fff" />
              <h5
                className="card-title mb-0"
                style={{ color: "#fff", fontSize: "0.9375rem", flex: 1 }}
              >
                Therapists{" "}
                <span style={{ fontWeight: 400, opacity: 0.85 }}>
                  ({therapists.length})
                </span>
              </h5>
              <div
                style={{
                  background: "rgba(255,255,255,0.15)",
                  border: "1px solid rgba(255,255,255,0.3)",
                  borderRadius: 6,
                  padding: "0.3rem 0.6rem",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <FaSearch size={12} color="rgba(255,255,255,0.8)" />
                <input
                  type="text"
                  placeholder="Search therapists..."
                  value={searchTherapist}
                  onChange={(e) => setSearchTherapist(e.target.value)}
                  style={{
                    background: "transparent",
                    border: "none",
                    outline: "none",
                    color: "white",
                    fontSize: "0.8rem",
                    width: 160,
                  }}
                />
              </div>
              <button
                className="btn btn-sm"
                style={{
                  background: "white",
                  color: "#0066FF",
                  fontWeight: 600,
                  fontSize: "0.8rem",
                  padding: "0.3rem 0.8rem",
                }}
                onClick={() => openCreate("therapist")}
              >
                <FaUserPlus size={12} style={{ marginRight: 5 }} /> Add
                Therapist
              </button>
            </div>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={thStyle}>Name</th>
                  <th style={thStyle}>Email</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Patients</th>
                  <th style={thStyle}>Created</th>
                  <th style={thStyle}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTherapists.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      style={{
                        ...tdStyle,
                        textAlign: "center",
                        color: "#9CA3AF",
                        padding: "2rem",
                      }}
                    >
                      No therapists found
                    </td>
                  </tr>
                ) : (
                  filteredTherapists.map((t) => {
                    const ptCount = getTherapistPatientCount(t.id);
                    const atCapacity = ptCount >= MAX_PATIENTS_PER_THERAPIST;
                    const status = getUserStatus(t);
                    return (
                      <tr
                        key={t.id}
                        style={{
                          background:
                            status === "deactivated" ? "#FAFAFA" : "white",
                          opacity: status === "deactivated" ? 0.7 : 1,
                        }}
                      >
                        <td style={tdStyle}>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                            }}
                          >
                            <Avatar name={t.full_name} color="#0066FF" />
                            <span
                              style={{ fontWeight: 600, fontSize: "0.84rem" }}
                            >
                              {t.full_name}
                            </span>
                          </div>
                        </td>
                        <td style={{ ...tdStyle, color: "#6B7280" }}>
                          {t.email}
                        </td>
                        <td style={tdStyle}>
                          <StatusBadge u={t} />
                        </td>
                        <td style={tdStyle}>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                            }}
                          >
                            <div
                              style={{
                                width: 70,
                                height: 6,
                                background: "#E5E7EB",
                                borderRadius: 3,
                                overflow: "hidden",
                              }}
                            >
                              <div
                                style={{
                                  width: `${(ptCount / MAX_PATIENTS_PER_THERAPIST) * 100}%`,
                                  height: "100%",
                                  background: atCapacity
                                    ? "#EF4444"
                                    : "#10B981",
                                  transition: "width 0.3s",
                                }}
                              />
                            </div>
                            <span
                              style={{
                                fontSize: "0.78rem",
                                fontWeight: 600,
                                color: atCapacity ? "#EF4444" : "#374151",
                              }}
                            >
                              {ptCount}/{MAX_PATIENTS_PER_THERAPIST}
                            </span>
                            {atCapacity && (
                              <span
                                style={{
                                  fontSize: "0.68rem",
                                  background: "#FEF2F2",
                                  color: "#DC2626",
                                  padding: "1px 5px",
                                  borderRadius: 3,
                                }}
                              >
                                Full
                              </span>
                            )}
                          </div>
                        </td>
                        <td
                          style={{
                            ...tdStyle,
                            color: "#9CA3AF",
                            fontSize: "0.78rem",
                          }}
                        >
                          {t.created_at
                            ? format(parseISO(t.created_at), "MMM dd, yyyy")
                            : "\u2014"}
                        </td>
                        <td style={tdStyle}>
                          <div style={{ display: "flex", gap: 4 }}>
                            <button
                              className="btn btn-sm btn-outline"
                              style={{
                                fontSize: "0.76rem",
                                padding: "0.25rem 0.6rem",
                              }}
                              onClick={() => openEdit(t)}
                              title="Edit"
                            >
                              <FaEdit size={11} />
                            </button>
                            {(status === "locked" ||
                              status === "deactivated") &&
                              t.id !== adminUser?.id && (
                                <button
                                  className="btn btn-sm"
                                  style={{
                                    background: "#059669",
                                    color: "white",
                                    border: "none",
                                    fontSize: "0.76rem",
                                    padding: "0.25rem 0.6rem",
                                  }}
                                  onClick={() => handleUnlock(t)}
                                  title="Unlock"
                                >
                                  <FaUnlock size={11} />
                                </button>
                              )}
                            {t.id !== adminUser?.id && (
                              <button
                                className="btn btn-sm"
                                style={{
                                  background: "#FEF2F2",
                                  color: "#DC2626",
                                  border: "1px solid #FECACA",
                                  fontSize: "0.76rem",
                                  padding: "0.25rem 0.6rem",
                                }}
                                onClick={() => setDeleteModal(t)}
                                title="Delete"
                              >
                                <FaTrash size={11} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 PATIENTS SECTION \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 */}
        <div className="card">
          <div
            className="card-header"
            style={{
              background: "linear-gradient(90deg,#059669 0%,#047857 100%)",
              borderRadius: "12px 12px 0 0",
              padding: "0.75rem 1.25rem",
            }}
          >
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
            >
              <FaUserInjured size={15} color="#fff" />
              <h5
                className="card-title mb-0"
                style={{ color: "#fff", fontSize: "0.9375rem", flex: 1 }}
              >
                Patients{" "}
                <span style={{ fontWeight: 400, opacity: 0.85 }}>
                  ({patients.length})
                </span>
              </h5>
              <div
                style={{
                  background: "rgba(255,255,255,0.15)",
                  border: "1px solid rgba(255,255,255,0.3)",
                  borderRadius: 6,
                  padding: "0.3rem 0.6rem",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <FaSearch size={12} color="rgba(255,255,255,0.8)" />
                <input
                  type="text"
                  placeholder="Search patients..."
                  value={searchPatient}
                  onChange={(e) => setSearchPatient(e.target.value)}
                  style={{
                    background: "transparent",
                    border: "none",
                    outline: "none",
                    color: "white",
                    fontSize: "0.8rem",
                    width: 160,
                  }}
                />
              </div>
              <button
                className="btn btn-sm"
                style={{
                  background: "white",
                  color: "#059669",
                  fontWeight: 600,
                  fontSize: "0.8rem",
                  padding: "0.3rem 0.8rem",
                }}
                onClick={() => openCreate("patient")}
              >
                <FaUserPlus size={12} style={{ marginRight: 5 }} /> Add Patient
              </button>
            </div>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={thStyle}>Name</th>
                  <th style={thStyle}>Email</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Assigned Therapist</th>
                  <th style={thStyle}>Created</th>
                  <th style={thStyle}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPatients.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      style={{
                        ...tdStyle,
                        textAlign: "center",
                        color: "#9CA3AF",
                        padding: "2rem",
                      }}
                    >
                      No patients found
                    </td>
                  </tr>
                ) : (
                  filteredPatients.map((p) => {
                    const assignedTherapist = getPatientTherapist(p.id);
                    const status = getUserStatus(p);
                    return (
                      <tr
                        key={p.id}
                        style={{
                          background:
                            status === "deactivated" ? "#FAFAFA" : "white",
                          opacity: status === "deactivated" ? 0.7 : 1,
                        }}
                      >
                        <td style={tdStyle}>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                            }}
                          >
                            <Avatar name={p.full_name} color="#059669" />
                            <span
                              style={{ fontWeight: 600, fontSize: "0.84rem" }}
                            >
                              {p.full_name}
                            </span>
                          </div>
                        </td>
                        <td style={{ ...tdStyle, color: "#6B7280" }}>
                          {p.email}
                        </td>
                        <td style={tdStyle}>
                          <StatusBadge u={p} />
                        </td>
                        <td style={tdStyle}>
                          {assignedTherapist ? (
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 6,
                              }}
                            >
                              <Avatar
                                name={assignedTherapist.full_name}
                                color="#0066FF"
                              />
                              <div>
                                <div
                                  style={{
                                    fontWeight: 600,
                                    fontSize: "0.8rem",
                                  }}
                                >
                                  {assignedTherapist.full_name}
                                </div>
                                <div
                                  style={{
                                    fontSize: "0.72rem",
                                    color: "#9CA3AF",
                                  }}
                                >
                                  {assignedTherapist.email}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <span
                              style={{
                                fontSize: "0.78rem",
                                color: "#F59E0B",
                                fontStyle: "italic",
                              }}
                            >
                              Unassigned
                            </span>
                          )}
                        </td>
                        <td
                          style={{
                            ...tdStyle,
                            color: "#9CA3AF",
                            fontSize: "0.78rem",
                          }}
                        >
                          {p.created_at
                            ? format(parseISO(p.created_at), "MMM dd, yyyy")
                            : "\u2014"}
                        </td>
                        <td style={tdStyle}>
                          <div style={{ display: "flex", gap: 4 }}>
                            <button
                              className="btn btn-sm btn-primary"
                              style={{
                                fontSize: "0.76rem",
                                padding: "0.25rem 0.6rem",
                              }}
                              onClick={() => openAssign(p)}
                              title="Assign Therapist"
                            >
                              <FaUserMd size={11} />
                            </button>
                            <button
                              className="btn btn-sm btn-outline"
                              style={{
                                fontSize: "0.76rem",
                                padding: "0.25rem 0.6rem",
                              }}
                              onClick={() => openEdit(p)}
                              title="Edit"
                            >
                              <FaEdit size={11} />
                            </button>
                            {(status === "locked" ||
                              status === "deactivated") && (
                              <button
                                className="btn btn-sm"
                                style={{
                                  background: "#059669",
                                  color: "white",
                                  border: "none",
                                  fontSize: "0.76rem",
                                  padding: "0.25rem 0.6rem",
                                }}
                                onClick={() => handleUnlock(p)}
                                title="Unlock"
                              >
                                <FaUnlock size={11} />
                              </button>
                            )}
                            <button
                              className="btn btn-sm"
                              style={{
                                background: "#FEF2F2",
                                color: "#DC2626",
                                border: "1px solid #FECACA",
                                fontSize: "0.76rem",
                                padding: "0.25rem 0.6rem",
                              }}
                              onClick={() => setDeleteModal(p)}
                              title="Delete"
                            >
                              <FaTrash size={11} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 MODAL: CREATE \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 */}
      {createModal && (
        <ModalWrapper
          onClose={() => setCreateModal(null)}
          title={`Add New ${createModal === "patient" ? "Patient" : "Therapist"}`}
          accentColor={createModal === "patient" ? "#059669" : "#0066FF"}
        >
          <form onSubmit={handleCreate}>
            <FormField
              label="Full Name"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="e.g. Jane Smith"
              required
            />
            <FormField
              label="Email Address"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="e.g. jane@example.com"
              required
            />
            <FormField
              label="Password"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Min. 8 characters"
              required
              hint="Must be at least 8 characters"
            />
            <FormField
              label="Confirm Password"
              type="password"
              value={form.confirmPassword}
              onChange={(e) =>
                setForm({ ...form, confirmPassword: e.target.value })
              }
              placeholder="Re-enter password"
              required
            />
            {formError && <ErrorBanner msg={formError} />}
            <ModalButtons
              onCancel={() => setCreateModal(null)}
              submitLabel={`Create ${createModal === "patient" ? "Patient" : "Therapist"}`}
              loading={formLoading}
              color={createModal === "patient" ? "#059669" : "#0066FF"}
            />
          </form>
        </ModalWrapper>
      )}

      {/* \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 MODAL: EDIT \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 */}
      {editModal && (
        <ModalWrapper
          onClose={() => setEditModal(null)}
          title={`Edit ${editModal.role === "patient" ? "Patient" : "Therapist"}`}
          accentColor={editModal.role === "patient" ? "#059669" : "#0066FF"}
        >
          <form onSubmit={handleEdit}>
            <FormField
              label="Full Name"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="Full name"
              required
            />
            <FormField
              label="Email Address"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="Email"
              required
            />
            <FormField
              label="New Password"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Leave blank to keep current"
              hint="Min. 8 characters â€” leave blank to keep unchanged"
            />
            {form.password && (
              <FormField
                label="Confirm New Password"
                type="password"
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm({ ...form, confirmPassword: e.target.value })
                }
                placeholder="Re-enter new password"
              />
            )}
            {formError && <ErrorBanner msg={formError} />}
            <ModalButtons
              onCancel={() => setEditModal(null)}
              submitLabel="Save Changes"
              loading={formLoading}
              color={editModal.role === "patient" ? "#059669" : "#0066FF"}
              icon={<FaSave size={13} />}
            />
          </form>
        </ModalWrapper>
      )}

      {/* \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 MODAL: DELETE CONFIRM \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 */}
      {deleteModal && (
        <ModalWrapper
          onClose={() => setDeleteModal(null)}
          title="Delete User"
          accentColor="#EF4444"
        >
          <div style={{ textAlign: "center", padding: "0.5rem 0 1rem" }}>
            <FaExclamationTriangle
              size={40}
              color="#F59E0B"
              style={{ marginBottom: "1rem" }}
            />
            <p
              style={{
                fontSize: "0.95rem",
                color: "#374151",
                marginBottom: "0.5rem",
              }}
            >
              Are you sure you want to delete
            </p>
            <p
              style={{
                fontWeight: 700,
                fontSize: "1.05rem",
                color: "#111827",
                marginBottom: "0.25rem",
              }}
            >
              {deleteModal.full_name}
            </p>
            <p style={{ fontSize: "0.82rem", color: "#6B7280" }}>
              {deleteModal.email} &bull; {deleteModal.role}
            </p>
            <p
              style={{
                fontSize: "0.8rem",
                color: "#DC2626",
                marginTop: "0.75rem",
              }}
            >
              This action cannot be undone.
            </p>
          </div>
          {formError && <ErrorBanner msg={formError} />}
          <ModalButtons
            onCancel={() => setDeleteModal(null)}
            submitLabel="Yes, Delete"
            loading={formLoading}
            color="#EF4444"
            onSubmit={handleDelete}
          />
        </ModalWrapper>
      )}

      {/* \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 MODAL: ASSIGN THERAPIST \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 */}
      {assignModal && (
        <ModalWrapper
          onClose={() => setAssignModal(null)}
          title={`Assign Therapist \u2014 ${assignModal.full_name}`}
          accentColor="#0066FF"
        >
          <p
            style={{
              fontSize: "0.83rem",
              color: "#6B7280",
              marginBottom: "0.75rem",
            }}
          >
            Select one therapist. Therapists at capacity (
            {MAX_PATIENTS_PER_THERAPIST} patients) cannot accept more.
          </p>
          <div
            style={{
              maxHeight: 300,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div
              onClick={() => setSelectedTherapistId(null)}
              style={{
                padding: "0.65rem 1rem",
                border: `2px solid ${selectedTherapistId === null ? "#0066FF" : "#E5E7EB"}`,
                borderRadius: 8,
                cursor: "pointer",
                background: selectedTherapistId === null ? "#EEF2FF" : "white",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <FaTimes size={13} color="#9CA3AF" />
              <span
                style={{
                  fontSize: "0.84rem",
                  color: "#6B7280",
                  fontStyle: "italic",
                }}
              >
                Unassign (no therapist)
              </span>
            </div>
            {therapists.map((t) => {
              const ptCount = getTherapistPatientCount(t.id);
              const isCurrentTherapist = assignments.some(
                (a) =>
                  a.patient_id === assignModal.id && a.therapist_id === t.id,
              );
              const wouldExceed =
                !isCurrentTherapist && ptCount >= MAX_PATIENTS_PER_THERAPIST;
              const isSelected = selectedTherapistId === t.id;
              return (
                <div
                  key={t.id}
                  onClick={() => !wouldExceed && setSelectedTherapistId(t.id)}
                  style={{
                    padding: "0.65rem 1rem",
                    border: `2px solid ${isSelected ? "#0066FF" : "#E5E7EB"}`,
                    borderRadius: 8,
                    cursor: wouldExceed ? "not-allowed" : "pointer",
                    background: isSelected
                      ? "#EEF2FF"
                      : wouldExceed
                        ? "#F9FAFB"
                        : "white",
                    opacity: wouldExceed ? 0.55 : 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 10 }}
                  >
                    <Avatar name={t.full_name} color="#0066FF" />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: "0.82rem" }}>
                        {t.full_name}
                      </div>
                      <div style={{ fontSize: "0.72rem", color: "#9CA3AF" }}>
                        {t.email}
                      </div>
                    </div>
                  </div>
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 6 }}
                  >
                    <span
                      style={{
                        fontSize: "0.75rem",
                        fontWeight: 600,
                        color:
                          ptCount >= MAX_PATIENTS_PER_THERAPIST
                            ? "#DC2626"
                            : "#6B7280",
                      }}
                    >
                      {ptCount}/{MAX_PATIENTS_PER_THERAPIST}
                    </span>
                    {wouldExceed && (
                      <span
                        style={{
                          fontSize: "0.68rem",
                          background: "#FEF2F2",
                          color: "#DC2626",
                          padding: "1px 5px",
                          borderRadius: 3,
                        }}
                      >
                        Full
                      </span>
                    )}
                    {isSelected && <FaCheckCircle size={13} color="#0066FF" />}
                  </div>
                </div>
              );
            })}
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 8,
              marginTop: "1.25rem",
              paddingTop: "1rem",
              borderTop: "1px solid #E5E7EB",
            }}
          >
            <button
              className="btn btn-outline"
              onClick={() => setAssignModal(null)}
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleAssign}
              disabled={formLoading}
              style={{ minWidth: 130 }}
            >
              {formLoading ? "Saving..." : "Confirm Assignment"}
            </button>
          </div>
        </ModalWrapper>
      )}
    </div>
  );
};

/* \u2500\u2500\u2500 shared modal sub-components \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
function ModalWrapper({ children, onClose, title, accentColor }) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.45)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
    >
      <div
        style={{
          background: "white",
          borderRadius: 14,
          width: "90%",
          maxWidth: 480,
          maxHeight: "90vh",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
        }}
      >
        <div
          style={{
            padding: "1.1rem 1.25rem",
            borderBottom: "1px solid #E5E7EB",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: `4px solid ${accentColor}`,
            borderRadius: "10px 10px 0 0",
          }}
        >
          <h5 style={{ margin: 0, fontSize: "1rem", fontWeight: 700 }}>
            {title}
          </h5>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              fontSize: "1.1rem",
              color: "#6B7280",
              cursor: "pointer",
              padding: 4,
              borderRadius: 4,
            }}
          >
            <FaTimes />
          </button>
        </div>
        <div style={{ padding: "1.25rem", overflowY: "auto" }}>{children}</div>
      </div>
    </div>
  );
}

function ErrorBanner({ msg }) {
  return (
    <div
      style={{
        background: "#FEF2F2",
        border: "1px solid #FECACA",
        color: "#DC2626",
        borderRadius: 6,
        padding: "0.5rem 0.75rem",
        fontSize: "0.82rem",
        marginBottom: "0.75rem",
        display: "flex",
        alignItems: "center",
        gap: 6,
      }}
    >
      <FaExclamationTriangle size={12} /> {msg}
    </div>
  );
}

function ModalButtons({
  onCancel,
  submitLabel,
  loading,
  color = "#0066FF",
  onSubmit,
  icon,
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "flex-end",
        gap: 8,
        paddingTop: "0.75rem",
        borderTop: "1px solid #E5E7EB",
        marginTop: "0.75rem",
      }}
    >
      <button
        type="button"
        className="btn btn-outline"
        onClick={onCancel}
        disabled={loading}
      >
        Cancel
      </button>
      <button
        type={onSubmit ? "button" : "submit"}
        onClick={onSubmit}
        className="btn"
        style={{
          background: color,
          color: "white",
          border: "none",
          minWidth: 130,
          display: "flex",
          alignItems: "center",
          gap: 6,
          justifyContent: "center",
        }}
        disabled={loading}
      >
        {icon}
        {loading ? "Saving..." : submitLabel}
      </button>
    </div>
  );
}

export default UserManagement;
