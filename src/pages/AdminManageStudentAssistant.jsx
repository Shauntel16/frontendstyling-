import React, { useState, useEffect } from "react";
import { Trash2, Search, UserPlus, Mail, MapPin } from "lucide-react";
import "../styles/AdminManageStudentAssistant.scss";
import api from "../utils/api";

function AdminManageStudentAssistant() {
  const [search, setSearch] = useState("");
  const [assistants, setAssistants] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [formData, setFormData] = useState({
    name: "",
    studentNumber: "",
    studentEmail: "",
    cellphone: "",
    location_id: "",
    schedule_type: "WEEKDAY",
  });

  const [status, setStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const scheduleTypes = [
    { label: "Weekday (4 hours)", value: "WEEKDAY" },
    { label: "Weekday (6 hours)", value: "WEEKDAY_6_HOURS" },
    { label: "Two Days Saturday", value: "TWO_DAYS_SATURDAY" },
  ];

  // Fetch locations and student assistants on mount
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch locations
      const locationsResponse = await api.get("/location/");
      if (locationsResponse.data.success) {
        setLocations(locationsResponse.data.data || []);
      }

      // Fetch student assistants
      const studentsResponse = await api.get("/student-assistants/displayAllStudentAssistants");
      if (studentsResponse.data.success) {
        setAssistants(studentsResponse.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching data:", err);
      setStatus("❌ Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  // Filter based on search
  const filteredAssistants = assistants.filter((assistant) =>
    assistant.name?.toLowerCase().includes(search.toLowerCase()) ||
    assistant.user?.email?.toLowerCase().includes(search.toLowerCase())
  );

  // Remove/deactivate student assistant
  const handleRemove = async (email) => {
    if (!window.confirm("Are you sure you want to deactivate this assistant?")) {
      return;
    }

    try {
      const response = await api.delete("/student-assistants/removeStudentAssitantByEmail", {
        data: { email },
      });

      if (response.data.success) {
        setStatus("✅ Student assistant deactivated successfully!");
        await fetchData();
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || "Failed to remove student assistant";
      setStatus(`❌ ${errorMessage}`);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    if (name === "studentNumber" && !/^\d*$/.test(value)) return;
    if (name === "cellphone" && !/^\d*$/.test(value)) return;

    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const { name, studentNumber, studentEmail, cellphone, location_id, schedule_type } = formData;

    if (!name || !studentNumber || !studentEmail || !cellphone || !location_id) {
      return setStatus("⚠️ Please fill in all required fields.");
    }

    // Validate email format (9 digits@tut4life.ac.za)
    if (!/^\d{9}@tut4life\.ac\.za$/.test(studentEmail)) {
      return setStatus("⚠️ Email must be in format: 9digits@tut4life.ac.za (e.g., 223425676@tut4life.ac.za)");
    }

    if (studentNumber.length !== 9) {
      return setStatus("⚠️ Student number must contain exactly 9 digits.");
    }

    if (cellphone.length !== 10) {
      return setStatus("⚠️ Cellphone number must contain exactly 10 digits.");
    }

    // Construct email from student number
    const email = `${studentNumber}@tut4life.ac.za`;

    setSubmitting(true);
    setStatus("");

    try {
      const response = await api.post("/student-assistants/addStudentAssistant", {
        name: name.trim(),
        email: email,
        cellphone: cellphone.trim(),
        location_id: parseInt(location_id),
        schedule_type: schedule_type,
      });

      // Block creation if no coverage gaps
      if (response.data.data?.noCoverageGaps) {
        setStatus(`❌ Cannot create student assistant: ${response.data.data.coverageMessage || "No coverage gaps detected for this location and month. Additional staff may not be needed."}`);
        setSubmitting(false);
        return;
      }

      if (response.data.success) {
        let statusMsg = `✅ ${response.data.message}`;
        // Show coverage warning if present
        if (response.data.data?.coverageMessage) {
          statusMsg += `\n⚠️ ${response.data.data.coverageMessage}`;
        }
        setStatus(statusMsg);
        setFormData({
          name: "",
          studentNumber: "",
          studentEmail: "",
          cellphone: "",
          location_id: "",
          schedule_type: "WEEKDAY",
        });
        await fetchData();
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || "Failed to add student assistant";
      setStatus(`❌ ${errorMessage}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="manage-assistant-page">
      <h2>Manage Student Assistants</h2>
      <p>Add new assistants or manage existing ones</p>

      {/* Add Form */}
      <div className="form-container">
        <h3>Add Student Assistant</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label>Full Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Enter full name"
                required
                disabled={submitting}
              />
            </div>

            <div className="form-group">
              <label>Student Number *</label>
              <input
                type="text"
                name="studentNumber"
                value={formData.studentNumber}
                onChange={handleInputChange}
                placeholder="e.g. 223425676 (9 digits)"
                maxLength={9}
                required
                disabled={submitting}
              />
              <p style={{ fontSize: "0.85em", color: "#666", marginTop: "0.25em" }}>
                Email will be: {formData.studentNumber || "XXXXX"}@tut4life.ac.za
              </p>
            </div>

            <div className="form-group">
              <label>Cellphone *</label>
              <input
                type="text"
                name="cellphone"
                value={formData.cellphone}
                onChange={handleInputChange}
                placeholder="e.g. 0821234567 (10 digits)"
                maxLength={10}
                required
                disabled={submitting}
              />
            </div>

            <div className="form-group">
              <label>Location *</label>
              <div className="input-with-icon circular">
                <MapPin size={16} color="#6b7280" />
                <select
                  name="location_id"
                  value={formData.location_id}
                  onChange={handleInputChange}
                  required
                  disabled={submitting || loading}
                  style={{ textAlign: "center", borderRadius: "9999px" }}
                >
                  <option value="">Select location</option>
                  {locations.map((loc) => (
                    <option key={loc.location_id} value={loc.location_id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Schedule Type *</label>
              <select
                name="schedule_type"
                value={formData.schedule_type}
                onChange={handleInputChange}
                required
                disabled={submitting}
              >
                {scheduleTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button type="submit" className="submit-btn" disabled={submitting}>
            <UserPlus size={18} /> {submitting ? "Adding..." : "Add Student Assistant"}
          </button>
        </form>
      </div>

      {status && (
        <p
          className={`status-message ${status.startsWith("✅") ? "success" : "error"}`}
        >
          {status}
        </p>
      )}

      {/* Manage Section */}
      <div className="search-bar">
        <Search className="icon" />
        <input
          type="text"
          placeholder="Search by name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <table className="assistant-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Name</th>
            <th>Email</th>
            <th>Location</th>
            <th>Campus</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan="7" className="no-data">
                Loading student assistants...
              </td>
            </tr>
          ) : filteredAssistants.length > 0 ? (
            filteredAssistants.map((assistant, index) => (
              <tr key={assistant.stud_Assistance_id}>
                <td>{index + 1}</td>
                <td>{assistant.name}</td>
                <td>{assistant.user?.email || "Unknown"}</td>
                <td>{assistant.location?.name || "Unknown"}</td>
                <td>{assistant.campus}</td>
                <td>
                  <span className={`status-badge ${assistant.status?.toLowerCase()}`}>
                    {assistant.status || "ACTIVE"}
                  </span>
                </td>
                <td>
                  <button
                    className="remove-btn"
                    onClick={() => handleRemove(assistant.user?.email)}
                    disabled={assistant.status === "DEACTIVATED"}
                  >
                    <Trash2 size={18} /> {assistant.status === "DEACTIVATED" ? "Deactivated" : "Deactivate"}
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="7" className="no-data">
                No assistants found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default AdminManageStudentAssistant;
