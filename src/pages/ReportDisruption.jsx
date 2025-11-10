import React, { useState, useContext } from "react";
import "../styles/ReportDisruption.scss";
import { AlertTriangle, MapPin, Send } from "lucide-react";
import { ReportContext } from "../context/ReportContext";
import api from "../utils/api";

function ReportDisruption() {
  const [form, setForm] = useState({
    date: "",
    location: "",
    type: "",
    description: "",
  });
  const [status, setStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { addReport } = useContext(ReportContext);

  // Map frontend types to backend enum values
  const disturbanceTypes = [
    { label: "Maintenance", value: "MAINTENANCE" },
    { label: "Institutional Strike", value: "INSTITUTIONAL_STRIKE" },
    { label: "Full Closure", value: "FULL_CLOSURE" },
    { label: "Other", value: "OTHER" },
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    setStatus("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.date || !form.description) {
      setStatus("❌ Please fill in date and description.");
      return;
    }

    setSubmitting(true);
    setStatus("");

    try {
      const response = await api.post("/report-disruption/report", {
        closure_date: new Date(form.date).toISOString(),
        reason: form.description,
        closure_type: form.type || "OTHER",
        // Location is automatically determined from student's location_id
      });

      if (response.data.success) {
        setStatus("✅ Disruption report submitted successfully! Admin has been notified.");
        
        // Add to context for display
        addReport({
          date: form.date,
          location: response.data.data?.location?.name || "Unknown",
          type: form.type || "OTHER",
          description: form.description,
        });

        // Reset form
        setForm({ date: "", location: "", type: "", description: "" });
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || "Failed to submit disruption report";
      setStatus(`❌ ${errorMessage}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="report-container">
      <div className="report-card">
        <h2 className="form-title">
          <AlertTriangle className="icon" /> Disruption Details
        </h2>

        <form onSubmit={handleSubmit} className="report-form">
          <div className="form-group">
            <label>Date *</label>
            <input
              type="date"
              name="date"
              value={form.date}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Type of Disruption</label>
            <select
              name="type"
              value={form.type}
              onChange={handleChange}
            >
              <option value="">Select type (optional)</option>
              {disturbanceTypes.map((type, index) => (
                <option key={index} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            <p style={{ fontSize: "0.85em", color: "#666", marginTop: "0.5em" }}>
              Location will be automatically set based on your assignment
            </p>
          </div>

          <div className="form-group">
            <label>Description *</label>
            <textarea
              name="description"
              rows="4"
              placeholder="Describe what happened..."
              value={form.description}
              onChange={handleChange}
              required
            ></textarea>
          </div>

          <button type="submit" className="submit-btn" disabled={submitting}>
            <Send size={18} /> {submitting ? "Submitting..." : "Submit Report"}
          </button>
        </form>

        {status && (
          <p className={`status ${status.startsWith("✅") ? "success" : "error"}`} style={{ marginTop: "1em" }}>
            {status}
          </p>
        )}
      </div>
    </div>
  );
}

export default ReportDisruption;
