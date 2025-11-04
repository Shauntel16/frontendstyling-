import React, { useMemo, useState } from "react";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import "../styles/Login.scss"; // reuse auth styles

const checkRules = (pwd) => ({
  len: pwd.length >= 8,
  up: /[A-Z]/.test(pwd),
  low: /[a-z]/.test(pwd),
  num: /\d/.test(pwd),
  sym: /[^A-Za-z0-9]/.test(pwd),
});
const validPassword = (r) => r.len && r.up && r.low && r.num && r.sym;

const useQuery = () => {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
};

function ResetPassword() {
  const navigate = useNavigate();
  const q = useQuery();
  const email = q.get("email") || "";

  const [pwd, setPwd] = useState("");
  const [pwd2, setPwd2] = useState("");
  const [show1, setShow1] = useState(false);
  const [show2, setShow2] = useState(false);
  const [touched, setTouched] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");

  const rules = checkRules(pwd);
  const strong = validPassword(rules);
  const match = pwd && pwd === pwd2;
  const canSubmit = strong && match;

  const onSubmit = (e) => {
    e.preventDefault();
    setTouched(true);
    if (!strong) { setErr("Password must meet all requirements."); setOk(""); return; }
    if (!match)  { setErr("Passwords do not match."); setOk(""); return; }

    localStorage.removeItem("resetToken");
    setErr("");
    setOk("✅ Password reset successful! Redirecting to login…");
    setTimeout(() => navigate("/login"), 900);
  };

  // show error border when user interacted and password not strong
  const showErrorBorder = touched && pwd.length > 0 && !strong;

  return (
    <div className="login-page">
      <div className="shadow-container">
        <div className="login-card">
          <button className="back-link-btn" onClick={() => navigate(-1)}>
            <ArrowLeft size={18} /> <span>Back</span>
          </button>

          <h2 className="form-title">Reset Password</h2>
          <p className="form-subtitle">
            Enter your new password below{email ? ` for ${email}` : ""}.
          </p>

          {ok && <p style={{ color: "green" }}>{ok}</p>}
          {err && <p style={{ color: "red" }}>{err}</p>}

          <form onSubmit={onSubmit}>
            {/* New password */}
            <div className="input-group">
              <label htmlFor="npwd">New Password</label>
              <div className={`input-wrapper password-wrapper ${showErrorBorder ? "error" : ""}`}>
                <input
                  type={show1 ? "text" : "password"}
                  id="npwd"
                  value={pwd}
                  onChange={(e) => setPwd(e.target.value)}
                  onBlur={() => setTouched(true)}
                  required
                  placeholder="Enter new password"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShow1((v) => !v)}
                  aria-label="Toggle password visibility"
                >
                  {show1 ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {/* helper line in red under input when invalid */}
              {showErrorBorder && (
                <small className="pwd-inline-error">
                  Password must be at least 8 characters and include uppercase, lowercase, a number, and a symbol.
                </small>
              )}
            </div>

            {/* Rules (show while typing; each item red/green) */}
            {/* {pwd && (
              <div className="password-rules">
                <span style={{ color: rules.len ? "#059669" : "#dc2626" }}>• 8+ characters</span>
                <span style={{ color: rules.up ? "#059669" : "#dc2626" }}>• Uppercase</span>
                <span style={{ color: rules.low ? "#059669" : "#dc2626" }}>• Lowercase</span>
                <span style={{ color: rules.num ? "#059669" : "#dc2626" }}>• Number</span>
                <span style={{ color: rules.sym ? "#059669" : "#dc2626" }}>• Symbol</span>
              </div>
            )} */}

            {/* Confirm password */}
            <div className="input-group">
              <label htmlFor="cpwd">Confirm New Password</label>
              <div className={`input-wrapper password-wrapper ${touched && strong && !match ? "error" : ""}`}>
                <input
                  type={show2 ? "text" : "password"}
                  id="cpwd"
                  value={pwd2}
                  onChange={(e) => setPwd2(e.target.value)}
                  onBlur={() => setTouched(true)}
                  required
                  placeholder="Confirm new password"
                  disabled={!pwd}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShow2((v) => !v)}
                  aria-label="Toggle confirm password visibility"
                  disabled={!pwd}
                >
                  {show2 ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {touched && strong && !match && (
                <small className="pwd-inline-error">Passwords do not match.</small>
              )}
            </div>

            <button type="submit" className="sign-in-btn" disabled={!canSubmit}>
              Submit
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ResetPassword;
