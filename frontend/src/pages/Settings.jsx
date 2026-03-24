import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { adminAPI } from "../services/api";
import {
  FaCog,
  FaLock,
  FaDatabase,
  FaSave,
  FaUndo,
  FaCheckCircle,
  FaFolderOpen,
  FaDownload,
  FaShieldAlt,
} from "react-icons/fa";
import AdminSidebar from "../components/layout/AdminSidebar";
import toast from "react-hot-toast";
import "../styles/dashboard.css";

const Settings = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("system");
  const [loading, setLoading] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const folderInputRef = useRef(null);

  // Called when the OS folder-picker returns files from the chosen directory
  const handleFolderSelected = (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // file.path is available in Electron / local Chromium builds
    // webkitRelativePath looks like "FolderName/subfile.ext" — extract the root
    const first = files[0];
    let resolved = "";

    if (first.path) {
      // Full absolute path available (Electron / Node-webkit)
      const sep = first.path.includes("\\") ? "\\" : "/";
      const parts = first.path.split(sep);
      parts.pop(); // remove filename
      resolved = parts.join(sep) || sep;
    } else {
      // Browser sandbox: only the folder name is accessible
      const folderName = first.webkitRelativePath.split("/")[0];
      resolved = folderName;
    }

    handleDataChange("backupFolderPath", resolved);
    // Reset the input so the same folder can be re-selected
    e.target.value = "";
  };

  // System Configuration State
  const [systemSettings, setSystemSettings] = useState({
    appName: "AI Therapy",
    appDescription: "Advanced AI-powered speech therapy and analysis platform",
    timezone: "America/New_York",
    dateFormat: "YYYY-MM-DD",
    timeFormat: "24h",
    maintenanceMode: false,
    language: "en",
  });

  // Security & Authentication State
  const [securitySettings, setSecuritySettings] = useState({
    minPasswordLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
    passwordExpirationDays: 90,
    preventPasswordReuse: true,
    passwordReuseLimit: 5,
  });

  // Data Management State
  const [dataSettings, setDataSettings] = useState({
    autoBackupEnabled: true,
    backupSchedule: "daily",
    backupTime: "02:00",
    backupRetentionDays: 30,
    backupFolderPath: "",
    lastBackupDate: null,
    lastBackupFile: null,
  });

  // Account Lockout State
  const [lockoutSettings, setLockoutSettings] = useState({
    maxFailedAttempts: 3,
    lockoutDurationMinutes: 5,
  });
  const [lockoutLoading, setLockoutLoading] = useState(false);
  const [lockoutSaved, setLockoutSaved] = useState(false);

  useEffect(() => {
    adminAPI
      .getLockoutSettings()
      .then((res) => setLockoutSettings(res.data))
      .catch(() => {});
  }, []);

  const handleLockoutChange = (field, value) => {
    setLockoutSettings((prev) => ({ ...prev, [field]: value }));
    setLockoutSaved(false);
  };

  const handleSaveLockout = async () => {
    setLockoutLoading(true);
    try {
      const res = await adminAPI.updateLockoutSettings(lockoutSettings);
      setLockoutSettings(res.data);
      setLockoutSaved(true);
      toast.success(
        "Lockout settings updated — changes are active immediately",
      );
    } catch (error) {
      toast.error("Failed to save lockout settings");
    } finally {
      setLockoutLoading(false);
    }
  };

  const handleSystemChange = (field, value) => {
    setSystemSettings((prev) => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleSecurityChange = (field, value) => {
    setSecuritySettings((prev) => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleDataChange = (field, value) => {
    setDataSettings((prev) => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      // TODO: Implement API call to save settings
      // await adminAPI.updateSettings({
      //     system: systemSettings,
      //     security: securitySettings,
      //     hipaa: hipaaSettings,
      //     data: dataSettings
      // });

      toast.success("Settings saved successfully!");
      setHasChanges(false);
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error("Failed to save settings");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    // Reset to last saved values (placeholder for now)
    toast.info("Settings reset to last saved values");
    setHasChanges(false);
  };

  const handleManualBackup = async () => {
    if (!dataSettings.backupFolderPath.trim()) {
      toast.error("Please enter a backup folder path first");
      return;
    }
    setLoading(true);
    try {
      const res = await adminAPI.createBackup(
        dataSettings.backupFolderPath.trim(),
      );
      toast.success(`Backup saved: ${res.data.fileName}`);
      setDataSettings((prev) => ({
        ...prev,
        lastBackupDate: new Date().toISOString(),
        lastBackupFile: res.data.filePath,
      }));
    } catch (error) {
      console.error("Error creating backup:", error);
      toast.error(error?.response?.data?.message || "Failed to create backup");
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: "system", label: "System Configuration", icon: FaCog },
    { id: "security", label: "Security & Authentication", icon: FaLock },
    { id: "data", label: "Data Management", icon: FaDatabase },
  ];

  return (
    <div className="dashboard-container">
      <AdminSidebar />
      <div className="dashboard-main">
        {/* Header */}
        <div className="dashboard-header">
          <div className="header-left">
            <h1>System Settings</h1>
            <p className="header-welcome">
              <span className="badge badge-success">🔒 ADMIN ONLY</span>{" "}
              Configure application settings and compliance parameters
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

        {/* Settings Tabs */}
        <div className="card mb-4">
          <div className="card-body" style={{ padding: 0 }}>
            <div
              className="d-flex"
              style={{ borderBottom: "2px solid #E9ECEF" }}
            >
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`btn ${activeTab === tab.id ? "btn-primary" : "btn-outline"}`}
                  style={{
                    flex: 1,
                    borderRadius: 0,
                    borderBottom:
                      activeTab === tab.id ? "3px solid #0066FF" : "none",
                    padding: "1rem",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "0.5rem",
                  }}
                >
                  <tab.icon size={18} />
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* System Configuration Tab */}
        {activeTab === "system" && (
          <div className="card">
            <div className="card-header">
              <h5 className="card-title">System Configuration</h5>
              <span className="text-small text-muted">
                Application-wide settings
              </span>
            </div>
            <div className="card-body">
              <div style={{ maxWidth: "800px" }}>
                {/* Application Name */}
                <div className="mb-4">
                  <label className="form-label">Application Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={systemSettings.appName}
                    onChange={(e) =>
                      handleSystemChange("appName", e.target.value)
                    }
                  />
                  <p className="text-tiny text-muted mt-1">
                    Displayed in headers and emails
                  </p>
                </div>

                {/* Application Description */}
                <div className="mb-4">
                  <label className="form-label">Application Description</label>
                  <textarea
                    className="form-control"
                    rows="3"
                    value={systemSettings.appDescription}
                    onChange={(e) =>
                      handleSystemChange("appDescription", e.target.value)
                    }
                  />
                  <p className="text-tiny text-muted mt-1">
                    Brief description of the system
                  </p>
                </div>

                {/* Timezone */}
                <div className="mb-4">
                  <label className="form-label">System Timezone</label>
                  <select
                    className="form-control"
                    value={systemSettings.timezone}
                    onChange={(e) =>
                      handleSystemChange("timezone", e.target.value)
                    }
                  >
                    <option value="America/New_York">Eastern Time (ET)</option>
                    <option value="America/Chicago">Central Time (CT)</option>
                    <option value="America/Denver">Mountain Time (MT)</option>
                    <option value="America/Los_Angeles">
                      Pacific Time (PT)
                    </option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Security & Authentication Tab */}
        {activeTab === "security" && (
          <div className="card">
            <div className="card-header">
              <h5 className="card-title">Security & Authentication</h5>
              <span className="text-small text-muted">
                Password policy and authentication settings
              </span>
            </div>
            <div className="card-body">
              <div style={{ maxWidth: "800px" }}>
                <h6 className="mb-3">Password Policy</h6>

                {/* Minimum Password Length */}
                <div className="mb-4">
                  <label className="form-label">Minimum Password Length</label>
                  <input
                    type="number"
                    className="form-control"
                    min="6"
                    max="32"
                    value={securitySettings.minPasswordLength}
                    onChange={(e) =>
                      handleSecurityChange(
                        "minPasswordLength",
                        parseInt(e.target.value),
                      )
                    }
                  />
                  <p className="text-tiny text-muted mt-1">
                    Recommended: 8-16 characters
                  </p>
                </div>

                {/* Password Requirements */}
                <div className="mb-4">
                  <label className="form-label mb-3">
                    Password Complexity Requirements
                  </label>

                  <div className="mb-2">
                    <label className="d-flex align-items-center gap-2">
                      <input
                        type="checkbox"
                        checked={securitySettings.requireUppercase}
                        onChange={(e) =>
                          handleSecurityChange(
                            "requireUppercase",
                            e.target.checked,
                          )
                        }
                      />
                      <span className="text-small">
                        Require uppercase letters (A-Z)
                      </span>
                    </label>
                  </div>

                  <div className="mb-2">
                    <label className="d-flex align-items-center gap-2">
                      <input
                        type="checkbox"
                        checked={securitySettings.requireLowercase}
                        onChange={(e) =>
                          handleSecurityChange(
                            "requireLowercase",
                            e.target.checked,
                          )
                        }
                      />
                      <span className="text-small">
                        Require lowercase letters (a-z)
                      </span>
                    </label>
                  </div>

                  <div className="mb-2">
                    <label className="d-flex align-items-center gap-2">
                      <input
                        type="checkbox"
                        checked={securitySettings.requireNumbers}
                        onChange={(e) =>
                          handleSecurityChange(
                            "requireNumbers",
                            e.target.checked,
                          )
                        }
                      />
                      <span className="text-small">Require numbers (0-9)</span>
                    </label>
                  </div>

                  <div className="mb-2">
                    <label className="d-flex align-items-center gap-2">
                      <input
                        type="checkbox"
                        checked={securitySettings.requireSpecialChars}
                        onChange={(e) =>
                          handleSecurityChange(
                            "requireSpecialChars",
                            e.target.checked,
                          )
                        }
                      />
                      <span className="text-small">
                        Require special characters (!@#$%^&*)
                      </span>
                    </label>
                  </div>
                </div>

                {/* Password Expiration */}
                <div className="mb-4">
                  <label className="form-label">
                    Password Expiration Period
                  </label>
                  <select
                    className="form-control"
                    value={securitySettings.passwordExpirationDays}
                    onChange={(e) =>
                      handleSecurityChange(
                        "passwordExpirationDays",
                        parseInt(e.target.value),
                      )
                    }
                  >
                    <option value="0">Never expire</option>
                    <option value="30">30 days</option>
                    <option value="60">60 days</option>
                    <option value="90">90 days (Recommended)</option>
                    <option value="180">180 days</option>
                  </select>
                  <p className="text-tiny text-muted mt-1">
                    Force users to change password after specified period
                  </p>
                </div>

                {/* Prevent Password Reuse */}
                <div className="mb-4">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <label className="form-label mb-0">
                      Prevent Password Reuse
                    </label>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={securitySettings.preventPasswordReuse}
                        onChange={(e) =>
                          handleSecurityChange(
                            "preventPasswordReuse",
                            e.target.checked,
                          )
                        }
                      />
                      <span className="slider round"></span>
                    </label>
                  </div>
                  {securitySettings.preventPasswordReuse && (
                    <div>
                      <label className="form-label text-small">
                        Remember last N passwords
                      </label>
                      <input
                        type="number"
                        className="form-control"
                        min="1"
                        max="10"
                        value={securitySettings.passwordReuseLimit}
                        onChange={(e) =>
                          handleSecurityChange(
                            "passwordReuseLimit",
                            parseInt(e.target.value),
                          )
                        }
                      />
                      <p className="text-tiny text-muted mt-1">
                        Users cannot reuse their last{" "}
                        {securitySettings.passwordReuseLimit} passwords
                      </p>
                    </div>
                  )}
                </div>

                {/* Current Policy Preview */}
                <div
                  className="alert alert-info"
                  style={{
                    background: "#EFF6FF",
                    border: "1px solid #0066FF",
                    borderRadius: "8px",
                  }}
                >
                  <h6 className="mb-2">Current Password Policy</h6>
                  <ul className="mb-0" style={{ paddingLeft: "1.5rem" }}>
                    <li className="text-small">
                      Minimum {securitySettings.minPasswordLength} characters
                    </li>
                    {securitySettings.requireUppercase && (
                      <li className="text-small">
                        Must contain uppercase letters
                      </li>
                    )}
                    {securitySettings.requireLowercase && (
                      <li className="text-small">
                        Must contain lowercase letters
                      </li>
                    )}
                    {securitySettings.requireNumbers && (
                      <li className="text-small">Must contain numbers</li>
                    )}
                    {securitySettings.requireSpecialChars && (
                      <li className="text-small">
                        Must contain special characters
                      </li>
                    )}
                    {securitySettings.passwordExpirationDays > 0 && (
                      <li className="text-small">
                        Password expires every{" "}
                        {securitySettings.passwordExpirationDays} days
                      </li>
                    )}
                    {securitySettings.preventPasswordReuse && (
                      <li className="text-small">
                        Cannot reuse last {securitySettings.passwordReuseLimit}{" "}
                        passwords
                      </li>
                    )}
                  </ul>
                </div>

                <hr className="my-4" />

                {/* ── Account Lockout ── */}
                <h6
                  className="mb-3"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                  }}
                >
                  <FaShieldAlt color="#EF4444" size={14} />
                  Account Lockout Policy
                </h6>

                <div
                  style={{
                    background: "#FEF2F2",
                    border: "1px solid #FECACA",
                    borderRadius: "8px",
                    padding: "1rem",
                    marginBottom: "1.5rem",
                    fontSize: "0.82rem",
                    color: "#991B1B",
                  }}
                >
                  Changes take effect immediately for all subsequent login
                  attempts — no restart required.
                </div>

                {/* Max failed attempts */}
                <div className="mb-4">
                  <label className="form-label">
                    Failed Attempts Before Lockout
                  </label>
                  <input
                    type="number"
                    className="form-control"
                    min="1"
                    max="20"
                    value={lockoutSettings.maxFailedAttempts}
                    onChange={(e) =>
                      handleLockoutChange(
                        "maxFailedAttempts",
                        parseInt(e.target.value) || 1,
                      )
                    }
                    style={{ maxWidth: "160px" }}
                  />
                  <p className="text-tiny text-muted mt-1">
                    Account locks after this many consecutive failed login
                    attempts. Recommended: 3–5.
                  </p>
                </div>

                {/* Lockout duration */}
                <div className="mb-4">
                  <label className="form-label">
                    Lockout Duration (minutes)
                  </label>
                  <input
                    type="number"
                    className="form-control"
                    min="0"
                    max="10080"
                    value={lockoutSettings.lockoutDurationMinutes}
                    onChange={(e) =>
                      handleLockoutChange(
                        "lockoutDurationMinutes",
                        parseInt(e.target.value) || 0,
                      )
                    }
                    style={{ maxWidth: "160px" }}
                  />
                  <p className="text-tiny text-muted mt-1">
                    Auto-unlock after this many minutes. Set to{" "}
                    <strong>0</strong> to require manual admin unlock only.
                    Recommended: 5–30. Max: 10080 (1 week).
                  </p>
                </div>

                {/* Current lockout summary */}
                <div
                  style={{
                    background: "#F0FDF4",
                    border: "1px solid #BBF7D0",
                    borderRadius: "8px",
                    padding: "0.85rem 1rem",
                    marginBottom: "1.25rem",
                    fontSize: "0.82rem",
                    color: "#166534",
                  }}
                >
                  <strong>Active policy:</strong> Lock after{" "}
                  <strong>{lockoutSettings.maxFailedAttempts}</strong> failed
                  attempt
                  {lockoutSettings.maxFailedAttempts !== 1 ? "s" : ""}.{" "}
                  {lockoutSettings.lockoutDurationMinutes > 0
                    ? `Auto-unlock after ${lockoutSettings.lockoutDurationMinutes} minute${lockoutSettings.lockoutDurationMinutes !== 1 ? "s" : ""}.`
                    : "Manual admin unlock required (no auto-unlock)."}{" "}
                  Locked accounts can always be manually unlocked from User
                  Management.
                </div>

                <button
                  className="btn btn-primary"
                  onClick={handleSaveLockout}
                  disabled={lockoutLoading}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                  }}
                >
                  {lockoutSaved ? (
                    <FaCheckCircle size={14} />
                  ) : (
                    <FaSave size={14} />
                  )}
                  {lockoutLoading
                    ? "Saving..."
                    : lockoutSaved
                      ? "Saved"
                      : "Apply Lockout Settings"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Data Management Tab */}
        {activeTab === "data" && (
          <div className="card">
            <div className="card-header">
              <h5 className="card-title">Data Management</h5>
              <span className="text-small text-muted">
                Backup and data retention settings
              </span>
            </div>
            <div className="card-body">
              <div style={{ maxWidth: "800px" }}>
                <h6 className="mb-3">Backup Settings</h6>

                <div className="mb-4">
                  <div
                    className="d-flex justify-content-between align-items-center p-3"
                    style={{ background: "#F8F9FA", borderRadius: "8px" }}
                  >
                    <div>
                      <h6 className="mb-1">Enable Automatic Backups</h6>
                      <p className="text-small text-muted mb-0">
                        Regularly backup database to prevent data loss
                      </p>
                    </div>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={dataSettings.autoBackupEnabled}
                        onChange={(e) =>
                          handleDataChange(
                            "autoBackupEnabled",
                            e.target.checked,
                          )
                        }
                      />
                      <span className="slider round"></span>
                    </label>
                  </div>
                </div>

                {dataSettings.autoBackupEnabled && (
                  <>
                    <div className="mb-4">
                      <label className="form-label">Backup Schedule</label>
                      <select
                        className="form-control"
                        value={dataSettings.backupSchedule}
                        onChange={(e) =>
                          handleDataChange("backupSchedule", e.target.value)
                        }
                      >
                        <option value="hourly">Every Hour</option>
                        <option value="daily">Daily (Recommended)</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                    </div>

                    <div className="mb-4">
                      <label className="form-label">Backup Time</label>
                      <input
                        type="time"
                        className="form-control"
                        value={dataSettings.backupTime}
                        onChange={(e) =>
                          handleDataChange("backupTime", e.target.value)
                        }
                      />
                      <p className="text-tiny text-muted mt-1">
                        Scheduled time for automatic backups (system timezone)
                      </p>
                    </div>

                    <div className="mb-4">
                      <label className="form-label">
                        Backup Retention Period
                      </label>
                      <select
                        className="form-control"
                        value={dataSettings.backupRetentionDays}
                        onChange={(e) =>
                          handleDataChange(
                            "backupRetentionDays",
                            parseInt(e.target.value),
                          )
                        }
                      >
                        <option value="7">7 days</option>
                        <option value="14">14 days</option>
                        <option value="30">30 days (Recommended)</option>
                        <option value="60">60 days</option>
                        <option value="90">90 days</option>
                      </select>
                      <p className="text-tiny text-muted mt-1">
                        Older backups will be automatically deleted
                      </p>
                    </div>

                    <div className="mb-4">
                      <label className="form-label">
                        <FaFolderOpen
                          className="me-2"
                          style={{ color: "#F59E0B" }}
                        />
                        Backup Save Location
                      </label>

                      {/* Hidden folder picker — triggered by the Browse button */}
                      <input
                        ref={folderInputRef}
                        type="file"
                        // @ts-ignore — non-standard but widely supported
                        webkitdirectory=""
                        directory=""
                        multiple
                        style={{ display: "none" }}
                        onChange={handleFolderSelected}
                      />

                      <div className="d-flex gap-2 align-items-center">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Click Browse or type a path — e.g. C:\Backups"
                          value={dataSettings.backupFolderPath}
                          onChange={(e) =>
                            handleDataChange("backupFolderPath", e.target.value)
                          }
                          style={{ flex: 1 }}
                        />
                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ whiteSpace: "nowrap" }}
                          onClick={() => folderInputRef.current?.click()}
                        >
                          <FaFolderOpen
                            className="me-2"
                            style={{ color: "#F59E0B" }}
                          />
                          Browse…
                        </button>
                      </div>

                      <p className="text-tiny text-muted mt-1">
                        Use <strong>Browse…</strong> to pick a folder from your
                        device, or type the full path manually. The backup is
                        saved as a
                        <code style={{ marginLeft: "0.25rem" }}>.sql</code>{" "}
                        file.
                      </p>
                    </div>
                  </>
                )}

                <hr className="my-4" />

                {/* Manual Backup */}
                <div className="mb-4">
                  <h6 className="mb-3">Manual Backup</h6>
                  <div
                    className="p-4"
                    style={{ background: "#F8F9FA", borderRadius: "8px" }}
                  >
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <div>
                        <h6 className="mb-1">Create Backup Now</h6>
                        <p className="text-small text-muted mb-0">
                          {dataSettings.lastBackupDate
                            ? `Last backup: ${new Date(dataSettings.lastBackupDate).toLocaleString()}`
                            : "No recent backups found"}
                        </p>
                        {dataSettings.lastBackupFile && (
                          <p
                            className="text-tiny mt-1 mb-0"
                            style={{ color: "#10B981", wordBreak: "break-all" }}
                          >
                            <FaDownload size={11} className="me-1" />
                            Saved to: {dataSettings.lastBackupFile}
                          </p>
                        )}
                      </div>
                      <button
                        className="btn btn-primary"
                        onClick={handleManualBackup}
                        disabled={
                          loading || !dataSettings.backupFolderPath.trim()
                        }
                        title={
                          !dataSettings.backupFolderPath.trim()
                            ? "Enter a backup folder path above"
                            : "Create SQL backup now"
                        }
                      >
                        {loading ? "Creating Backup..." : "Create Backup"}
                      </button>
                    </div>
                    <div
                      className="alert alert-warning mb-0"
                      style={{
                        background: "#FEF3C7",
                        border: "1px solid #F59E0B",
                      }}
                    >
                      <p className="text-small mb-0">
                        ⚠️ Manual backups may take several minutes depending on
                        database size
                      </p>
                    </div>
                  </div>
                </div>

                {/* Backup Info */}
                <div
                  className="alert alert-info"
                  style={{
                    background: "#EFF6FF",
                    border: "1px solid #0066FF",
                    borderRadius: "8px",
                  }}
                >
                  <h6 className="mb-2">Current Backup Configuration</h6>
                  <ul className="mb-0" style={{ paddingLeft: "1.5rem" }}>
                    <li className="text-small">
                      Auto-backup:{" "}
                      {dataSettings.autoBackupEnabled ? "Enabled" : "Disabled"}
                    </li>
                    {dataSettings.autoBackupEnabled && (
                      <>
                        <li className="text-small">
                          Schedule: {dataSettings.backupSchedule} at{" "}
                          {dataSettings.backupTime}
                        </li>
                        <li className="text-small">
                          Retention: {dataSettings.backupRetentionDays} days
                        </li>
                        <li className="text-small">
                          Save folder:{" "}
                          {dataSettings.backupFolderPath || (
                            <span className="text-muted">not set</span>
                          )}
                        </li>
                      </>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Save/Reset Buttons */}
        {hasChanges && (
          <div
            className="card"
            style={{
              position: "sticky",
              bottom: "1rem",
              background: "#FEF3C7",
              border: "2px solid #F59E0B",
            }}
          >
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="mb-1">Unsaved Changes</h6>
                  <p className="text-small text-muted mb-0">
                    You have unsaved changes in your settings
                  </p>
                </div>
                <div className="d-flex gap-2">
                  <button className="btn btn-outline" onClick={handleReset}>
                    <FaUndo className="me-2" />
                    Reset
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={handleSave}
                    disabled={loading}
                  >
                    <FaSave className="me-2" />
                    {loading ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Custom Toggle Switch Styles */}
      <style>{`
                .switch {
                    position: relative;
                    display: inline-block;
                    width: 48px;
                    height: 24px;
                }

                .switch input {
                    opacity: 0;
                    width: 0;
                    height: 0;
                }

                .slider {
                    position: absolute;
                    cursor: pointer;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background-color: #ccc;
                    transition: .4s;
                }

                .slider:before {
                    position: absolute;
                    content: "";
                    height: 18px;
                    width: 18px;
                    left: 3px;
                    bottom: 3px;
                    background-color: white;
                    transition: .4s;
                }

                input:checked + .slider {
                    background-color: #0066FF;
                }

                input:focus + .slider {
                    box-shadow: 0 0 1px #0066FF;
                }

                input:checked + .slider:before {
                    transform: translateX(24px);
                }

                .slider.round {
                    border-radius: 24px;
                }

                .slider.round:before {
                    border-radius: 50%;
                }
            `}</style>
    </div>
  );
};

export default Settings;
