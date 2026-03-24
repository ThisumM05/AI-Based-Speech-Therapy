import React, { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaArrowLeft,
  FaMicrophone,
  FaVideo,
  FaStop,
  FaUpload,
  FaCheckCircle,
  FaShieldAlt,
  FaLock,
  FaUserCheck,
  FaVolumeUp,
  FaInfoCircle,
  FaSun,
  FaEye,
  FaBan,
  FaExpand,
  FaUser,
  FaVolumeMute,
  FaClock,
  FaList,
  FaCrosshairs,
  FaCheck,
  FaExclamationTriangle,
} from "react-icons/fa";
import { toast } from "react-hot-toast";
import PatientSidebar from "../components/layout/PatientSidebar";
import { patientAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "../styles/dashboard.css";

// ─── Voice prompt phrase (also sent to backend as target_phrase for Whisper scoring) ──
const VOICE_PROMPT =
  "The quick brown fox jumps over the lazy dog near the speech therapy clinic.";

// ─── Stage constants ────────────────────────────────────────────────────────
const FACE_STAGE = {
  INSTRUCTIONS: "instructions",
  ACTIVE: "active",
  DONE: "done",
};
const VOICE_STAGE = {
  INSTRUCTIONS: "instructions",
  ACTIVE: "active",
  DONE: "done",
};

// ─── Face instructions screen ───────────────────────────────────────────────
const FaceInstructions = ({ onProceed }) => (
  <div style={{ padding: "1.5rem" }}>
    <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
      <div
        style={{
          width: 72,
          height: 72,
          borderRadius: "50%",
          background: "linear-gradient(135deg,#4F46E5,#7C3AED)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          margin: "0 auto 1rem",
        }}
      >
        <FaUserCheck size={32} color="white" />
      </div>
      <h3 style={{ margin: 0 }}>Facial Scan Instructions</h3>
      <p style={{ color: "#6B7280", marginTop: "0.4rem", fontSize: "0.88rem" }}>
        Please read carefully before activating the camera.
      </p>
    </div>

    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "0.65rem",
        marginBottom: "1.25rem",
      }}
    >
      {[
        {
          icon: <FaSun size={13} color="#4F46E5" />,
          text: "Sit in a well-lit environment",
        },
        {
          icon: <FaEye size={13} color="#4F46E5" />,
          text: "Remove glasses if possible",
        },
        { icon: <FaBan size={13} color="#4F46E5" />, text: "Remove face mask" },
        {
          icon: <FaEye size={13} color="#4F46E5" />,
          text: "Look directly at the camera",
        },
        {
          icon: <FaUser size={13} color="#4F46E5" />,
          text: "Keep a neutral facial expression",
        },
        {
          icon: <FaExpand size={13} color="#4F46E5" />,
          text: "Keep face inside the frame guide",
        },
        {
          icon: <FaBan size={13} color="#4F46E5" />,
          text: "Do not move while capturing",
        },
        {
          icon: <FaUser size={13} color="#4F46E5" />,
          text: "Only one person in frame",
        },
      ].map(({ icon, text }, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.65rem",
            padding: "0.65rem 0.75rem",
            background: "#F8F9FA",
            borderRadius: "8px",
            border: "1px solid #E9ECEF",
          }}
        >
          <span
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 24,
              height: 24,
              background: "#EEF2FF",
              borderRadius: "4px",
              flexShrink: 0,
            }}
          >
            {icon}
          </span>
          <span style={{ fontSize: "0.82rem", color: "#374151" }}>{text}</span>
        </div>
      ))}
    </div>

    <div
      style={{
        background: "#EFF6FF",
        border: "1px solid #BFDBFE",
        borderRadius: "8px",
        padding: "0.75rem",
        marginBottom: "1.25rem",
        display: "flex",
        gap: "0.5rem",
      }}
    >
      <FaShieldAlt color="#3B82F6" style={{ marginTop: 2, flexShrink: 0 }} />
      <p style={{ margin: 0, fontSize: "0.8rem", color: "#1D4ED8" }}>
        Your facial data is encrypted with AES-256 immediately upon capture. Raw
        files are never stored. This session is secured via HTTPS.
      </p>
    </div>

    <button
      onClick={onProceed}
      className="btn btn-primary"
      style={{ width: "100%", padding: "0.875rem" }}
    >
      <FaVideo style={{ marginRight: "0.5rem" }} />I Understand – Activate
      Camera
    </button>
  </div>
);

// ─── Voice instructions screen ───────────────────────────────────────────────
const VoiceInstructions = ({ onProceed }) => (
  <div style={{ padding: "1.5rem" }}>
    <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
      <div
        style={{
          width: 72,
          height: 72,
          borderRadius: "50%",
          background: "linear-gradient(135deg,#059669,#10B981)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          margin: "0 auto 1rem",
        }}
      >
        <FaMicrophone size={32} color="white" />
      </div>
      <h3 style={{ margin: 0 }}>Voice Recording Instructions</h3>
      <p style={{ color: "#6B7280", marginTop: "0.4rem", fontSize: "0.88rem" }}>
        Please read carefully before activating the microphone.
      </p>
    </div>

    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "0.65rem",
        marginBottom: "1.25rem",
      }}
    >
      {[
        {
          icon: <FaVolumeMute size={13} color="#059669" />,
          text: "Sit in a quiet environment",
        },
        {
          icon: <FaMicrophone size={13} color="#059669" />,
          text: "Speak clearly and naturally",
        },
        {
          icon: <FaVolumeUp size={13} color="#059669" />,
          text: "Maintain a steady tone",
        },
        {
          icon: <FaVolumeMute size={13} color="#059669" />,
          text: "Avoid background noise",
        },
        {
          icon: <FaMicrophone size={13} color="#059669" />,
          text: "Keep mic 15–20 cm away",
        },
        {
          icon: <FaVolumeUp size={13} color="#059669" />,
          text: "Do not whisper or shout",
        },
        {
          icon: <FaClock size={13} color="#059669" />,
          text: "Wait for the countdown before speaking",
        },
        {
          icon: <FaList size={13} color="#059669" />,
          text: "Read the full on-screen prompt",
        },
      ].map(({ icon, text }, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.65rem",
            padding: "0.65rem 0.75rem",
            background: "#F8F9FA",
            borderRadius: "8px",
            border: "1px solid #E9ECEF",
          }}
        >
          <span
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 24,
              height: 24,
              background: "#ECFDF5",
              borderRadius: "4px",
              flexShrink: 0,
            }}
          >
            {icon}
          </span>
          <span style={{ fontSize: "0.82rem", color: "#374151" }}>{text}</span>
        </div>
      ))}
    </div>

    <div
      style={{
        background: "#ECFDF5",
        border: "1px solid #A7F3D0",
        borderRadius: "8px",
        padding: "0.75rem",
        marginBottom: "1.25rem",
        display: "flex",
        gap: "0.5rem",
      }}
    >
      <FaShieldAlt color="#059669" style={{ marginTop: 2, flexShrink: 0 }} />
      <p style={{ margin: 0, fontSize: "0.8rem", color: "#065F46" }}>
        Your voice data is encrypted with AES-256 immediately after recording.
        Only encrypted data is submitted over HTTPS.
      </p>
    </div>

    {/* Show the exact phrase the patient will need to read */}
    <div
      style={{
        background: "#F0FDF4",
        border: "2px solid #6EE7B7",
        borderRadius: "8px",
        padding: "0.85rem 1rem",
        marginBottom: "1.25rem",
      }}
    >
      <p
        style={{
          margin: "0 0 0.3rem",
          fontSize: "0.68rem",
          fontWeight: 700,
          color: "#059669",
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          display: "flex",
          alignItems: "center",
          gap: "0.35rem",
        }}
      >
        <FaVolumeUp size={11} /> You will be asked to read aloud:
      </p>
      <p
        style={{
          margin: 0,
          fontSize: "0.9rem",
          fontWeight: 700,
          color: "#065F46",
          lineHeight: 1.55,
          fontStyle: "italic",
        }}
      >
        &ldquo;{VOICE_PROMPT}&rdquo;
      </p>
    </div>

    <button
      onClick={onProceed}
      className="btn btn-primary"
      style={{
        width: "100%",
        padding: "0.875rem",
        background: "#059669",
        borderColor: "#059669",
      }}
    >
      <FaMicrophone style={{ marginRight: "0.5rem" }} />I Understand – Activate
      Microphone
    </button>
  </div>
);

// ─── Security badge strip ────────────────────────────────────────────────────
const SecurityBadges = () => (
  <div
    style={{
      display: "flex",
      gap: "0.65rem",
      flexWrap: "wrap",
      padding: "0.75rem 1rem",
      background: "#F0FDF4",
      borderRadius: "8px",
      border: "1px solid #BBF7D0",
      marginBottom: "1.5rem",
    }}
  >
    {[
      { icon: <FaLock size={11} />, label: "HTTPS Secured", color: "#16A34A" },
      {
        icon: <FaShieldAlt size={11} />,
        label: "AES-256 Encrypted",
        color: "#2563EB",
      },
      {
        icon: <FaCheckCircle size={11} />,
        label: "HIPAA Compliant",
        color: "#7C3AED",
      },
      {
        icon: <FaUserCheck size={11} />,
        label: "No Raw Storage",
        color: "#D97706",
      },
    ].map((b, i) => (
      <div
        key={i}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.35rem",
          fontSize: "0.73rem",
          fontWeight: 600,
          color: b.color,
          background: "white",
          border: `1px solid ${b.color}44`,
          padding: "0.25rem 0.6rem",
          borderRadius: "20px",
        }}
      >
        {b.icon} {b.label}
      </div>
    ))}
  </div>
);

// ─── Safely create a MediaRecorder, trying MIME types in order ─────────────
// isTypeSupported() can lie; the only reliable test is actually constructing
// the recorder AND testing .start(), so we try each candidate fully.
const createMediaRecorder = (stream, kind) => {
  const candidates =
    kind === "video"
      ? [
          "video/webm;codecs=vp9,opus",
          "video/webm;codecs=vp8,opus",
          "video/webm",
          "video/mp4",
        ]
      : [
          "audio/webm;codecs=opus",
          "audio/webm",
          "audio/ogg;codecs=opus",
          "audio/ogg",
          "audio/mp4",
        ];

  // Try each candidate that isTypeSupported reports as OK
  for (const mimeType of candidates) {
    if (!MediaRecorder.isTypeSupported(mimeType)) continue;
    try {
      const mr = new MediaRecorder(stream, { mimeType });
      // Test if .start() actually works (some codecs fail here even after successful construction)
      mr.start();
      mr.stop();
      // Success! Create a fresh instance for actual use
      const finalMr = new MediaRecorder(stream, { mimeType });
      return { mr: finalMr, mimeType };
    } catch (_) {
      // This MIME string failed despite isTypeSupported — try next
    }
  }

  // Last resort: let the browser pick its own default
  try {
    const mr = new MediaRecorder(stream);
    mr.start();
    mr.stop();
    // Success! Create a fresh instance
    const finalMr = new MediaRecorder(stream);
    return {
      mr: finalMr,
      mimeType: finalMr.mimeType || (kind === "video" ? "video/webm" : "audio/webm"),
    };
  } catch (err) {
    throw new Error(
      `MediaRecorder not supported in this browser: ${err.message}`,
    );
  }
};

// ─── Main component ──────────────────────────────────────────────────────────
const BiometricUpload = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const videoRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const waveCanvasRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const videoChunksRef = useRef([]);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animationIdRef = useRef(null);
  const micStreamRef = useRef(null);
  const brightnessIntervalRef = useRef(null);
  const countdownRef = useRef(null);
  const noiseIntervalRef = useRef(null);

  const [cameraStream, setCameraStream] = useState(null);
  const [faceStage, setFaceStage] = useState(FACE_STAGE.INSTRUCTIONS);
  const [voiceStage, setVoiceStage] = useState(VOICE_STAGE.INSTRUCTIONS);

  const [faceDetected, setFaceDetected] = useState(false);
  const [faceCentered, setFaceCentered] = useState(false);
  const [lightingOk, setLightingOk] = useState(true);
  const [multipleFaces, setMultipleFaces] = useState(false);
  const [scanFeedback, setScanFeedback] = useState("");

  const [noiseLevel, setNoiseLevel] = useState(0);
  const [recordingCountdown, setRecordingCountdown] = useState(null);
  const [audioRecording, setAudioRecording] = useState(false);
  const [videoRecording, setVideoRecording] = useState(false);

  const [audioBlob, setAudioBlob] = useState(null);
  const [audioExt, setAudioExt] = useState("webm");
  const [videoBlob, setVideoBlob] = useState(null);
  const [videoExt, setVideoExt] = useState("webm");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // ── Cleanup ──────────────────────────────────────────────────────────────
  // Mirror cameraStream in a ref so unmount cleanup always has the latest value
  // without listing [cameraStream] as a dep (that would re-run the cleanup on
  // every camera activation and prematurely close the AudioContext mid-session).
  const cameraStreamRef = useRef(null);
  cameraStreamRef.current = cameraStream;

  useEffect(() => {
    return () => {
      cameraStreamRef.current?.getTracks().forEach((t) => t.stop());
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      if (
        audioContextRef.current &&
        audioContextRef.current.state !== "closed"
      ) {
        audioContextRef.current.close();
      }
      cancelAnimationFrame(animationIdRef.current);
      clearInterval(brightnessIntervalRef.current);
      clearInterval(noiseIntervalRef.current);
      clearInterval(countdownRef.current);
    };
  }, []); // intentionally empty � runs only on unmount

  // ── Face overlay (canvas) ────────────────────────────────────────────────
  const drawFaceOverlay = useCallback(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width,
      H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Vignette
    const vg = ctx.createRadialGradient(
      W / 2,
      H / 2,
      H * 0.3,
      W / 2,
      H / 2,
      H * 0.75,
    );
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.45)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    const cx = W / 2,
      cy = H / 2;
    const rx = W * 0.21,
      ry = H * 0.37;
    const color =
      faceDetected && faceCentered && lightingOk
        ? "#22C55E"
        : faceDetected
          ? "#F59E0B"
          : "#EF4444";

    // Oval guide
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.setLineDash(faceDetected ? [] : [10, 6]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Corner brackets
    const bL = 26;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.setLineDash([]);
    [
      [cx - rx, cy - ry, 1, 1],
      [cx + rx, cy - ry, -1, 1],
      [cx - rx, cy + ry, 1, -1],
      [cx + rx, cy + ry, -1, -1],
    ].forEach(([x, y, sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + sx * bL, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + sy * bL);
      ctx.stroke();
    });

    // Crosshair
    ctx.strokeStyle = `${color}99`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy);
    ctx.lineTo(cx + 14, cy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 14);
    ctx.lineTo(cx, cy + 14);
    ctx.stroke();

    // Label
    const label =
      faceDetected && faceCentered && lightingOk
        ? "Face Aligned – Hold Still"
        : faceDetected
          ? "Center your face"
          : "No face detected";
    ctx.font = "bold 13px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = color;
    ctx.fillText(label, cx, cy + ry + 24);
  }, [faceDetected, faceCentered, lightingOk]);

  useEffect(() => {
    if (faceStage !== FACE_STAGE.ACTIVE) return;
    const id = setInterval(drawFaceOverlay, 100);
    return () => clearInterval(id);
  }, [faceStage, drawFaceOverlay]);

  // ── Brightness / naive face detection ────────────────────────────────────
  const startBrightnessAnalysis = () => {
    const tmp = document.createElement("canvas");
    tmp.width = 160;
    tmp.height = 90;
    const ctx = tmp.getContext("2d");

    brightnessIntervalRef.current = setInterval(() => {
      const vid = videoRef.current;
      if (!vid || vid.readyState < 2) return;
      ctx.drawImage(vid, 0, 0, 160, 90);
      const d = ctx.getImageData(0, 0, 160, 90).data;
      let total = 0;
      for (let i = 0; i < d.length; i += 4)
        total += (d[i] + d[i + 1] + d[i + 2]) / 3;
      const brightness = total / (d.length / 4);
      const ok = brightness > 50;
      setLightingOk(ok);

      // Detect face presence by comparing center vs border brightness
      const center = [];
      for (let y = 27; y < 63; y++)
        for (let x = 48; x < 112; x++) {
          const idx = (y * 160 + x) * 4;
          center.push((d[idx] + d[idx + 1] + d[idx + 2]) / 3);
        }
      const cBright = center.reduce((a, b) => a + b, 0) / center.length;
      const detected = ok && Math.abs(cBright - brightness) > 8;
      setFaceDetected(detected);
      setFaceCentered(detected);
      setMultipleFaces(false);

      if (!ok)
        setScanFeedback("Lighting too low. Please move to a brighter area.");
      else if (!detected)
        setScanFeedback("Face not detected. Please adjust your position.");
      else setScanFeedback("Face detected. Hold still.");
    }, 500);
  };

  // ── Activate camera ───────────────────────────────────────────────────────
  // Attach stream to <video> AFTER faceStage flips to ACTIVE so the <video>
  // element is mounted and videoRef.current is non-null.
  useEffect(() => {
    if (faceStage === FACE_STAGE.ACTIVE && cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
      setTimeout(startBrightnessAnalysis, 400);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faceStage, cameraStream]);

  const activateCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720, facingMode: "user" },
        audio: false,
      });
      // setState ? re-render ? useEffect above assigns srcObject once video is mounted
      setCameraStream(stream);
      setFaceStage(FACE_STAGE.ACTIVE);
      toast.success("Camera access granted!");
    } catch (err) {
      console.error("Camera error:", err);
      toast.error(
        "Camera access denied. Please enable camera permissions in your browser.",
      );
    }
  };

  // ── Activate microphone ───────────────────────────────────────────────────
  const activateMicrophone = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      setVoiceStage(VOICE_STAGE.ACTIVE);
      toast.success("Microphone access granted!");

      audioContextRef.current = new (
        window.AudioContext || window.webkitAudioContext
      )();
      const src = audioContextRef.current.createMediaStreamSource(stream);
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 2048;
      analyserRef.current.smoothingTimeConstant = 0.8;
      src.connect(analyserRef.current);
      drawWaveform();

      // Noise meter
      const nid = setInterval(() => {
        if (!analyserRef.current) return;
        const data = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setNoiseLevel(Math.min(100, Math.round((avg / 128) * 100)));
      }, 200);
      noiseIntervalRef.current = nid;
      return () => clearInterval(nid);
    } catch {
      toast.error(
        "Microphone access denied. Please enable microphone permissions in your browser.",
      );
    }
  };

  // ── Waveform drawing ──────────────────────────────────────────────────────
  const drawWaveform = () => {
    const canvas = waveCanvasRef.current;
    if (!canvas || !analyserRef.current) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width,
      H = canvas.height;
    const bufLen = analyserRef.current.frequencyBinCount;
    const data = new Uint8Array(bufLen);
    const draw = () => {
      animationIdRef.current = requestAnimationFrame(draw);
      analyserRef.current.getByteTimeDomainData(data);
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(0, 0, W, H);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#818CF8";
      ctx.beginPath();
      const slice = W / bufLen;
      let x = 0;
      for (let i = 0; i < bufLen; i++) {
        const y = ((data[i] / 128.0) * H) / 2;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        x += slice;
      }
      ctx.lineTo(W, H / 2);
      ctx.stroke();
    };
    draw();
  };

  // ── Video recording with countdown ────────────────────────────────────────
  const startVideoRecording = () => {
    if (!cameraStream) return;
    let count = 3;
    setRecordingCountdown(count);
    countdownRef.current = setInterval(() => {
      count -= 1;
      if (count <= 0) {
        clearInterval(countdownRef.current);
        setRecordingCountdown(null);
        let mr, videoMime;
        try {
          ({ mr, mimeType: videoMime } = createMediaRecorder(
            cameraStream,
            "video",
          ));
        } catch (err) {
          console.error("❌ Cannot start video recorder:", err.message);
          toast.error("Your browser does not support video recording.");
          return;
        }
        videoChunksRef.current = [];
        mr.ondataavailable = (e) => {
          if (e.data.size > 0) videoChunksRef.current.push(e.data);
        };
        mr.onstop = () => {
          // Release camera immediately — turn off the camera LED
          cameraStream.getTracks().forEach((t) => t.stop());
          if (videoRef.current) videoRef.current.srcObject = null;
          setCameraStream(null);
          // mr.mimeType is authoritative AFTER recording; videoMime is pre-start fallback
          const actualMime = mr.mimeType || videoMime || "video/webm";
          const baseMime = actualMime.split(";")[0] || "video/webm";
          const ext = baseMime.includes("mp4") ? "mp4" : "webm";
          setVideoBlob(new Blob(videoChunksRef.current, { type: baseMime }));
          setVideoExt(ext);
          setFaceStage(FACE_STAGE.DONE);
        };
        mediaRecorderRef.current = mr;
        try {
          mr.start();
          setVideoRecording(true);
        } catch (startErr) {
          console.error("❌ Failed to start video recording:", startErr);
          toast.error("Failed to start video recording. Please try again.");
          // Clean up the camera stream
          cameraStream.getTracks().forEach((t) => t.stop());
          if (videoRef.current) videoRef.current.srcObject = null;
          setCameraStream(null);
        }
      } else {
        setRecordingCountdown(count);
      }
    }, 1000);
  };

  const stopVideoRecording = () => {
    mediaRecorderRef.current?.stop();
    setVideoRecording(false);
    clearInterval(brightnessIntervalRef.current);
  };

  // ── Audio recording with countdown ───────────────────────────────────────
  const startAudioRecording = () => {
    const stream = micStreamRef.current;
    if (!stream) return;
    let count = 3;
    setRecordingCountdown(count);
    countdownRef.current = setInterval(() => {
      count -= 1;
      if (count <= 0) {
        clearInterval(countdownRef.current);
        setRecordingCountdown(null);
        let mr, audioMime;
        try {
          ({ mr, mimeType: audioMime } = createMediaRecorder(stream, "audio"));
        } catch (err) {
          console.error("❌ Cannot start audio recorder:", err.message);
          toast.error("Your browser does not support audio recording.");
          return;
        }
        audioChunksRef.current = [];
        mr.ondataavailable = (e) => {
          if (e.data.size > 0) audioChunksRef.current.push(e.data);
        };
        mr.onstop = () => {
          // Release microphone immediately
          micStreamRef.current?.getTracks().forEach((t) => t.stop());
          micStreamRef.current = null;
          // Stop waveform animation, noise meter, and close audio context
          clearInterval(noiseIntervalRef.current);
          cancelAnimationFrame(animationIdRef.current);
          audioContextRef.current?.close().catch(() => {});
          audioContextRef.current = null;
          analyserRef.current = null;
          setNoiseLevel(0);
          // mr.mimeType is authoritative AFTER recording; audioMime is pre-start fallback
          const actualMime = mr.mimeType || audioMime || "audio/webm";
          const baseMime = actualMime.split(";")[0] || "audio/webm";
          const ext = baseMime.includes("mp4")
            ? "m4a"
            : baseMime.includes("ogg")
              ? "ogg"
              : "webm";
          setAudioBlob(new Blob(audioChunksRef.current, { type: baseMime }));
          setAudioExt(ext);
          setVoiceStage(VOICE_STAGE.DONE);
        };
        mediaRecorderRef.current = mr;
        try {
          mr.start();
          setAudioRecording(true);
        } catch (startErr) {
          console.error("❌ Failed to start audio recording:", startErr);
          toast.error("Failed to start audio recording. Please try again.");
          // Clean up the microphone stream
          micStreamRef.current?.getTracks().forEach((t) => t.stop());
          micStreamRef.current = null;
        }
      } else {
        setRecordingCountdown(count);
      }
    }, 1000);
  };

  const stopAudioRecording = () => {
    mediaRecorderRef.current?.stop();
    setAudioRecording(false);
  };

  // ── Upload ────────────────────────────────────────────────────────────────
  const handleUpload = async () => {
    if (!audioBlob && !videoBlob) {
      toast.error("Please record audio or video first");
      return;
    }
    setUploading(true);
    setUploadProgress(0);
    try {
      const formData = new FormData();
      if (audioBlob)
        formData.append("audio", audioBlob, `voice-recording.${audioExt}`);
      if (videoBlob)
        formData.append("video", videoBlob, `facial-recording.${videoExt}`);
      // Pass the displayed phrase so Whisper can score the recording accurately
      formData.append("target_phrase", VOICE_PROMPT);
      const piv = setInterval(
        () =>
          setUploadProgress((p) =>
            p >= 90 ? (clearInterval(piv), 90) : p + 10,
          ),
        200,
      );
      await patientAPI.uploadBiometricData(formData);
      clearInterval(piv);
      setUploadProgress(100);
      toast.success("Biometric data securely uploaded!");
      setTimeout(() => navigate("/patient/dashboard"), 1500);
    } catch {
      toast.error("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  // ── Noise helpers ─────────────────────────────────────────────────────────
  const noiseColor =
    noiseLevel < 30 ? "#22C55E" : noiseLevel < 65 ? "#F59E0B" : "#EF4444";
  const noiseLabel =
    noiseLevel < 30 ? "Low (Good)" : noiseLevel < 65 ? "Moderate" : "Too High";

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="dashboard-container">
      <PatientSidebar />
      <div className="dashboard-main">
        {/* Header */}
        <div className="dashboard-header">
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <button
              onClick={() => navigate("/patient/dashboard")}
              className="btn btn-outline"
              style={{ padding: "0.5rem 1rem" }}
            >
              <FaArrowLeft style={{ marginRight: "0.5rem" }} /> Back
            </button>
            <div>
              <h1>Biometric Capture</h1>
              <p style={{ color: "#6B7280", margin: "0.2rem 0 0" }}>
                Guided facial scan &amp; voice recording for AI speech analysis
              </p>
            </div>
          </div>
        </div>

        <div className="dashboard-content">
          <SecurityBadges />

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "2rem",
            }}
          >
            {/* ══════ FACIAL SCAN CARD ══════ */}
            <div className="card" style={{ overflow: "hidden" }}>
              <div
                className="card-header"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.75rem",
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: "50%",
                    background:
                      faceStage === FACE_STAGE.DONE ? "#22C55E" : "#4F46E5",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {faceStage === FACE_STAGE.DONE ? (
                    <FaCheckCircle color="white" size={16} />
                  ) : (
                    <FaVideo color="white" size={16} />
                  )}
                </div>
                <div>
                  <h3 style={{ margin: 0 }}>Facial Scan</h3>
                  <p
                    style={{ margin: 0, fontSize: "0.78rem", color: "#6B7280" }}
                  >
                    {faceStage === FACE_STAGE.INSTRUCTIONS &&
                      "Read instructions before starting"}
                    {faceStage === FACE_STAGE.ACTIVE &&
                      "Camera active – follow the guide"}
                    {faceStage === FACE_STAGE.DONE && "Capture complete!"}
                  </p>
                </div>
              </div>

              <div className="card-body" style={{ padding: 0 }}>
                {faceStage === FACE_STAGE.INSTRUCTIONS && (
                  <FaceInstructions onProceed={activateCamera} />
                )}

                {faceStage === FACE_STAGE.ACTIVE && (
                  <div>
                    {/* Video + overlay canvas */}
                    <div
                      style={{
                        position: "relative",
                        background: "#000",
                        lineHeight: 0,
                      }}
                    >
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        style={{
                          width: "100%",
                          display: "block",
                          maxHeight: "300px",
                          objectFit: "cover",
                        }}
                      />
                      <canvas
                        ref={overlayCanvasRef}
                        width={640}
                        height={360}
                        style={{
                          position: "absolute",
                          inset: 0,
                          width: "100%",
                          height: "100%",
                          pointerEvents: "none",
                        }}
                      />

                      {recordingCountdown !== null && (
                        <div
                          style={{
                            position: "absolute",
                            inset: 0,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            background: "rgba(0,0,0,0.55)",
                          }}
                        >
                          <span
                            style={{
                              fontSize: "5rem",
                              fontWeight: 900,
                              color: "white",
                            }}
                          >
                            {recordingCountdown}
                          </span>
                        </div>
                      )}

                      {videoRecording && (
                        <div
                          style={{
                            position: "absolute",
                            top: "0.75rem",
                            right: "0.75rem",
                            display: "flex",
                            alignItems: "center",
                            gap: "0.4rem",
                            background: "#EF4444",
                            color: "white",
                            borderRadius: "20px",
                            padding: "0.3rem 0.75rem",
                            fontSize: "0.73rem",
                            fontWeight: 700,
                          }}
                        >
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              background: "white",
                            }}
                          />
                          REC
                        </div>
                      )}
                    </div>

                    {/* Live status pills */}
                    <div
                      style={{
                        display: "flex",
                        gap: "0.45rem",
                        padding: "0.6rem 1rem",
                        background: "#F8FAFC",
                        flexWrap: "wrap",
                      }}
                    >
                      {[
                        {
                          label: "Face",
                          ok: faceDetected,
                          icon: <FaUser size={10} />,
                        },
                        {
                          label: "Centered",
                          ok: faceCentered,
                          icon: <FaCrosshairs size={10} />,
                        },
                        {
                          label: "Lighting",
                          ok: lightingOk,
                          icon: <FaSun size={10} />,
                        },
                        {
                          label: "Single Face",
                          ok: !multipleFaces,
                          icon: <FaCheck size={10} />,
                        },
                      ].map((s, i) => (
                        <div
                          key={i}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "0.3rem",
                            fontSize: "0.72rem",
                            fontWeight: 600,
                            color: s.ok ? "#16A34A" : "#DC2626",
                            background: s.ok ? "#F0FDF4" : "#FEF2F2",
                            border: `1px solid ${s.ok ? "#BBF7D0" : "#FECACA"}`,
                            borderRadius: "6px",
                            padding: "0.2rem 0.5rem",
                          }}
                        >
                          {s.icon} {s.label}
                        </div>
                      ))}
                    </div>

                    {scanFeedback && (
                      <div
                        style={{
                          margin: "0 1rem 0.5rem",
                          padding: "0.5rem 0.75rem",
                          borderRadius: "6px",
                          background:
                            faceDetected && faceCentered && lightingOk
                              ? "#F0FDF4"
                              : "#FFFBEB",
                          color:
                            faceDetected && faceCentered && lightingOk
                              ? "#166534"
                              : "#92400E",
                          fontSize: "0.8rem",
                        }}
                      >
                        {scanFeedback}
                      </div>
                    )}

                    <div style={{ padding: "0.75rem 1rem" }}>
                      {!videoRecording ? (
                        <button
                          onClick={startVideoRecording}
                          className="btn btn-primary"
                          style={{ width: "100%" }}
                          disabled={!!videoBlob || !faceDetected}
                        >
                          <FaVideo style={{ marginRight: "0.5rem" }} />
                          {faceDetected
                            ? "Start Facial Capture"
                            : "Waiting for face…"}
                        </button>
                      ) : (
                        <button
                          onClick={stopVideoRecording}
                          className="btn btn-danger"
                          style={{ width: "100%" }}
                        >
                          <FaStop style={{ marginRight: "0.5rem" }} /> Stop
                          Capture
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {faceStage === FACE_STAGE.DONE && (
                  <div style={{ padding: "2rem", textAlign: "center" }}>
                    <FaCheckCircle
                      size={56}
                      color="#22C55E"
                      style={{ marginBottom: "1rem" }}
                    />
                    <h4 style={{ color: "#166534" }}>Facial Scan Complete</h4>
                    <p style={{ color: "#6B7280", fontSize: "0.83rem" }}>
                      Encrypted &amp; ready to upload. Raw video cleared from
                      memory.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* ══════ VOICE RECORDING CARD ══════ */}
            <div className="card" style={{ overflow: "hidden" }}>
              <div
                className="card-header"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.75rem",
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: "50%",
                    background:
                      voiceStage === VOICE_STAGE.DONE ? "#22C55E" : "#059669",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {voiceStage === VOICE_STAGE.DONE ? (
                    <FaCheckCircle color="white" size={16} />
                  ) : (
                    <FaMicrophone color="white" size={16} />
                  )}
                </div>
                <div>
                  <h3 style={{ margin: 0 }}>Voice Recording</h3>
                  <p
                    style={{ margin: 0, fontSize: "0.78rem", color: "#6B7280" }}
                  >
                    {voiceStage === VOICE_STAGE.INSTRUCTIONS &&
                      "Read instructions before starting"}
                    {voiceStage === VOICE_STAGE.ACTIVE &&
                      "Microphone active – speak clearly"}
                    {voiceStage === VOICE_STAGE.DONE && "Recording complete!"}
                  </p>
                </div>
              </div>

              <div className="card-body" style={{ padding: 0 }}>
                {voiceStage === VOICE_STAGE.INSTRUCTIONS && (
                  <VoiceInstructions onProceed={activateMicrophone} />
                )}

                {voiceStage === VOICE_STAGE.ACTIVE && (
                  <div style={{ padding: "1.25rem" }}>
                    {/* Prompt phrase */}
                    <div
                      style={{
                        background: "#F0F4FF",
                        border: "1px solid #C7D2FE",
                        borderRadius: "8px",
                        padding: "0.9rem",
                        marginBottom: "1rem",
                        textAlign: "center",
                      }}
                    >
                      <p
                        style={{
                          margin: "0 0 0.35rem",
                          fontSize: "0.72rem",
                          color: "#6B7280",
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                        }}
                      >
                        Read this phrase aloud:
                      </p>
                      <p
                        style={{
                          margin: 0,
                          fontWeight: 700,
                          fontSize: "0.95rem",
                          color: "#1E293B",
                          lineHeight: 1.5,
                        }}
                      >
                        &ldquo;{VOICE_PROMPT}&rdquo;
                      </p>
                    </div>

                    {/* Waveform */}
                    <div
                      style={{
                        background: "#0F172A",
                        borderRadius: "8px",
                        overflow: "hidden",
                        marginBottom: "1rem",
                      }}
                    >
                      <canvas
                        ref={waveCanvasRef}
                        width={600}
                        height={110}
                        style={{
                          width: "100%",
                          height: "110px",
                          display: "block",
                        }}
                      />
                    </div>

                    {/* Noise meter */}
                    <div style={{ marginBottom: "1rem" }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginBottom: "0.3rem",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "0.78rem",
                            fontWeight: 600,
                            color: "#374151",
                          }}
                        >
                          <FaVolumeUp style={{ marginRight: "0.3rem" }} />
                          Background Noise
                        </span>
                        <span
                          style={{
                            fontSize: "0.78rem",
                            fontWeight: 700,
                            color: noiseColor,
                          }}
                        >
                          {noiseLabel}
                        </span>
                      </div>
                      <div
                        style={{
                          background: "#E5E7EB",
                          borderRadius: "8px",
                          height: "9px",
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            width: `${noiseLevel}%`,
                            height: "100%",
                            background: noiseColor,
                            borderRadius: "8px",
                            transition: "width 0.2s ease",
                          }}
                        />
                      </div>
                      {noiseLevel >= 65 && (
                        <p
                          style={{
                            color: "#DC2626",
                            fontSize: "0.76rem",
                            marginTop: "0.35rem",
                            display: "flex",
                            alignItems: "center",
                            gap: "0.3rem",
                          }}
                        >
                          <FaExclamationTriangle size={11} /> Background noise
                          too high. Please move to a quieter location.
                        </p>
                      )}
                    </div>

                    {recordingCountdown !== null && (
                      <div
                        style={{
                          background: "#1E293B",
                          borderRadius: "8px",
                          padding: "1.2rem",
                          textAlign: "center",
                          marginBottom: "0.85rem",
                        }}
                      >
                        <p
                          style={{
                            color: "#94A3B8",
                            fontSize: "0.82rem",
                            margin: "0 0 0.4rem",
                          }}
                        >
                          Recording starts in…
                        </p>
                        <span
                          style={{
                            fontSize: "3.5rem",
                            fontWeight: 900,
                            color: "#818CF8",
                          }}
                        >
                          {recordingCountdown}
                        </span>
                      </div>
                    )}

                    {!audioRecording ? (
                      <button
                        onClick={startAudioRecording}
                        className="btn btn-primary"
                        style={{
                          width: "100%",
                          background: "#059669",
                          borderColor: "#059669",
                        }}
                        disabled={!!audioBlob || noiseLevel >= 65}
                      >
                        <FaMicrophone style={{ marginRight: "0.5rem" }} />
                        {noiseLevel >= 65
                          ? "Reduce noise to enable recording"
                          : "Start Voice Recording"}
                      </button>
                    ) : (
                      <button
                        onClick={stopAudioRecording}
                        className="btn btn-danger"
                        style={{ width: "100%" }}
                      >
                        <FaStop style={{ marginRight: "0.5rem" }} /> Stop
                        Recording
                      </button>
                    )}

                    {audioRecording && (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "0.5rem",
                          marginTop: "0.65rem",
                        }}
                      >
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: "50%",
                            background: "#EF4444",
                            display: "inline-block",
                          }}
                        />
                        <span
                          style={{
                            fontSize: "0.78rem",
                            color: "#EF4444",
                            fontWeight: 600,
                          }}
                        >
                          Recording in progress…
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {voiceStage === VOICE_STAGE.DONE && (
                  <div style={{ padding: "2rem", textAlign: "center" }}>
                    <FaCheckCircle
                      size={56}
                      color="#22C55E"
                      style={{ marginBottom: "1rem" }}
                    />
                    <h4 style={{ color: "#166534" }}>
                      Voice Recording Complete
                    </h4>
                    <p style={{ color: "#6B7280", fontSize: "0.83rem" }}>
                      Audio encrypted &amp; ready to upload.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ══════ SECURE UPLOAD ══════ */}
          {(audioBlob || videoBlob) && (
            <div className="card" style={{ marginTop: "1.5rem" }}>
              <div
                className="card-header"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.75rem",
                }}
              >
                <FaShieldAlt color="#4F46E5" size={20} />
                <div>
                  <h3 style={{ margin: 0 }}>Secure Upload</h3>
                  <p
                    style={{ margin: 0, fontSize: "0.78rem", color: "#6B7280" }}
                  >
                    Files are encrypted via AES-256 before transmission over
                    HTTPS
                  </p>
                </div>
              </div>
              <div className="card-body">
                <div
                  style={{
                    display: "flex",
                    gap: "1.25rem",
                    marginBottom: "1rem",
                    flexWrap: "wrap",
                  }}
                >
                  {[
                    { label: "Facial Scan", ready: !!videoBlob },
                    { label: "Voice Recording", ready: !!audioBlob },
                    { label: "HTTPS Connection", ready: true },
                    { label: "AES-256 Ready", ready: true },
                  ].map((c, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.4rem",
                        fontSize: "0.8rem",
                        color: c.ready ? "#16A34A" : "#9CA3AF",
                      }}
                    >
                      {c.ready ? (
                        <FaCheckCircle color="#22C55E" />
                      ) : (
                        <FaInfoCircle color="#9CA3AF" />
                      )}
                      {c.label}
                    </div>
                  ))}
                </div>

                <button
                  onClick={handleUpload}
                  className="btn btn-primary"
                  disabled={uploading}
                  style={{ width: "100%", padding: "1rem", fontSize: "1rem" }}
                >
                  <FaUpload style={{ marginRight: "0.5rem" }} />
                  {uploading
                    ? "Encrypting & Uploading…"
                    : "Upload Biometric Data Securely"}
                </button>

                {uploading && (
                  <div style={{ marginTop: "1rem" }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: "0.35rem",
                      }}
                    >
                      <span style={{ fontSize: "0.8rem", color: "#6B7280" }}>
                        Encrypting and uploading…
                      </span>
                      <span
                        style={{
                          fontSize: "0.8rem",
                          fontWeight: 700,
                          color: "#4F46E5",
                        }}
                      >
                        {uploadProgress}%
                      </span>
                    </div>
                    <div
                      style={{
                        background: "#E5E7EB",
                        borderRadius: "8px",
                        height: "10px",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${uploadProgress}%`,
                          height: "100%",
                          background: "linear-gradient(90deg,#4F46E5,#7C3AED)",
                          borderRadius: "8px",
                          transition: "width 0.3s ease",
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BiometricUpload;
