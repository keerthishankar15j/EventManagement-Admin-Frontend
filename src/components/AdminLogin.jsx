import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { USER_API_BASE_URL } from "../api/apiConfig";
import "../styles/AdminLogin.css";

const AdminLogin = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${USER_API_BASE_URL}/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json();

      if (!response.ok || !result.success || !result.token || !result.admin) {
        throw new Error(result.message || "Invalid admin email or password");
      }

      localStorage.setItem("adminToken", result.token);
      localStorage.setItem("admin", JSON.stringify(result.admin));
      navigate("/admin-dashboard");
    } catch (loginError) {
      setError(
        loginError instanceof TypeError
          ? "Unable to connect to the admin server"
          : loginError.message || "Admin login failed"
      );
    } finally {
      setLoading(false);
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

          <button type="submit" className="admin-login-btn" disabled={loading}>
            {loading ? "Signing In..." : "Sign In"}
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