import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { userApi, USER_LOGIN_API_URL } from "../api/axiosConfig";
import {
  clearAdminSession,
  saveAdminSession,
} from "../api/adminAuth";
import "../styles/AdminLogin.css";

const AdminLogin = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const submissionInProgress = useRef(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    if (submissionInProgress.current) {
      return;
    }

    submissionInProgress.current = true;
    setIsLoading(true);
    setError("");
    clearAdminSession();

    try {
      const response = await userApi.post(USER_LOGIN_API_URL, {
        email,
        password,
      });

      const result = response.data;

      if (
        result?.success !== true ||
        typeof result.token !== "string" ||
        !result.token.trim() ||
        !result.admin ||
        result.admin.role !== "admin"
      ) {
        setError(result?.message || "Invalid admin email or password");
        return;
      }

      saveAdminSession(result.token, result.admin);
      navigate("/admin-dashboard", { replace: true });
    } catch (loginError) {
      clearAdminSession();
      const responseMessage = loginError.response?.data?.message;

      setError(
        typeof responseMessage === "string"
          ? responseMessage
          : loginError.response
            ? "Invalid admin email or password"
            : "Unable to connect to the login service. Please try again."
      );
    } finally {
      submissionInProgress.current = false;
      setIsLoading(false);
    }
  };

  return (
    <div className="admin-login-page">

      <div className="admin-login-card">

        <div className="admin-icon">
          🔐
        </div>

        <h1>Admin Sign In</h1>

        <p className="admin-subtitle">
          Secure access for authorized administrators
        </p>

        <form onSubmit={handleLogin} aria-busy={isLoading}>

          <div className="input-group">
            <label htmlFor="admin-email">Admin Email</label>

            <input
              id="admin-email"
              name="email"
              type="email"
              placeholder="Enter your admin email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label htmlFor="admin-password">Password</label>

            <div className="password-box">

              <input
                id="admin-password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button
                type="button"
                className="show-password"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                title={showPassword ? "Hide password" : "Show password"}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M2.25 12s3.5-6 9.75-6 9.75 6 9.75 6-3.5 6-9.75 6-9.75-6-9.75-6Z" />
                  <circle cx="12" cy="12" r="2.75" />
                  {showPassword && <path d="m4 4 16 16" />}
                </svg>
              </button>

            </div>
          </div>

          {error && (
            <p className="login-error" role="alert" aria-live="polite">
              ⚠ {error}
            </p>
          )}

          <button
            type="submit"
            className="admin-login-btn"
            disabled={isLoading}
          >
            {isLoading && <span className="login-spinner" aria-hidden="true" />}
            {isLoading ? "Signing in..." : "LOGIN TO DASHBOARD"}
          </button>

        </form>

        <div className="admin-security">
          <span>🛡</span>
          <p>Only authorized administrators can access this panel.</p>
        </div>

      </div>

    </div>
  );
};

export default AdminLogin;