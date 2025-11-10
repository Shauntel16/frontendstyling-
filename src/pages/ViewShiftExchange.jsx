

// src/pages/ViewShiftExchange.jsx
import React, { useState, useEffect } from "react";
import { FileText, User, Calendar, X } from "lucide-react";
import "../styles/ViewShiftExchange.scss";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";

function ViewShiftExchange() {
  const navigate = useNavigate();
  const [shiftExchanges, setShiftExchanges] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // 🧠 Fetch real shift exchange data from API
  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000); // refresh every 5s
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const response = await api.get("/shift-exchanges/all");
      if (response.data.success) {
        const exchanges = (response.data.data || []).map(ex => ({
          id: ex.exchange_id,
          exchange_id: ex.exchange_id,
          requester: ex.requester?.name || "Unknown",
          requesterEmail: ex.requester?.user?.email || "Unknown",
          accepter: ex.accepter?.name || null,
          accepterEmail: ex.accepter?.user?.email || null,
          status: ex.shift_Exchange_status,
          yourShift: {
            date: new Date(ex.shifts.shift_date).toLocaleDateString(),
            time: `${formatTime(ex.shifts.start_time)} - ${formatTime(ex.shifts.end_time)}`,
            location: ex.shifts.schedule?.location?.name || "Unknown",
          },
          theirShift: ex.return_shift ? {
            date: new Date(ex.return_shift.shift_date).toLocaleDateString(),
            time: `${formatTime(ex.return_shift.start_time)} - ${formatTime(ex.return_shift.end_time)}`,
            location: ex.return_shift.schedule?.location?.name || "Unknown",
          } : null,
          reason: ex.reason || "",
          timestamp: ex.created_Date,
        }));
        setShiftExchanges(exchanges);
      }
    } catch (err) {
      console.error("Error fetching shift exchanges:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleViewDetails = (request) => {
    setSelectedRequest(request);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedRequest(null);
  };

  return (
    <div className="shift-exchange-page">
      <h1 className="page-title">All Shift Exchanges</h1>
      <p className="page-subtitle">
        Manage shift swap requests between student assistants
      </p>

      <div className="exchange-table-container">
        <table className="exchange-table">
          <thead>
            <tr>
              <th>Requester</th>
              <th>Recipient</th>
              <th>Your Shift</th>
              <th>Their Shift</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" style={{ textAlign: "center", color: "#888" }}>
                  Loading shift exchanges...
                </td>
              </tr>
            ) : shiftExchanges.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: "center", color: "#888" }}>
                  No shift exchanges yet.
                </td>
              </tr>
            ) : (
              shiftExchanges.map((exchange) => (
                <tr key={exchange.id}>
                  <td>
                    <div className="student-info">
                      <User size={16} color="#6b7280" />
                      <span>{exchange.requesterEmail}</span>
                    </div>
                  </td>
                  <td>
                    <div className="student-info">
                      <User size={16} color="#6b7280" />
                      <span>{exchange.accepterEmail || "Pending"}</span>
                    </div>
                  </td>
                  <td>
                    {exchange.yourShift
                      ? `${exchange.yourShift.date} ${exchange.yourShift.time}`
                      : "—"}
                  </td>
                  <td>
                    {exchange.theirShift
                      ? `${exchange.theirShift.date} ${exchange.theirShift.time}`
                      : "—"}
                  </td>
                  <td>
                    <span
                      className={`status-badge ${exchange.status.toLowerCase()}`}
                    >
                      {exchange.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="view-details-btn"
                      onClick={() => handleViewDetails(exchange)}
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal for Shift Exchange Details */}
      {isModalOpen && selectedRequest && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="close-btn" onClick={handleCloseModal}>
              <X size={20} />
            </button>

            <h2 className="modal-title">Shift Exchange Details</h2>
            <p className="modal-subtitle">Review the request</p>

            <div className="modal-body">
              <div className="detail-row">
                <div className="detail-label">Requester</div>
                <div className="detail-value">
                  {selectedRequest.requesterEmail}
                </div>
              </div>
              
              {selectedRequest.accepterEmail && (
                <div className="detail-row">
                  <div className="detail-label">Accepter</div>
                  <div className="detail-value">
                    {selectedRequest.accepterEmail}
                  </div>
                </div>
              )}

              <div className="detail-row">
                <div className="detail-label">Requested Shift</div>
                <div className="detail-value">
                  {selectedRequest.yourShift
                    ? `${selectedRequest.yourShift.date} • ${selectedRequest.yourShift.time} • ${selectedRequest.yourShift.location}`
                    : "N/A"}
                </div>
              </div>

              <div className="detail-row">
                <div className="detail-label">Return Shift</div>
                <div className="detail-value">
                  {selectedRequest.theirShift
                    ? `${selectedRequest.theirShift.date} • ${selectedRequest.theirShift.time} • ${selectedRequest.theirShift.location}`
                    : "Not provided"}
                </div>
              </div>

              {selectedRequest.reason && (
                <div className="detail-row">
                  <div className="detail-label">Reason</div>
                  <div className="detail-value">{selectedRequest.reason}</div>
                </div>
              )}

              <div className="detail-row">
                <div className="detail-label">Status</div>
                <div className="detail-value">{selectedRequest.status}</div>
              </div>

              <div className="detail-row">
                <div className="detail-label">Timestamp</div>
                <div className="detail-value">
                  {new Date(selectedRequest.timestamp).toLocaleString()}
                </div>
              </div>

              <div className="modal-actions">
                <button className="close-modal-btn" onClick={handleCloseModal}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ViewShiftExchange;


