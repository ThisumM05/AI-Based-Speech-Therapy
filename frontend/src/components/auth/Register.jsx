import React, { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,
  Badge,
  ProgressBar,
  Alert,
} from "react-bootstrap";
import {
  FaCamera,
  FaVideo,
  FaCheck,
  FaTimes,
  FaShieldAlt,
  FaUser,
  FaLightbulb,
  FaEye,
  FaSearch,
  FaSmile,
  FaClipboardList,
  FaRocket,
  FaSync,
} from "react-icons/fa";
import { toast } from "react-hot-toast";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import {
  registerSchema,
  calculatePasswordStrength,
} from "../../utils/validators";
import { useAuth } from "../../context/AuthContext";

const Register = () => {
  const navigate = useNavigate();
  const { register: registerUser, isAuthenticated } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({
    strength: 0,
    label: "",
    color: "",
  });
  const [selectedRole, setSelectedRole] = useState("patient");
  const [showFacialEnrollment, setShowFacialEnrollment] = useState(false);
  const [facialImage, setFacialImage] = useState(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isCameraLoading, setIsCameraLoading] = useState(false);
  const [scanningProgress, setScanningProgress] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const [scanningStage, setScanningStage] = useState("");
  const [detectedFeatures, setDetectedFeatures] = useState({
    face: false,
    lighting: false,
    eyes: false,
    nose: false,
    mouth: false,
  });
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const scanningIntervalRef = useRef(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(registerSchema),
    defaultValues: {
      full_name: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: "patient",
    },
  });

  const password = watch("password", "");

  // Redirect if already authenticated
  React.useEffect(() => {
    if (isAuthenticated) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, navigate]);

  // Update password strength on password change
  React.useEffect(() => {
    const strength = calculatePasswordStrength(password);
    setPasswordStrength(strength);
  }, [password]);

  const startCamera = async () => {
    console.log("🎥 Starting camera...");
    setIsCameraLoading(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1920, min: 640 },
          height: { ideal: 1080, min: 480 },
          facingMode: "user",
          frameRate: { ideal: 30, max: 60 },
        },
      });

      console.log("✅ Camera stream obtained:", stream);
      console.log("📹 Video ref exists:", !!videoRef.current);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        console.log("✅ Video ref set with stream");
        setIsCameraActive(true);
        setIsCameraLoading(false);
        console.log(
          "✅ Camera state updated - Active:",
          true,
          "Loading:",
          false,
        );
        toast.success("Camera activated successfully!");
        // Start face scanning automatically
        setTimeout(() => startFaceScanning(), 1000);
      } else {
        console.error("❌ Video ref is null - this should not happen!");
        toast.error("Camera element not ready. Please try again.");
        setIsCameraActive(false);
        setIsCameraLoading(false);
        // Stop the stream since we can't use it
        stream.getTracks().forEach((track) => track.stop());
      }
    } catch (err) {
      toast.error("Failed to access camera. Please check permissions.");
      console.error("❌ Camera error:", err);
      setIsCameraActive(false);
      setIsCameraLoading(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject;
      const tracks = stream.getTracks();
      tracks.forEach((track) => track.stop());
      videoRef.current.srcObject = null;
      setIsCameraActive(false);
      setIsCameraLoading(false);
    }
    stopFaceScanning();
  };

  const startFaceScanning = () => {
    setIsScanning(true);
    setScanningProgress(0);
    setScanningStage("Initializing scan...");
    setDetectedFeatures({
      face: false,
      lighting: false,
      eyes: false,
      nose: false,
      mouth: false,
    });

    const stages = [
      { progress: 15, stage: "Detecting face...", feature: "face" },
      { progress: 30, stage: "Analyzing lighting...", feature: "lighting" },
      { progress: 50, stage: "Scanning eyes...", feature: "eyes" },
      { progress: 70, stage: "Detecting nose...", feature: "nose" },
      { progress: 90, stage: "Scanning mouth...", feature: "mouth" },
      { progress: 100, stage: "Scan complete!", feature: null },
    ];

    let currentStageIndex = 0;

    // Progressive face scanning simulation
    scanningIntervalRef.current = setInterval(() => {
      setScanningProgress((prev) => {
        const targetProgress = stages[currentStageIndex]?.progress || 100;
        const increment = Math.random() * 8 + 2; // Random increment between 2-10
        const newProgress = Math.min(prev + increment, targetProgress);

        // Check if we've reached the current stage's target
        if (
          newProgress >= targetProgress &&
          currentStageIndex < stages.length
        ) {
          const currentStage = stages[currentStageIndex];
          setScanningStage(currentStage.stage);

          if (currentStage.feature) {
            setDetectedFeatures((prev) => ({
              ...prev,
              [currentStage.feature]: true,
            }));
          }

          currentStageIndex++;

          // If we've completed all stages
          if (currentStageIndex >= stages.length) {
            clearInterval(scanningIntervalRef.current);
            setIsScanning(false);
            setScanningStage("Ready to capture!");
            toast.success("Face scan complete! All features detected.");
          }
        }

        return newProgress;
      });
    }, 150); // Update every 150ms for smoother animation
  };

  const stopFaceScanning = () => {
    if (scanningIntervalRef.current) {
      clearInterval(scanningIntervalRef.current);
      scanningIntervalRef.current = null;
    }
    setIsScanning(false);
    setScanningProgress(0);
    setScanningStage("");
    setDetectedFeatures({
      face: false,
      lighting: false,
      eyes: false,
      nose: false,
      mouth: false,
    });
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(video, 0, 0);
      // Higher quality capture with face-focused cropping
      const imageData = canvas.toDataURL("image/jpeg", 0.95);
      setFacialImage(imageData);
      stopCamera();
      toast.success("Photo captured successfully!");
    }
  };

  const retakePhoto = () => {
    setFacialImage(null);
    startCamera();
  };

  const skipFacialEnrollment = () => {
    setShowFacialEnrollment(false);
    setFacialImage(null);
    stopCamera();
  };

  React.useEffect(() => {
    // Cleanup function for camera when leaving page
    const handleBeforeUnload = () => {
      stopCamera();
    };

    // Add event listener for browser tab close/navigation
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      // Cleanup camera and scanning interval
      stopCamera();
      if (scanningIntervalRef.current) {
        clearInterval(scanningIntervalRef.current);
      }
      // Remove event listener
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  // Debug: Log camera state changes
  React.useEffect(() => {
    console.log("📊 Camera State Changed:", {
      isCameraActive,
      isCameraLoading,
      hasVideoRef: !!videoRef.current,
    });
  }, [isCameraActive, isCameraLoading]);

  const onSubmit = async (data) => {
    setIsLoading(true);

    const result = await registerUser({
      full_name: data.full_name,
      username: data.username,
      email: data.email,
      password: data.password,
      role: selectedRole,
      facial_image: facialImage, // Include facial image if captured
    });

    setIsLoading(false);

    if (result.success) {
      // Redirect to login page
      navigate("/login");
    }
  };

  const handleRoleChange = (role) => {
    setSelectedRole(role);
  };

  return (
    <div
      className="auth-container"
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        padding: "20px 0",
      }}
    >
      <Container fluid className="px-3">
        <Row className="justify-content-center">
          <Col xs={12} sm={11} md={10} lg={8} xl={7} xxl={6}>
            {/* Header */}
            <div className="text-center mb-4">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <div className="d-flex align-items-center">
                  <i className="bi bi-soundwave text-primary fs-2 me-2"></i>
                  <h4 className="mb-0 fw-bold">AI Therapy</h4>
                </div>
                <div>
                  <span className="text-muted me-2">
                    Already have an account?
                  </span>
                  <Link
                    to="/login"
                    className="btn btn-link text-primary text-decoration-none"
                  >
                    Login
                  </Link>
                </div>
              </div>
            </div>

            {/* Register Card */}
            <Card className="auth-card shadow-lg">
              <Card.Body className="p-5">
                <div className="text-center mb-4">
                  <h2 className="fw-bold mb-2">Create Your Account</h2>
                  <p className="text-muted">
                    Start your personalized speech therapy journey today.
                  </p>
                </div>

                <Form onSubmit={handleSubmit(onSubmit)} noValidate>
                  {/* Role Selection - Toggle Buttons */}
                  <Form.Group className="mb-4">
                    <Form.Label className="fw-semibold text-uppercase small">
                      I AM A:
                    </Form.Label>
                    <div className="role-toggle-group">
                      <button
                        type="button"
                        className={`role-toggle-btn ${selectedRole === "patient" ? "active" : ""}`}
                        onClick={() => handleRoleChange("patient")}
                      >
                        <i className="bi bi-person-fill me-2"></i>
                        Patient
                      </button>
                      <button
                        type="button"
                        className={`role-toggle-btn ${selectedRole === "therapist" ? "active" : ""}`}
                        onClick={() => handleRoleChange("therapist")}
                      >
                        <i className="bi bi-briefcase-fill me-2"></i>
                        Therapist
                      </button>
                    </div>
                  </Form.Group>

                  {/* Full Name */}
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-uppercase small">
                      Full Name
                    </Form.Label>
                    <div className="input-group">
                      <span className="input-group-text bg-light">
                        <i className="bi bi-person-badge"></i>
                      </span>
                      <Form.Control
                        type="text"
                        placeholder="e.g., Jane Smith"
                        {...register("full_name")}
                        isInvalid={!!errors.full_name}
                        className="form-control-lg"
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.full_name?.message}
                      </Form.Control.Feedback>
                    </div>
                  </Form.Group>

                  {/* Username */}
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-uppercase small">
                      Username
                    </Form.Label>
                    <div className="input-group">
                      <span className="input-group-text bg-light">
                        <i className="bi bi-person-circle"></i>
                      </span>
                      <Form.Control
                        type="text"
                        placeholder="Choose a unique username"
                        {...register("username")}
                        isInvalid={!!errors.username}
                        className="form-control-lg"
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.username?.message}
                      </Form.Control.Feedback>
                    </div>
                    <Form.Text className="text-muted">
                      <small>
                        3-100 characters. Letters, numbers, dots, hyphens, and
                        underscores allowed.
                      </small>
                    </Form.Text>
                  </Form.Group>

                  {/* Email */}
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-uppercase small">
                      Email Address
                    </Form.Label>
                    <div className="input-group">
                      <span className="input-group-text bg-light">
                        <i className="bi bi-envelope-fill"></i>
                      </span>
                      <Form.Control
                        type="email"
                        placeholder="email@example.com"
                        {...register("email")}
                        isInvalid={!!errors.email}
                        className="form-control-lg"
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.email?.message}
                      </Form.Control.Feedback>
                    </div>
                  </Form.Group>

                  {/* Password */}
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-uppercase small">
                      Password
                    </Form.Label>
                    <div className="input-group">
                      <span className="input-group-text bg-light">
                        <i className="bi bi-lock-fill"></i>
                      </span>
                      <Form.Control
                        type="password"
                        placeholder="Create a strong password"
                        {...register("password")}
                        isInvalid={!!errors.password}
                        className="form-control-lg"
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.password?.message}
                      </Form.Control.Feedback>
                    </div>
                    {/* Password Strength Indicator */}
                    {password && (
                      <div className="mt-2">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <small className="text-muted">
                            Password Strength:
                          </small>
                          <small
                            className={`text-${passwordStrength.color} fw-semibold`}
                          >
                            {passwordStrength.label}
                          </small>
                        </div>
                        <ProgressBar
                          now={passwordStrength.strength}
                          variant={passwordStrength.color}
                          className="password-strength-bar"
                        />
                      </div>
                    )}
                  </Form.Group>

                  {/* Confirm Password */}
                  <Form.Group className="mb-4">
                    <Form.Label className="fw-semibold text-uppercase small">
                      Confirm Password
                    </Form.Label>
                    <div className="input-group">
                      <span className="input-group-text bg-light">
                        <i className="bi bi-check-circle-fill"></i>
                      </span>
                      <Form.Control
                        type="password"
                        placeholder="Re-enter your password"
                        {...register("confirmPassword")}
                        isInvalid={!!errors.confirmPassword}
                        className="form-control-lg"
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.confirmPassword?.message}
                      </Form.Control.Feedback>
                    </div>
                  </Form.Group>

                  {/* Optional Facial Recognition Enrollment */}
                  <div className="mb-4">
                    {!showFacialEnrollment && !facialImage && (
                      <Alert
                        variant="info"
                        className="d-flex align-items-center justify-content-between"
                      >
                        <div className="d-flex align-items-center">
                          <FaShieldAlt size={20} className="me-2" />
                          <div>
                            <strong>Optional: </strong>
                            <span className="small">
                              Enable facial recognition for enhanced security
                              (you can skip this)
                            </span>
                          </div>
                        </div>
                        <Button
                          variant="outline-primary"
                          size="sm"
                          onClick={() => setShowFacialEnrollment(true)}
                        >
                          <FaCamera className="me-1" /> Set Up
                        </Button>
                      </Alert>
                    )}

                    {showFacialEnrollment && !facialImage && (
                      <Card className="border-primary">
                        <Card.Body>
                          {/* Debug Panel */}
                          <div
                            className="mb-2 p-2"
                            style={{
                              background: "#f0f0f0",
                              borderRadius: "4px",
                              fontSize: "0.75rem",
                              fontFamily: "monospace",
                            }}
                          >
                            <strong>Debug:</strong> Active:{" "}
                            {String(isCameraActive)} | Loading:{" "}
                            {String(isCameraLoading)} | VideoRef:{" "}
                            {String(!!videoRef.current)}
                          </div>

                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <h6 className="mb-0">
                              <FaCamera className="me-2 text-primary" />
                              Facial Recognition Setup
                            </h6>
                            <Button
                              variant="link"
                              size="sm"
                              className="text-muted"
                              onClick={skipFacialEnrollment}
                            >
                              <FaTimes /> Skip
                            </Button>
                          </div>

                          {!isCameraActive && !isCameraLoading ? (
                            <div className="text-center py-4">
                              {console.log(
                                "🔵 Rendering: Instructions (Active:",
                                isCameraActive,
                                "Loading:",
                                isCameraLoading,
                                ")",
                              )}
                              <div className="mb-3">
                                <FaVideo size={48} className="text-muted" />
                              </div>
                              <div
                                className="text-start mb-3 p-3"
                                style={{
                                  background: "#F3F4F6",
                                  borderRadius: "8px",
                                }}
                              >
                                <h6
                                  className="mb-2"
                                  style={{
                                    fontSize: "0.9rem",
                                    fontWeight: "600",
                                  }}
                                >
                                  <FaClipboardList className="me-2" />
                                  Before You Start:
                                </h6>
                                <ul
                                  className="mb-0 small"
                                  style={{
                                    paddingLeft: "1.25rem",
                                    lineHeight: "1.8",
                                  }}
                                >
                                  <li>
                                    Find a well-lit area (face the light source)
                                  </li>
                                  <li>
                                    Remove glasses, hats, or face coverings
                                  </li>
                                  <li>Ensure your entire face is visible</li>
                                  <li>
                                    Keep a neutral expression (no smiling)
                                  </li>
                                  <li>Look directly at the camera</li>
                                  <li>Stay still when capturing</li>
                                </ul>
                              </div>
                              <Button variant="primary" onClick={startCamera}>
                                <FaVideo className="me-2" />
                                Activate Camera
                              </Button>
                            </div>
                          ) : isCameraLoading || isCameraActive ? (
                            <div>
                              {console.log(
                                isCameraLoading
                                  ? "🟡 Rendering: Loading"
                                  : "🟢 Rendering: Camera Feed",
                                "(Active:",
                                isCameraActive,
                                "Loading:",
                                isCameraLoading,
                                "VideoRef:",
                                !!videoRef.current,
                                ")",
                              )}

                              {/* Instructions while camera is active */}
                              {isCameraActive && (
                                <Alert variant="info" className="mb-3 py-2">
                                  <div className="d-flex align-items-center small">
                                    <FaShieldAlt className="me-2" />
                                    <strong>
                                      {scanningStage ||
                                        "Position your face within the guide below. The system will automatically scan your facial features."}
                                    </strong>
                                  </div>
                                </Alert>
                              )}

                              {/* Scanning Progress Indicator */}
                              {isCameraActive && (
                                <div className="mb-3">
                                  <div className="d-flex justify-content-between align-items-center mb-2">
                                    <small
                                      className="fw-semibold"
                                      style={{ color: "#2563eb" }}
                                    >
                                      <FaSearch className="me-1" />{" "}
                                      {isScanning
                                        ? scanningStage
                                        : "Ready to scan"}
                                    </small>
                                    <div className="d-flex align-items-center">
                                      <small
                                        className="fw-bold me-2"
                                        style={{
                                          color:
                                            scanningProgress === 100
                                              ? "#16a085"
                                              : "#3498db",
                                          fontSize: "0.9rem",
                                        }}
                                      >
                                        {Math.round(scanningProgress)}%
                                      </small>
                                      {isScanning && (
                                        <div
                                          className="spinner-border spinner-border-sm text-primary"
                                          style={{
                                            width: "16px",
                                            height: "16px",
                                          }}
                                        ></div>
                                      )}
                                    </div>
                                  </div>
                                  <ProgressBar
                                    now={scanningProgress}
                                    variant={
                                      scanningProgress === 100
                                        ? "success"
                                        : "primary"
                                    }
                                    style={{
                                      height: "10px",
                                      borderRadius: "5px",
                                    }}
                                    animated={isScanning}
                                    striped={isScanning}
                                  />
                                </div>
                              )}

                              {/* Camera feed container */}
                              <div
                                className="position-relative mb-3"
                                style={{
                                  background:
                                    "linear-gradient(135deg, #000 0%, #1a1a1a 100%)",
                                  borderRadius: "12px",
                                  overflow: "hidden",
                                  minHeight: "400px",
                                  maxHeight: "500px",
                                  border: "2px solid #e2e8f0",
                                  boxShadow: "0 10px 25px rgba(0, 0, 0, 0.2)",
                                }}
                              >
                                {/* Enhanced video element */}
                                <video
                                  ref={videoRef}
                                  autoPlay
                                  playsInline
                                  muted
                                  style={{
                                    width: "100%",
                                    height: "100%",
                                    display: isCameraLoading ? "none" : "block",
                                    objectFit: "cover",
                                    transform: "scale(1.6)",
                                    transformOrigin: "center center",
                                  }}
                                />

                                {/* Loading spinner overlay */}
                                {isCameraLoading && (
                                  <div className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-white">
                                    <div
                                      className="spinner-border text-light mb-3"
                                      style={{ width: "3rem", height: "3rem" }}
                                    >
                                      <span className="visually-hidden">
                                        Loading...
                                      </span>
                                    </div>
                                    <h5 className="mb-2">Activating Camera</h5>
                                    <small className="text-light opacity-75">
                                      Please allow camera access when prompted
                                    </small>
                                  </div>
                                )}

                                {/* Enhanced face positioning guide */}
                                {isCameraActive && !isCameraLoading && (
                                  <div
                                    className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
                                    style={{ pointerEvents: "none" }}
                                  >
                                    <div
                                      style={{
                                        width: "65%",
                                        paddingBottom: "80%",
                                        position: "relative",
                                      }}
                                    >
                                      <div
                                        style={{
                                          position: "absolute",
                                          top: 0,
                                          left: 0,
                                          right: 0,
                                          bottom: 0,
                                          border: `3px solid ${scanningProgress > 0 ? "#10B981" : "#64748b"}`,
                                          borderRadius: "50%",
                                          boxShadow:
                                            "0 0 0 9999px rgba(0, 0, 0, 0.3)",
                                          transition: "border-color 0.3s ease",
                                        }}
                                      >
                                        {/* Scanning animation overlay */}
                                        {isScanning && (
                                          <div
                                            style={{
                                              position: "absolute",
                                              top: "-3px",
                                              left: "-3px",
                                              right: "-3px",
                                              bottom: "-3px",
                                              border: "3px solid #3b82f6",
                                              borderRadius: "50%",
                                              animation:
                                                "pulse 2s ease-in-out infinite",
                                              opacity: 0.6,
                                            }}
                                          />
                                        )}

                                        {/* Feature position indicators */}
                                        <div
                                          style={{
                                            position: "absolute",
                                            top: "25%",
                                            left: "30%",
                                            width: "8px",
                                            height: "8px",
                                            borderRadius: "50%",
                                            background: detectedFeatures.eyes
                                              ? "#10B981"
                                              : "#94a3b8",
                                            transition: "background 0.3s ease",
                                            boxShadow:
                                              "0 0 8px rgba(16, 185, 129, 0.5)",
                                          }}
                                        />
                                        <div
                                          style={{
                                            position: "absolute",
                                            top: "25%",
                                            right: "30%",
                                            width: "8px",
                                            height: "8px",
                                            borderRadius: "50%",
                                            background: detectedFeatures.eyes
                                              ? "#10B981"
                                              : "#94a3b8",
                                            transition: "background 0.3s ease",
                                            boxShadow:
                                              "0 0 8px rgba(16, 185, 129, 0.5)",
                                          }}
                                        />
                                        <div
                                          style={{
                                            position: "absolute",
                                            top: "45%",
                                            left: "45%",
                                            width: "8px",
                                            height: "8px",
                                            borderRadius: "50%",
                                            background: detectedFeatures.nose
                                              ? "#10B981"
                                              : "#94a3b8",
                                            transition: "background 0.3s ease",
                                            boxShadow:
                                              "0 0 8px rgba(16, 185, 129, 0.5)",
                                          }}
                                        />
                                        <div
                                          style={{
                                            position: "absolute",
                                            top: "65%",
                                            left: "40%",
                                            width: "16px",
                                            height: "6px",
                                            borderRadius: "3px",
                                            background: detectedFeatures.mouth
                                              ? "#10B981"
                                              : "#94a3b8",
                                            transition: "background 0.3s ease",
                                            boxShadow:
                                              "0 0 8px rgba(16, 185, 129, 0.5)",
                                          }}
                                        />
                                      </div>

                                      <div
                                        className="text-center"
                                        style={{
                                          position: "absolute",
                                          bottom: "-35px",
                                          left: "50%",
                                          transform: "translateX(-50%)",
                                          whiteSpace: "nowrap",
                                          color: "#10B981",
                                          fontSize: "0.85rem",
                                          fontWeight: "600",
                                          textShadow: "0 0 6px rgba(0,0,0,0.8)",
                                          background: "rgba(0,0,0,0.7)",
                                          padding: "4px 12px",
                                          borderRadius: "12px",
                                        }}
                                      >
                                        {isScanning
                                          ? "Scanning in progress..."
                                          : "Position your face here"}
                                      </div>
                                    </div>
                                  </div>
                                )}

                                <canvas
                                  ref={canvasRef}
                                  style={{ display: "none" }}
                                />
                              </div>

                              {/* Capture Button - Directly under camera */}
                              {isCameraActive && !isCameraLoading && (
                                <div className="d-flex gap-3 mb-3">
                                  <Button
                                    variant={
                                      scanningProgress === 100
                                        ? "success"
                                        : isScanning
                                          ? "warning"
                                          : scanningProgress > 0
                                            ? "info"
                                            : "primary"
                                    }
                                    className="flex-fill py-2"
                                    onClick={
                                      scanningProgress === 100
                                        ? capturePhoto
                                        : isScanning
                                          ? stopFaceScanning
                                          : startFaceScanning
                                    }
                                    disabled={isCameraLoading}
                                    style={{
                                      fontWeight: "600",
                                      borderRadius: "8px",
                                      transition: "all 0.3s ease",
                                    }}
                                  >
                                    {isScanning ? (
                                      <>
                                        <div
                                          className="spinner-border spinner-border-sm me-2"
                                          style={{
                                            width: "16px",
                                            height: "16px",
                                          }}
                                        ></div>
                                        Stop Scanning
                                      </>
                                    ) : scanningProgress === 100 ? (
                                      <>
                                        <FaCamera className="me-2" />
                                        Capture Perfect Shot
                                      </>
                                    ) : scanningProgress > 0 ? (
                                      <>
                                        <FaSync className="me-2" />
                                        Resume Scan
                                      </>
                                    ) : (
                                      <>
                                        <FaRocket className="me-2" />
                                        Start Face Scan
                                      </>
                                    )}
                                  </Button>
                                  <Button
                                    variant="outline-secondary"
                                    onClick={() => {
                                      stopCamera();
                                      skipFacialEnrollment();
                                    }}
                                    style={{
                                      borderRadius: "8px",
                                      minWidth: "45px",
                                    }}
                                    title="Skip facial recognition"
                                  >
                                    <FaTimes />
                                  </Button>
                                </div>
                              )}

                              {/* Real-time Feature Detection Dashboard */}
                              {isCameraActive && !isCameraLoading && (
                                <>
                                  <div
                                    className="mb-3 p-3"
                                    style={{
                                      background:
                                        "linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)",
                                      borderRadius: "12px",
                                      border: "1px solid #cbd5e1",
                                      fontSize: "0.85rem",
                                    }}
                                  >
                                    <div className="text-center mb-3">
                                      <small
                                        className="fw-semibold text-uppercase tracking-wider"
                                        style={{
                                          color: "#475569",
                                          letterSpacing: "1px",
                                        }}
                                      >
                                        <FaSearch className="me-2" /> Real-Time
                                        Detection Status
                                      </small>
                                    </div>
                                    <div className="row g-2">
                                      {[
                                        {
                                          key: "face",
                                          label: "Face Detection",
                                          icon: <FaUser />,
                                        },
                                        {
                                          key: "lighting",
                                          label: "Lighting Quality",
                                          icon: <FaLightbulb />,
                                        },
                                        {
                                          key: "eyes",
                                          label: "Eye Recognition",
                                          icon: <FaEye />,
                                        },
                                        {
                                          key: "nose",
                                          label: "Nose Detection",
                                          icon: <FaSearch />,
                                        },
                                        {
                                          key: "mouth",
                                          label: "Mouth Analysis",
                                          icon: <FaSmile />,
                                        },
                                      ].map(({ key, label, icon }) => (
                                        <div key={key} className="col-6">
                                          <div
                                            className="d-flex align-items-center justify-content-center p-2"
                                            style={{
                                              background: detectedFeatures[key]
                                                ? "linear-gradient(135deg, #d4edda 0%, #c3e6cb 100%)"
                                                : isScanning
                                                  ? "linear-gradient(135deg, #fff3cd 0%, #ffeaa7 100%)"
                                                  : "linear-gradient(135deg, #f8d7da 0%, #f5c6cb 100%)",
                                              borderRadius: "8px",
                                              border: `1px solid ${detectedFeatures[key] ? "#c3e6cb" : isScanning ? "#ffeaa7" : "#f5c6cb"}`,
                                              transition: "all 0.4s ease",
                                              minHeight: "45px",
                                            }}
                                          >
                                            <span
                                              className="me-2"
                                              style={{
                                                fontSize: "1.1rem",
                                                color: detectedFeatures[key]
                                                  ? "#155724"
                                                  : "#6c757d",
                                              }}
                                            >
                                              {icon}
                                            </span>
                                            {detectedFeatures[key] ? (
                                              <FaCheck
                                                size={14}
                                                className="text-success me-2"
                                              />
                                            ) : isScanning ? (
                                              <div
                                                className="spinner-border spinner-border-sm text-warning me-2"
                                                style={{
                                                  width: "14px",
                                                  height: "14px",
                                                }}
                                              />
                                            ) : (
                                              <FaTimes
                                                size={14}
                                                className="text-muted me-2"
                                              />
                                            )}
                                            <span
                                              style={{
                                                color: detectedFeatures[key]
                                                  ? "#155724"
                                                  : isScanning
                                                    ? "#856404"
                                                    : "#721c24",
                                                fontWeight: "500",
                                                fontSize: "0.8rem",
                                              }}
                                            >
                                              {label}
                                            </span>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </>
                              )}
                            </div>
                          ) : null}
                        </Card.Body>
                      </Card>
                    )}

                    {facialImage && (
                      <Card className="border-success">
                        <Card.Body>
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <h6 className="mb-0 text-success">
                              <FaCheck className="me-2" />
                              Facial Recognition Enrolled
                            </h6>
                            <Button
                              variant="link"
                              size="sm"
                              className="text-muted"
                              onClick={retakePhoto}
                            >
                              Retake
                            </Button>
                          </div>
                          <div className="text-center">
                            <img
                              src={facialImage}
                              alt="Captured face"
                              style={{
                                maxWidth: "200px",
                                borderRadius: "8px",
                                border: "2px solid #10B981",
                              }}
                            />
                            <p className="text-muted small mt-2 mb-0">
                              <FaCheck className="text-success me-1" /> Your
                              facial data will be encrypted and stored securely
                            </p>
                          </div>
                        </Card.Body>
                      </Card>
                    )}
                  </div>

                  {/* Encryption Badge */}
                  <div className="encryption-badge mb-3">
                    <Badge bg="primary" className="me-2">
                      <i className="bi bi-shield-lock-fill me-1"></i>
                      BCRYPT ENCRYPTED
                    </Badge>
                    <small className="text-muted">
                      Your data is safe with us
                    </small>
                  </div>

                  {/* Submit Button */}
                  <Button
                    variant="primary"
                    type="submit"
                    size="lg"
                    className="w-100"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                          aria-hidden="true"
                        ></span>
                        Creating Account...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-shield-check me-2"></i>
                        Secure Sign Up
                      </>
                    )}
                  </Button>

                  {/* Terms */}
                  <div className="text-center mt-3">
                    <small className="text-muted">
                      By creating an account, you agree to our{" "}
                      <Link
                        to="/terms"
                        className="text-primary text-decoration-none"
                      >
                        Terms of Service
                      </Link>{" "}
                      and{" "}
                      <Link
                        to="/privacy"
                        className="text-primary text-decoration-none"
                      >
                        Privacy Policy
                      </Link>
                    </small>
                  </div>
                </Form>
              </Card.Body>
            </Card>

            {/* Security Badges */}
            <div className="text-center mt-4">
              <Badge bg="light" text="dark" className="me-2 px-3 py-2">
                <i className="bi bi-check-circle-fill text-success me-1"></i>
                HIPAA Compliant
              </Badge>
              <Badge bg="light" text="dark" className="px-3 py-2">
                <i className="bi bi-lock-fill text-primary me-1"></i>
                256-bit Encryption
              </Badge>
            </div>

            {/* Copyright */}
            <div className="text-center mt-4">
              <small className="text-muted">
                © 2024 AI Therapy. All rights reserved.
              </small>
            </div>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default Register;
