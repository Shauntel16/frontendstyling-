import React, { useState } from "react";
import { Mail, ArrowLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/Login.scss"; // reuse same auth styles

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();

    // ✅ Allow both @tut.ac.za and @tut4life.ac.za emails
    const validEmail = /^[\w.-]+@(tut\.ac\.za|tut4life\.ac\.za)$/i.test(email.trim());
    if (!validEmail) {
      setError("Please use a valid TUT or TUT4Life email address");
      return;
    }

    setError("");

    
    const token = Math.random().toString(36).slice(2);
    localStorage.setItem("resetToken", JSON.stringify({ email, token, created: Date.now() }));

    setSent(true);

   
    setTimeout(() => {
      navigate(`/reset-password?email=${encodeURIComponent(email)}`);
    }, 800);
  };

  return (
    <div className="login-page">
      <div className="shadow-container">
        <div className="login-card">
          <button className="back-link-btn" onClick={() => navigate(-1)}>
            <ArrowLeft size={18} /> <span>Back</span>
          </button>

          <h2 className="form-title">Forgot Password</h2>
          <p className="form-subtitle">
            Enter your TUT or TUT4Life email and we’ll send you a link to reset your password.
          </p>

          {error && <p style={{ color: "red" }}>{error}</p>}
          {sent && <p style={{ color: "green" }}>Reset link sent! Redirecting…</p>}

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label htmlFor="fp-email">Email Address</label>
              <div className="input-wrapper">
                <Mail size={18} />
                <input
                  type="email"
                  id="fp-email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  required
                />
              </div>
            </div>

            <button type="submit" className="sign-in-btn">
              Send Reset Link
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;
