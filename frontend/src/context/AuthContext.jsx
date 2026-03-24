import React, { createContext, useContext, useState, useEffect } from "react";
import { authAPI } from "../services/api";
import toast from "react-hot-toast";

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check if user is authenticated
  const isAuthenticated = !!token && !!user;

  // Initialize auth state from localStorage
  useEffect(() => {
    const initAuth = () => {
      const storedToken = localStorage.getItem("accessToken");
      const storedUser = localStorage.getItem("user");

      if (storedToken && storedUser) {
        try {
          const parsedUser = JSON.parse(storedUser);
          setToken(storedToken);
          setUser(parsedUser);
        } catch (error) {
          console.error("Failed to parse stored user data:", error);
          localStorage.removeItem("accessToken");
          localStorage.removeItem("user");
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  // Login function
  const login = async (usernameOrEmail, password, role) => {
    try {
      const response = await authAPI.login(usernameOrEmail, password, role);

      const { accessToken, user: userData } = response;

      // Store in localStorage
      localStorage.setItem("accessToken", accessToken);
      localStorage.setItem("user", JSON.stringify(userData));

      // Update state
      setToken(accessToken);
      setUser(userData);

      toast.success(`Welcome back, ${userData.full_name}!`);

      return { success: true, user: userData };
    } catch (error) {
      const data = error.response?.data || {};
      const status = error.response?.status;
      const message =
        data.message ||
        data.error ||
        "Login failed. Please check your credentials.";

      // Only show a toast for unexpected / server errors.
      // 401 / 423 / 403 are handled by the Login page's inline alert.
      if (!status || status >= 500) {
        toast.error(message);
      }

      return {
        success: false,
        error: message,
        status,
        // How many attempts are left before deactivation (401 only)
        attemptsRemaining: data.attemptsRemaining ?? null,
        // Account was just deactivated due to too many attempts (423)
        accountDeactivated: data.accountDeactivated ?? status === 423,
        // Account was already deactivated by an admin (403)
        adminDeactivated: status === 403,
      };
    }
  };

  // Facial login function
  const facialLogin = async (facialImage, role) => {
    try {
      const response = await authAPI.facialLogin(facialImage, role);

      const { accessToken, user: userData } = response;

      // Store in localStorage
      localStorage.setItem("accessToken", accessToken);
      localStorage.setItem("user", JSON.stringify(userData));

      // Update state
      setToken(accessToken);
      setUser(userData);

      toast.success(`Welcome back, ${userData.full_name}!`);

      return { success: true, user: userData };
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Facial recognition failed. Please try password login.";

      toast.error(message);

      return {
        success: false,
        error: message,
      };
    }
  };

  // Register function
  const register = async (userData) => {
    try {
      const response = await authAPI.register(userData);

      toast.success("Registration successful! Please login.");

      return { success: true, data: response };
    } catch (error) {
      let errorMessage = "Registration failed. Please try again.";

      if (error.response?.data?.error === "User already exists") {
        errorMessage = "An account with this email already exists.";
      } else if (error.response?.data?.details) {
        // Validation errors
        const validationErrors = error.response.data.details;
        errorMessage = validationErrors.map((err) => err.msg).join(", ");
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }

      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  // Logout function
  const logout = async () => {
    try {
      await authAPI.logout();
    } catch (error) {
      console.error("Logout API call failed:", error);
    } finally {
      // Clear localStorage
      localStorage.removeItem("accessToken");
      localStorage.removeItem("user");

      // Clear state
      setToken(null);
      setUser(null);

      toast.success("Logged out successfully");
    }
  };

  // Update profile
  const updateProfile = async (data) => {
    try {
      const response = await authAPI.updateProfile(data);

      const updatedUser = response.user;

      // Update localStorage
      localStorage.setItem("user", JSON.stringify(updatedUser));

      // Update state
      setUser(updatedUser);

      toast.success("Profile updated successfully");

      return { success: true, user: updatedUser };
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to update profile";
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  // Change password
  const changePassword = async (passwords) => {
    try {
      await authAPI.changePassword(passwords);

      toast.success("Password changed successfully");

      return { success: true };
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to change password";
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  // Check authentication status
  const checkAuth = async () => {
    if (!token) return false;

    try {
      const response = await authAPI.verifyToken();
      return response.user ? true : false;
    } catch (error) {
      // Token invalid or expired
      localStorage.removeItem("accessToken");
      localStorage.removeItem("user");
      setToken(null);
      setUser(null);
      return false;
    }
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated,
    login,
    facialLogin,
    register,
    logout,
    updateProfile,
    changePassword,
    checkAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
