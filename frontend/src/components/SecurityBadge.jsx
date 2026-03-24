/**
 * SecurityBadge — small, non-intrusive security status pill.
 * Renders inline with no layout impact.
 *
 * Usage:
 *   <SecurityBadge type="jwt" />
 *   <SecurityBadge type="encrypted" />
 *   <SecurityBadge type="secure" />
 *   <SecurityBadge type="rbac" />
 */

import React from "react";
import {
  FaLock,
  FaShieldAlt,
  FaUserShield,
  FaCheckCircle,
} from "react-icons/fa";

const BADGES = {
  secure: {
    icon: <FaLock size={9} />,
    label: "Secure Connection",
    color: "#10B981",
    bg: "#ECFDF5",
    border: "#A7F3D0",
  },
  encrypted: {
    icon: <FaLock size={9} />,
    label: "Encrypted Storage",
    color: "#0066FF",
    bg: "#EFF6FF",
    border: "#BFDBFE",
  },
  jwt: {
    icon: <FaShieldAlt size={9} />,
    label: "Authenticated Session",
    color: "#7C3AED",
    bg: "#F5F3FF",
    border: "#DDD6FE",
  },
  rbac: {
    icon: <FaUserShield size={9} />,
    label: "Role-Based Access",
    color: "#0E7490",
    bg: "#ECFEFF",
    border: "#A5F3FC",
  },
  verified: {
    icon: <FaCheckCircle size={9} />,
    label: "HIPAA Verified",
    color: "#059669",
    bg: "#ECFDF5",
    border: "#A7F3D0",
  },
};

export default function SecurityBadge({ type = "secure", style = {} }) {
  const cfg = BADGES[type] || BADGES.secure;

  return (
    <span
      title={cfg.label}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.3rem",
        fontSize: "0.68rem",
        fontWeight: 600,
        color: cfg.color,
        background: cfg.bg,
        border: `1px solid ${cfg.border}`,
        borderRadius: "999px",
        padding: "0.18rem 0.55rem",
        letterSpacing: "0.01em",
        whiteSpace: "nowrap",
        userSelect: "none",
        ...style,
      }}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  );
}
