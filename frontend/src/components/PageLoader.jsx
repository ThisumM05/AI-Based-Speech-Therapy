import React, { useEffect, useState } from "react";

const PageLoader = () => {
  const [progress, setProgress] = useState(8);

  useEffect(() => {
    // Animate progress bar: fast at first, then slows down
    const steps = [
      { target: 35, delay: 80 },
      { target: 60, delay: 160 },
      { target: 78, delay: 120 },
      { target: 90, delay: 200 },
      { target: 97, delay: 300 },
    ];

    let idx = 0;
    const run = () => {
      if (idx >= steps.length) return;
      const { target, delay } = steps[idx++];
      setTimeout(() => {
        setProgress(target);
        run();
      }, delay);
    };
    run();
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "#ffffff",
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "1.5rem",
      }}
    >
      {/* Logo / Brand mark */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "0.75rem",
        }}
      >
        {/* Icon ring */}
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #4F46E5 0%, #0066FF 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 8px 32px rgba(79,70,229,0.25)",
            animation: "loaderPulse 1.6s ease-in-out infinite",
          }}
        >
          {/* Speech bubble icon */}
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
            <path
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.862 9.862 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              stroke="#fff"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Brand name */}
        <div style={{ textAlign: "center" }}>
          <p
            style={{
              margin: 0,
              fontWeight: 800,
              fontSize: "1.15rem",
              color: "#111827",
              letterSpacing: "-0.3px",
            }}
          >
            SpeechTherapy AI
          </p>
          <p
            style={{
              margin: "0.2rem 0 0",
              fontSize: "0.78rem",
              color: "#6B7280",
              fontWeight: 500,
            }}
          >
            Loading…
          </p>
        </div>
      </div>

      {/* Progress bar */}
      <div
        style={{
          width: 200,
          height: 4,
          background: "#E5E7EB",
          borderRadius: 999,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${progress}%`,
            background: "linear-gradient(90deg, #4F46E5, #0066FF)",
            borderRadius: 999,
            transition: "width 0.35s cubic-bezier(0.4,0,0.2,1)",
          }}
        />
      </div>

      <style>{`
        @keyframes loaderPulse {
          0%, 100% { transform: scale(1); box-shadow: 0 8px 32px rgba(79,70,229,0.25); }
          50% { transform: scale(1.06); box-shadow: 0 12px 40px rgba(79,70,229,0.38); }
        }
      `}</style>
    </div>
  );
};

export default PageLoader;
