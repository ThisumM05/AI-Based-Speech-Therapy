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
  Alert,
} from "react-bootstrap";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { loginSchema } from "../../utils/validators";
import { useAuth } from "../../context/AuthContext";
import { FaCamera, FaVideo, FaTimes, FaKey } from "react-icons/fa";
import toast from "react-hot-toast";

const Login = () => {
  const navigate = useNavigate();
  const { login, facialLogin, isAuthenticated } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState(null); // { type, message, attemptsRemaining }

  // Facial recognition states
  const [loginMethod, setLoginMethod] = useState("password"); // 'password' or 'facial'
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isCameraLoading, setIsCameraLoading] = useState(false);
  const [facialImage, setFacialImage] = useState(null);
  const [facialRole, setFacialRole] = useState(""); // Role for facial login
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      role: "",
    },
  });

  // Redirect if already authenticated
  React.useEffect(() => {
    if (isAuthenticated) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, navigate]);

  // Camera functions
  const startCamera = async () => {
    setIsCameraLoading(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user",
        },
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraActive(true);
        setIsCameraLoading(false);
        toast.success("Camera activated!");
      }
    } catch (err) {
      toast.error("Failed to access camera. Please check permissions.");
      console.error("Camera error:", err);
      setIsCameraActive(false);
      setIsCameraLoading(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    setIsCameraLoading(false);
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (video && canvas) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(video, 0, 0);

      // Higher quality image for OpenCV backend processing
      const imageData = canvas.toDataURL("image/jpeg", 0.95);
      setFacialImage(imageData);
      stopCamera();
      toast.success("Photo captured!");
    }
  };

  const retakePhoto = () => {
    setFacialImage(null);
    startCamera();
  };

  // Facial login submission
  const onFacialLogin = async () => {
    if (!facialImage || !facialRole) {
      toast.error("Please select your role and capture your photo");
      return;
    }

    setIsLoading(true);
    setLoginError(null);

    const result = await facialLogin(facialImage, facialRole);

    setIsLoading(false);

    if (result.success) {
      navigate("/dashboard");
    } else {
      setLoginError({ type: "generic", message: result.error });
    }
  };

  const onSubmit = async (data) => {
    setIsLoading(true);
    setLoginError(null);

    const result = await login(data.usernameOrEmail, data.password, data.role);

    setIsLoading(false);

    if (result.success) {
      navigate("/dashboard");
    } else if (result.accountDeactivated) {
      // Account just got deactivated by exceeding the attempt limit
      setLoginError({
        type: "deactivated",
        message: result.error,
      });
    } else if (result.adminDeactivated) {
      // Account was deactivated by an administrator
      setLoginError({
        type: "admin-deactivated",
        message: result.error,
      });
    } else if (
      result.attemptsRemaining !== null &&
      result.attemptsRemaining !== undefined
    ) {
      // Wrong password – warn how many tries remain
      setLoginError({
        type: "attempts",
        message: result.error,
        attemptsRemaining: result.attemptsRemaining,
      });
    } else {
      // Any other error (role mismatch, server error, etc.)
      setLoginError({ type: "generic", message: result.error });
    }
  };

  return (
    <div className="auth-container">
      <Container>
        <Row className="justify-content-center">
          <Col md={10} lg={8} xl={6}>
            {/* Header */}
            <div className="text-center mb-4">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <div className="d-flex align-items-center">
                  <i className="bi bi-soundwave text-primary fs-2 me-2"></i>
                  <h4 className="mb-0 fw-bold">AI Therapy</h4>
                </div>
                <div>
                  <Link
                    to="/register"
                    className="btn btn-outline-primary btn-sm"
                  >
                    Register Account
                  </Link>
                </div>
              </div>
            </div>

            {/* Security Badge */}
            <div className="text-center mb-3">
              <Badge bg="primary" className="security-badge">
                <i className="bi bi-shield-lock-fill me-2"></i>
                SECURE JWT AUTHENTICATION
              </Badge>
            </div>

            {/* Login Card */}
            <Card className="auth-card shadow-lg">
              <Card.Body className="p-5">
                <div className="text-center mb-4">
                  <h2 className="fw-bold mb-2">Welcome Back</h2>
                  <p className="text-muted">
                    Please enter your details to access your therapy dashboard.
                  </p>
                </div>

                {/* ── Inline login error alert ─────────────────────── */}
                {loginError && (
                  <Alert
                    variant={
                      loginError.type === "attempts" ? "warning" : "danger"
                    }
                    className="mb-3"
                    dismissible
                    onClose={() => setLoginError(null)}
                  >
                    {loginError.type === "deactivated" && (
                      <>
                        <Alert.Heading className="h6 fw-bold">
                          <i className="bi bi-lock-fill me-2"></i>
                          Account Deactivated
                        </Alert.Heading>
                        <p className="mb-1 small">{loginError.message}</p>
                        <hr className="my-2" />
                        <p className="mb-0 small">
                          Please contact your administrator to restore access.
                        </p>
                      </>
                    )}

                    {loginError.type === "admin-deactivated" && (
                      <>
                        <Alert.Heading className="h6 fw-bold">
                          <i className="bi bi-person-x-fill me-2"></i>
                          Account Deactivated
                        </Alert.Heading>
                        <p className="mb-0 small">{loginError.message}</p>
                      </>
                    )}

                    {loginError.type === "attempts" && (
                      <>
                        <Alert.Heading className="h6 fw-bold">
                          <i className="bi bi-exclamation-triangle-fill me-2"></i>
                          Incorrect Password
                        </Alert.Heading>
                        <p className="mb-1 small">{loginError.message}</p>
                        {loginError.attemptsRemaining === 1 && (
                          <p className="mb-0 small fw-semibold text-danger">
                            ⚠️ One more failure will deactivate your account.
                          </p>
                        )}
                      </>
                    )}

                    {loginError.type === "generic" && (
                      <p className="mb-0 small">{loginError.message}</p>
                    )}
                  </Alert>
                )}

                {/* Login Method Toggle */}
                <div className="mb-4">
                  <div className="btn-group w-100" role="group">
                    <input
                      type="radio"
                      className="btn-check"
                      name="loginMethod"
                      id="passwordMethod"
                      checked={loginMethod === "password"}
                      onChange={() => {
                        setLoginMethod("password");
                        stopCamera();
                        setFacialImage(null);
                        setFacialRole("");
                      }}
                    />
                    <label
                      className="btn btn-outline-primary"
                      htmlFor="passwordMethod"
                    >
                      <FaKey className="me-2" />
                      Password Login
                    </label>

                    <input
                      type="radio"
                      className="btn-check"
                      name="loginMethod"
                      id="facialMethod"
                      checked={loginMethod === "facial"}
                      onChange={() => {
                        setLoginMethod("facial");
                        setLoginError(null);
                      }}
                    />
                    <label
                      className="btn btn-outline-primary"
                      htmlFor="facialMethod"
                    >
                      <FaCamera className="me-2" />
                      Facial Recognition
                    </label>
                  </div>
                </div>

                {/* Password Login Form */}
                {loginMethod === "password" && (
                  <Form onSubmit={handleSubmit(onSubmit)} noValidate>
                    {/* Role Selection */}
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-semibold">I am a...</Form.Label>
                      <Form.Select
                        {...register("role")}
                        isInvalid={!!errors.role}
                        className="form-select-lg"
                      >
                        <option value="">Select your role</option>
                        <option value="patient">Patient</option>
                        <option value="therapist">Therapist</option>
                        <option value="admin">Admin</option>
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">
                        {errors.role?.message}
                      </Form.Control.Feedback>
                    </Form.Group>

                    {/* Email */}
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-semibold">
                        Username or Email
                      </Form.Label>
                      <div className="input-group">
                        <span className="input-group-text bg-light">
                          <i className="bi bi-person-circle"></i>
                        </span>
                        <Form.Control
                          type="text"
                          placeholder="Enter username or email"
                          {...register("usernameOrEmail")}
                          isInvalid={!!errors.usernameOrEmail}
                          className="form-control-lg"
                        />
                        <Form.Control.Feedback type="invalid">
                          {errors.usernameOrEmail?.message}
                        </Form.Control.Feedback>
                      </div>
                    </Form.Group>

                    {/* Password */}
                    <Form.Group className="mb-3">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <Form.Label className="fw-semibold mb-0">
                          Password
                        </Form.Label>
                        <Link
                          to="/forgot-password"
                          className="text-primary text-decoration-none small"
                        >
                          Forgot password?
                        </Link>
                      </div>
                      <div className="input-group">
                        <span className="input-group-text bg-light">
                          <i className="bi bi-lock-fill"></i>
                        </span>
                        <Form.Control
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          {...register("password")}
                          isInvalid={!!errors.password}
                          className="form-control-lg"
                        />
                        <button
                          className="btn btn-outline-secondary"
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          <i
                            className={`bi bi-eye${showPassword ? "-slash" : ""}-fill`}
                          ></i>
                        </button>
                        <Form.Control.Feedback type="invalid">
                          {errors.password?.message}
                        </Form.Control.Feedback>
                      </div>
                    </Form.Group>

                    {/* Submit Button */}
                    <Button
                      variant="primary"
                      type="submit"
                      size="lg"
                      className="w-100 mt-4"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <>
                          <span
                            className="spinner-border spinner-border-sm me-2"
                            role="status"
                            aria-hidden="true"
                          ></span>
                          Signing in...
                        </>
                      ) : (
                        <>
                          Sign In to Dashboard
                          <i className="bi bi-arrow-right ms-2"></i>
                        </>
                      )}
                    </Button>
                  </Form>
                )}

                {/* Facial Recognition Login */}
                {loginMethod === "facial" && (
                  <div>
                    {/* Role Selection for Facial Login */}
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-semibold">I am a...</Form.Label>
                      <Form.Select
                        id="facialRole"
                        className="form-select-lg"
                        value={facialRole}
                        onChange={(e) => setFacialRole(e.target.value)}
                      >
                        <option value="">Select your role</option>
                        <option value="patient">Patient</option>
                        <option value="therapist">Therapist</option>
                        <option value="admin">Admin</option>
                      </Form.Select>
                    </Form.Group>

                    {!facialImage ? (
                      <div>
                        {/* Camera activation section */}
                        {!isCameraActive && !isCameraLoading ? (
                          <div className="text-center">
                            <Alert variant="info" className="mb-3">
                              <div className="d-flex align-items-center small">
                                <i className="bi bi-info-circle me-2"></i>
                                <span>
                                  Position your face in the camera and capture
                                  your photo to login
                                </span>
                              </div>
                            </Alert>
                            <Button
                              variant="primary"
                              size="lg"
                              onClick={startCamera}
                              className="w-100"
                            >
                              <FaVideo className="me-2" />
                              Activate Camera
                            </Button>
                          </div>
                        ) : (
                          <div>
                            {/* Camera feed container */}
                            <div
                              className="position-relative mb-3"
                              style={{
                                background: "#000",
                                borderRadius: "8px",
                                overflow: "hidden",
                                minHeight: "300px",
                                maxHeight: "400px",
                              }}
                            >
                              {/* Video element */}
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
                                }}
                              />

                              {/* Loading spinner */}
                              {isCameraLoading && (
                                <div className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-white">
                                  <div
                                    className="spinner-border text-light mb-3"
                                    role="status"
                                  >
                                    <span className="visually-hidden">
                                      Loading...
                                    </span>
                                  </div>
                                  <p className="mb-0">Activating camera...</p>
                                </div>
                              )}

                              {/* Face guide overlay */}
                              {isCameraActive && !isCameraLoading && (
                                <div
                                  className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
                                  style={{ pointerEvents: "none" }}
                                >
                                  <div
                                    style={{
                                      width: "50%",
                                      paddingBottom: "60%",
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
                                        border: "3px solid #10B981",
                                        borderRadius: "50%",
                                        boxShadow:
                                          "0 0 0 9999px rgba(0, 0, 0, 0.4)",
                                      }}
                                    />
                                  </div>
                                </div>
                              )}

                              <canvas
                                ref={canvasRef}
                                style={{ display: "none" }}
                              />
                            </div>

                            {/* Capture button */}
                            {isCameraActive && !isCameraLoading && (
                              <div className="d-flex gap-2">
                                <Button
                                  variant="success"
                                  className="flex-fill"
                                  size="lg"
                                  onClick={capturePhoto}
                                >
                                  <FaCamera className="me-2" />
                                  Capture Photo
                                </Button>
                                <Button
                                  variant="outline-secondary"
                                  onClick={stopCamera}
                                >
                                  <FaTimes />
                                </Button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div>
                        {/* Photo preview and login */}
                        <div className="mb-3">
                          <img
                            src={facialImage}
                            alt="Captured face"
                            style={{
                              width: "100%",
                              borderRadius: "8px",
                              maxHeight: "300px",
                              objectFit: "cover",
                            }}
                          />
                        </div>
                        <div className="d-flex gap-2 mb-3">
                          <Button
                            variant="outline-secondary"
                            onClick={retakePhoto}
                          >
                            <FaCamera className="me-2" />
                            Retake
                          </Button>
                          <Button
                            variant="primary"
                            className="flex-fill"
                            size="lg"
                            onClick={onFacialLogin}
                            disabled={isLoading}
                          >
                            {isLoading ? (
                              <>
                                <span
                                  className="spinner-border spinner-border-sm me-2"
                                  role="status"
                                  aria-hidden="true"
                                ></span>
                                Verifying...
                              </>
                            ) : (
                              <>
                                <i className="bi bi-arrow-right-circle me-2"></i>
                                Login with Face
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Security Info */}
                <div className="security-info mt-4 p-3 bg-light rounded">
                  <div className="d-flex align-items-start">
                    <i className="bi bi-info-circle-fill text-primary me-2 mt-1"></i>
                    <small className="text-muted">
                      Your session is protected by 256-bit encryption. We
                      prioritize HIPAA compliance and data sovereignty for all
                      AI processing modes.
                    </small>
                  </div>
                </div>
              </Card.Body>
            </Card>

            {/* Footer Links */}
            <div className="text-center mt-4">
              <small className="text-muted">
                <Link to="/privacy" className="text-decoration-none me-3">
                  Privacy Policy
                </Link>
                <Link to="/terms" className="text-decoration-none me-3">
                  Terms of Service
                </Link>
                <Link to="/cookies" className="text-decoration-none">
                  Cookie Settings
                </Link>
              </small>
            </div>

            {/* Security Icons */}
            <div className="text-center mt-3 mb-5">
              <i
                className="bi bi-shield-check text-muted me-3"
                title="Security Verified"
              ></i>
              <i
                className="bi bi-award text-muted me-3"
                title="HIPAA Compliant"
              ></i>
              <i
                className="bi bi-lock text-muted"
                title="256-bit Encryption"
              ></i>
            </div>

            {/* Copyright */}
            <div className="text-center mt-3">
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

export default Login;
