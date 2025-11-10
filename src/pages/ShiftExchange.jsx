//ShiftExchange.jsx
import React, { useState, useEffect } from "react";
import { ArrowLeft, Clock, MapPin } from "lucide-react";
import "../styles/ShiftExchange.scss";
import api from "../utils/api";

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

const formatTime = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function ShiftExchange() {
  // tabs
  const [activeTab, setActiveTab] = useState("send"); // 'send' | 'received'

  // form state
  const [selectedYourShift, setSelectedYourShift] = useState("");
  const [selectedReturnShift, setSelectedReturnShift] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [loading, setLoading] = useState(true);

  // Data from API
  const [yourShifts, setYourShifts] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [receivedRequests, setReceivedRequests] = useState([]);

  // Fetch data on component mount
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Get user ID from localStorage
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      const userId = user.id;

      // Fetch user's shifts (upcoming shifts)
      const now = new Date();
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();
      
      const scheduleResponse = await api.get("/schedules/my-schedule", {
        params: { month: currentMonth, year: currentYear },
      });

      if (scheduleResponse.data.success && scheduleResponse.data.data?.shifts) {
        const futureShifts = scheduleResponse.data.data.shifts
          .filter(s => new Date(s.shift_date) >= now && s.shift_Status === "ACTIVE")
          .map(shift => ({
            id: shift.shift_id,
            shift_id: shift.shift_id,
            date: formatDate(shift.shift_date),
            time: `${formatTime(shift.start_time)} – ${formatTime(shift.end_time)}`,
            location: shift.schedule?.location?.name || "Unknown",
            shift_date: shift.shift_date,
            start_time: shift.start_time,
            end_time: shift.end_time,
          }));
        
        setYourShifts(futureShifts);
        if (futureShifts.length > 0 && !selectedYourShift) {
          setSelectedYourShift(futureShifts[0].shift_id.toString());
        }
      }

      // Fetch my exchanges (sent and received)
      const exchangesResponse = await api.get("/shift-exchanges/my-exchanges");
      if (exchangesResponse.data.success && exchangesResponse.data.data) {
        const exchanges = exchangesResponse.data.data;
        
        // Separate sent and received requests
        const sent = exchanges.filter(ex => ex.requester_id === userId);
        const received = exchanges.filter(ex => 
          ex.accepter_id === null && 
          ex.requester_id !== userId &&
          ex.shift_Exchange_status === "PENDING"
        );

        setSentRequests(sent.map(ex => ({
          id: ex.exchange_id,
          exchange_id: ex.exchange_id,
          with: ex.shifts?.studentAssistant?.name || "Unknown",
          status: ex.shift_Exchange_status,
          their: {
            date: formatDate(ex.shifts.shift_date),
            time: `${formatTime(ex.shifts.start_time)} – ${formatTime(ex.shifts.end_time)}`,
            location: ex.shifts.schedule?.location?.name || "Unknown",
          },
          yours: ex.return_shift ? {
            date: formatDate(ex.return_shift.shift_date),
            time: `${formatTime(ex.return_shift.start_time)} – ${formatTime(ex.return_shift.end_time)}`,
            location: ex.return_shift.schedule?.location?.name || "Unknown",
          } : null,
          message: ex.reason || "",
        })));

        setReceivedRequests(received.map(ex => ({
          id: ex.exchange_id,
          exchange_id: ex.exchange_id,
          from: ex.requester?.name || "Unknown",
          status: ex.shift_Exchange_status,
          theirShift: {
            date: formatDate(ex.shifts.shift_date),
            time: `${formatTime(ex.shifts.start_time)} – ${formatTime(ex.shifts.end_time)}`,
            location: ex.shifts.schedule?.location?.name || "Unknown",
          },
          yourShift: null,
          message: ex.reason || "",
          shiftFK_id: ex.shiftFK_id,
        })));
      }

      // Fetch pending requests
      const pendingResponse = await api.get("/shift-exchanges/pending");
      if (pendingResponse.data.success && pendingResponse.data.data) {
        const pending = pendingResponse.data.data.map(ex => ({
          id: ex.exchange_id,
          exchange_id: ex.exchange_id,
          from: ex.requester?.name || "Unknown",
          status: "Pending",
          theirShift: {
            date: formatDate(ex.shifts.shift_date),
            time: `${formatTime(ex.shifts.start_time)} – ${formatTime(ex.shifts.end_time)}`,
            location: ex.shifts.schedule?.location?.name || "Unknown",
          },
          yourShift: null,
          message: ex.reason || "",
          shiftFK_id: ex.shiftFK_id,
        }));
        
        setReceivedRequests(prev => {
          const existingIds = new Set(prev.map(r => r.id));
          const newPending = pending.filter(p => !existingIds.has(p.id));
          return [...prev, ...newPending];
        });
      }
    } catch (err) {
      console.error("Error fetching shift exchange data:", err);
      setStatus("❌ Failed to load shift exchange data");
    } finally {
      setLoading(false);
    }
  };

  /* ===========================
     ACTIONS
     =========================== */
  const handleSendRequest = async (e) => {
    e.preventDefault();
    if (!selectedYourShift || !message.trim()) {
      setStatus("❌ Please select your shift and provide a reason.");
      return;
    }

    setIsSending(true);
    setStatus("");

    try {
      const response = await api.post("/shift-exchanges", {
        shiftFK_id: parseInt(selectedYourShift),
        reason: message.trim(),
        // specific_assistant_id: null means broadcast to all
      });

      if (response.data.success) {
        setStatus("✅ Shift exchange request sent successfully!");
        setSelectedYourShift("");
        setMessage("");
        // Refresh data
        await fetchData();
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || "Failed to send shift exchange request";
      setStatus(`❌ ${errorMessage}`);
    } finally {
      setIsSending(false);
    }
  };

  const handleApproveRequest = async (id, returnShiftId) => {
    if (!returnShiftId) {
      setStatus("❌ Please select a shift to return when accepting.");
      return;
    }

    try {
      const response = await api.put(`/shift-exchanges/${id}/respond`, {
        status: "ACCEPTED",
        return_shift_id: parseInt(returnShiftId),
      });

      if (response.data.success) {
        setStatus("✅ Shift exchange request approved!");
        setSelectedReturnShift("");
        // Refresh data
        await fetchData();
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || "Failed to approve request";
      setStatus(`❌ ${errorMessage}`);
    }
  };

  const handleRejectRequest = async (id) => {
    try {
      const response = await api.put(`/shift-exchanges/${id}/respond`, {
        status: "REJECTED",
      });

      if (response.data.success) {
        setStatus("❌ Shift exchange request rejected.");
        // Refresh data
        await fetchData();
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || "Failed to reject request";
      setStatus(`❌ ${errorMessage}`);
    }
  };

  return (
    <div className="shiftx-shell">
      {/* header (matches schedule spacing) */}
      <div className="shiftx-head">
        <button className="back" onClick={() => window.history.back()} aria-label="Back">
          <ArrowLeft size={18} />
        </button>
        <h2>Shift Exchange</h2>
        <span className="ghost" />
      </div>

      {/* tabs */}
      <div className="shiftx-tabs">
        <button
          className={`tab ${activeTab === "send" ? "active" : ""}`}
          onClick={() => setActiveTab("send")}
        >
          Send Request
        </button>
        <button
          className={`tab ${activeTab === "received" ? "active" : ""}`}
          onClick={() => setActiveTab("received")}
        >
          Received Requests
        </button>
      </div>

      {/* SEND side (form + share + lists + sent) */}
      {activeTab === "send" && (
        <>
          <section className="card send-card">
            <h3>Shift Exchange Request</h3>

            {loading ? (
              <p>Loading shifts...</p>
            ) : (
              <form className="form" onSubmit={handleSendRequest}>
                <div className="field">
                  <label>Your Shift</label>
                  <select
                    value={selectedYourShift}
                    onChange={(e) => setSelectedYourShift(e.target.value)}
                    required
                    disabled={isSending || yourShifts.length === 0}
                  >
                    <option value="">Select your shift</option>
                    {yourShifts.map((s) => (
                      <option key={s.shift_id} value={s.shift_id}>
                        {s.date} • {s.time} • {s.location}
                      </option>
                    ))}
                  </select>
                  {yourShifts.length === 0 && (
                    <p style={{ color: "#999", fontSize: "0.9em", marginTop: "0.5em" }}>
                      No upcoming shifts available
                    </p>
                  )}
                </div>

                <div className="field">
                  <label>Reason</label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Reason for shift exchange…"
                    rows={3}
                    required
                    disabled={isSending}
                  />
                  <p style={{ color: "#999", fontSize: "0.85em", marginTop: "0.5em" }}>
                    This request will be broadcasted to all students in your location, campus, and schedule type.
                  </p>
                </div>

                <button type="submit" className="primary" disabled={isSending || !selectedYourShift || !message.trim()}>
                  {isSending ? "Sending…" : "SEND EXCHANGE REQUEST"}
                </button>
              </form>
            )}
          </section>


          {/* Sent Requests */}
          <section className="card sent-card">
            <h3>Sent Requests</h3>
            {loading ? (
              <div className="empty">Loading...</div>
            ) : sentRequests.length === 0 ? (
              <div className="empty">No sent requests yet.</div>
            ) : (
              <div className="stack">
                {sentRequests.map((req) => (
                  <article key={req.id} className={`req ${req.status.toLowerCase()}`}>
                    <div className="row between">
                      <div className="from">
                        <strong>Status:</strong> {req.status}
                      </div>
                      <span className={`badge ${req.status.toLowerCase()}`}>{req.status}</span>
                    </div>

                    <ul className="bullets">
                      <li><span>🗓️</span> <strong>Requested Shift Date:</strong> {req.their.date}</li>
                      <li><span>⏱️</span> <strong>Time:</strong> {req.their.time}</li>
                      <li><span>📍</span> <strong>Location:</strong> {req.their.location}</li>
                      {req.yours && (
                        <>
                          <li><span>🔁</span> <strong>Return Shift:</strong> {req.yours.date}</li>
                          <li><span>🕒</span> <strong>Return Time:</strong> {req.yours.time}</li>
                        </>
                      )}
                      {req.message ? <li><span>💬</span> <strong>Reason:</strong> {req.message}</li> : null}
                    </ul>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* RECEIVED tab */}
      {activeTab === "received" && (
        <section className="card recv-card">
          <h3>Received Requests</h3>

          {loading ? (
            <div className="empty">Loading...</div>
          ) : receivedRequests.length === 0 ? (
            <div className="empty">No received shift exchange requests.</div>
          ) : (
            <div className="stack">
              {receivedRequests.map((r) => (
                <article key={r.id} className={`req ${r.status.toLowerCase()}`}>
                  <div className="row between">
                    <div className="from">
                      <span className="muted">From:</span> <strong>{r.from}</strong>
                    </div>
                    <span className={`badge ${r.status.toLowerCase()}`}>{r.status}</span>
                  </div>

                  <div className="grid2">
                    <div>
                      <h4>Their Shift (Want to Exchange)</h4>
                      <div className="line"><Clock size={16} /> {r.theirShift.date}</div>
                      <div className="line"><Clock size={16} /> {r.theirShift.time}</div>
                      <div className="line"><MapPin size={16} /> {r.theirShift.location}</div>
                    </div>
                    <div>
                      <h4>Select Your Shift to Return</h4>
                      {r.status === "Pending" ? (
                        <select
                          value={r.selectedReturnShift || ""}
                          onChange={(e) => {
                            setReceivedRequests(prev => 
                              prev.map(req => 
                                req.id === r.id 
                                  ? { ...req, selectedReturnShift: e.target.value }
                                  : req
                              )
                            );
                          }}
                          style={{ width: "100%", padding: "0.5em", marginTop: "0.5em" }}
                        >
                          <option value="">Select your shift to return</option>
                          {yourShifts.map((s) => (
                            <option key={s.shift_id} value={s.shift_id}>
                              {s.date} • {s.time} • {s.location}
                            </option>
                          ))}
                        </select>
                      ) : r.yourShift ? (
                        <>
                          <div className="line"><Clock size={16} /> {r.yourShift.date}</div>
                          <div className="line"><Clock size={16} /> {r.yourShift.time}</div>
                          <div className="line"><MapPin size={16} /> {r.yourShift.location}</div>
                        </>
                      ) : (
                        <p className="muted">No shift selected</p>
                      )}
                    </div>
                  </div>

                  {r.message ? <p className="msg"><strong>Reason:</strong> {r.message}</p> : null}

                  {r.status === "Pending" && (
                    <div className="row gap">
                      <button 
                        className="btn approve" 
                        type="button" 
                        onClick={() => handleApproveRequest(r.id, r.selectedReturnShift)}
                        disabled={!r.selectedReturnShift}
                      >
                        APPROVE
                      </button>
                      <button className="btn reject" type="button" onClick={() => handleRejectRequest(r.id)}>
                        REJECT
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* status toast */}
      {status && (
        <div className={`toast ${status.startsWith("✅") ? "ok" : "err"}`}>{status}</div>
      )}
    </div>
  );
}