import React, { useState, useEffect } from "react";
import "../styles/ViewLeave.scss";
import api from "../utils/api";

function ViewLeave() {
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");

  // ✅ Load leave requests from API
  useEffect(() => {
    fetchLeaveRequests();
  }, []);

  const fetchLeaveRequests = async () => {
    setLoading(true);
    try {
      const response = await api.get("/leave-requests/displayLeaveRequests");
      if (response.data.success) {
        setLeaveRequests(response.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching leave requests:", err);
      setStatus("❌ Failed to load leave requests");
    } finally {
      setLoading(false);
    }
  };

  // ✅ Approve handler
  const handleApprove = async (leaveId) => {
    const confirmApprove = window.confirm("Are you sure you want to approve this leave request?");
    if (!confirmApprove) return;

    try {
      const response = await api.put("/leave-requests/updateLeaveRequest", {
        leave_id: leaveId,
        isGranted: "APPROVED",
      });

      if (response.data.success) {
        setStatus("✅ Leave request approved successfully!");
        await fetchLeaveRequests();
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || "Failed to approve leave request";
      setStatus(`❌ ${errorMessage}`);
    }
  };

  // ✅ Reject handler
  const handleReject = async (leaveId) => {
    const confirmReject = window.confirm("Are you sure you want to reject this leave request?");
    if (!confirmReject) return;

    try {
      const response = await api.put("/leave-requests/updateLeaveRequest", {
        leave_id: leaveId,
        isGranted: "DECLINED",
      });

      if (response.data.success) {
        setStatus("❌ Leave request rejected");
        await fetchLeaveRequests();
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || "Failed to reject leave request";
      setStatus(`❌ ${errorMessage}`);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getLeaveTypeLabel = (type) => {
    const typeMap = {
      SICK: "Sick Leave",
      MATERNITY_LEAVE: "Maternity Leave",
      FAMILY_RESPONSIBILITY: "Family Responsibility",
      DAY_OFF: "Day Off",
    };
    return typeMap[type] || type;
  };

  return (
    <div className="leave-request-page">
      <h1 className="page-title">All Leave Requests</h1>
      <p className="page-subtitle">Student assistants requesting time off</p>

      <div className="leave-table-container">
        <table className="leave-table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Start Date</th>
              <th>End Date</th>
              <th>Reason</th>
              <th>Type</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" style={{ textAlign: "center" }}>
                  Loading leave requests...
                </td>
              </tr>
            ) : leaveRequests.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ textAlign: "center" }}>
                  No leave requests yet.
                </td>
              </tr>
            ) : (
              leaveRequests.map((request) => (
                <tr key={request.leave_id}>
                  <td>{request.studentAssistant?.user?.email || "Unknown"}</td>
                  <td>{formatDate(request.start_Date)}</td>
                  <td>{formatDate(request.end_date)}</td>
                  <td>{request.reason}</td>
                  <td>{getLeaveTypeLabel(request.leave_type)}</td>
                  <td>
                    <span className={`status-badge ${request.isGranted.toLowerCase()}`}>
                      {request.isGranted}
                    </span>
                  </td>
                  <td>
                    {request.isGranted === "PENDING" && (
                      <>
                        <button
                          className="approve-btn"
                          onClick={() => handleApprove(request.leave_id)}
                        >
                          Approve
                        </button>
                        <button
                          className="reject-btn"
                          onClick={() => handleReject(request.leave_id)}
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {request.isGranted !== "PENDING" && (
                      <span style={{ color: "#666", fontSize: "0.9em" }}>
                        {request.isGranted === "APPROVED" ? "✓ Approved" : "✗ Rejected"}
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {status && (
        <p className={`status ${status.startsWith("✅") ? "success" : "error"}`} style={{ marginTop: "1em", textAlign: "center" }}>
          {status}
        </p>
      )}
    </div>
  );
}

export default ViewLeave;
