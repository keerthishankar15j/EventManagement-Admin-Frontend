import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  clearAdminSession,
  saveAdminSession,
} from "../api/adminAuth";
import "../styles/AdminLogin.css";

const USER_API_URL = (
  import.meta.env.VITE_API_URL_USER ||
  "https://event-userbackend.vercel.app"
).replace(/\/+$/, "");

const AdminLogin = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    clearAdminSession();

    try {
      const response = await axios.post(`${USER_API_URL}/admin/login`, {
        email,
        password,
      });

      const result = response.data;

      if (result?.success !== true) {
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

        <form onSubmit={handleLogin}>

          <div className="input-group">
            <label>Admin Email</label>

            <input
              type="email"
              placeholder="Enter admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label>Password</label>

            <div className="password-box">

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button
                type="button"
                className="show-password"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>

            </div>
          </div>

          {error && (
            <p className="login-error">
              ⚠ {error}
            </p>
          )}

          <button type="submit" className="admin-login-btn">
            Sign In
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