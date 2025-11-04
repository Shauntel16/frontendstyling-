import React, { useState } from "react";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import "../styles/Login.scss";
import logo from "../assets/tut.png";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // ✅ Mock users
  const users = [
    { email: "admin@tut.ac.za", password: "admin123", role: "admin", campus: "Admin" },
    { email: "student@tut4life.ac.za", password: "student123", role: "student", campus: "eMalahleni" },
    { email: "student1@tut4life.ac.za", password: "student123", role: "student", campus: "Polokwane" },
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    // ✅ Validate allowed email domains
    const validEmail = /^[\w.-]+@(tut\.ac\.za|tut4life\.ac\.za)$/i.test(email.trim());
    if (!validEmail) {
      setError("Please use a valid TUT or TUT4Life email address");
      setLoading(false);
      return;
    }

    // ✅ Find user
    const matchedUser = users.find(
      (user) => user.email.toLowerCase() === email.toLowerCase() && user.password === password
    );

    if (!matchedUser) {
      setError("Invalid email or password");
      setLoading(false);
      return;
    }

    // ✅ Save to localStorage
    localStorage.setItem("user", JSON.stringify(matchedUser));
    localStorage.setItem("campus", matchedUser.campus);

    // ✅ If student, send notification to admin
    if (matchedUser.role === "student") {
      const newNotification = {
        id: Date.now(),
        message: `Student ${matchedUser.email} logged in.`,
        timestamp: new Date().toLocaleString(),
        read: false,
      };

      const existing = JSON.parse(localStorage.getItem("adminNotifications")) || [];
      localStorage.setItem("adminNotifications", JSON.stringify([newNotification, ...existing]));

      setTimeout(() => {
        setLoading(false);
        navigate("/dashboard");
      }, 800);
    } else {
      setTimeout(() => {
        setLoading(false);
        navigate("/admin");
      }, 800);
    }
  };

  return (
    <div className="login-page">
      <div className="shadow-container">
        {/* Header Section */}
        <div className="header">
          <img src={logo} alt="TUT" className="university-logo" />
          <h1 className="app-title">e-LibraryLog</h1>
          <p className="tagline">Smarter Scheduling, Better Balance.</p>
        </div>

        {/* Login Card */}
        <div className="login-card">
          <h2 className="form-title">Welcome Back</h2>
          <p className="form-subtitle">Sign in to your account to continue</p>

          {error && <p className="error-text">{error}</p>}

          <form onSubmit={handleSubmit}>
            {/* Email */}
            <div className="input-group">
              <div className="input-wrapper">
                <Mail size={18} />
                <input
                  type="email"
                  id="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div className="input-group">
              <div className="input-wrapper password-wrapper">
                <Lock size={18} />
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <div className="forgot-password-container">
                <Link to="/forgot-password" className="forgot-password-link">
                  Forgot password?
                </Link>
              </div>
            </div>

            {/* Sign In Button */}
            <button type="submit" className="sign-in-btn" disabled={loading}>
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Login;
