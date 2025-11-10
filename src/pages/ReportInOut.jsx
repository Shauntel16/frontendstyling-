// src/pages/ReportInOut.jsx
import React, { useState, useEffect } from "react";
import { CheckCircle, XCircle, Clock } from "lucide-react";
import "../styles/ReportInOut.scss";
import api from "../utils/api";

function ReportInOut() {
  const [todayShifts, setTodayShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [clockingIn, setClockingIn] = useState(false);
  const [clockingOut, setClockingOut] = useState(false);

  // Fetch today's shifts on component mount
  useEffect(() => {
    const fetchTodayShifts = async () => {
      setLoading(true);
      try {
        const response = await api.get("/attendances/today-shifts");
        if (response.data.success) {
          setTodayShifts(response.data.data || []);
        }
      } catch (err) {
        console.error("Error fetching today's shifts:", err);
        setStatus("❌ Failed to load today's shifts");
      } finally {
        setLoading(false);
      }
    };

    fetchTodayShifts();
  }, []);

  // Get current geolocation
  const getCurrentLocation = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation is not supported by your browser"));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => {
          reject(new Error("Failed to get location: " + error.message));
        }
      );
    });
  };

  const handleClockIn = async (shift) => {
    setClockingIn(true);
    setStatus("");

    try {
      // Get geolocation
      const location = await getCurrentLocation();

      const response = await api.post("/attendances/clock-in", {
        shift_id: shift.shift_id,
        location_id: shift.schedule.location.location_id,
        latitude: location.latitude,
        longitude: location.longitude,
      });

      if (response.data.success) {
        setStatus("✅ Clocked in successfully!");
        // Refresh today's shifts
        const refreshResponse = await api.get("/attendances/today-shifts");
        if (refreshResponse.data.success) {
          setTodayShifts(refreshResponse.data.data || []);
        }
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || "Failed to clock in";
      setStatus(`❌ ${errorMessage}`);
    } finally {
      setClockingIn(false);
    }
  };

  const handleClockOut = async (shift) => {
    setClockingOut(true);
    setStatus("");

    try {
      // Get geolocation
      const location = await getCurrentLocation();

      const response = await api.post("/attendances/clock-out", {
        shift_id: shift.shift_id,
        location_id: shift.schedule.location.location_id,
        latitude: location.latitude,
        longitude: location.longitude,
      });

      if (response.data.success) {
        setStatus("✅ Clocked out successfully!");
        // Refresh today's shifts
        const refreshResponse = await api.get("/attendances/today-shifts");
        if (refreshResponse.data.success) {
          setTodayShifts(refreshResponse.data.data || []);
        }
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || "Failed to clock out";
      setStatus(`❌ ${errorMessage}`);
    } finally {
      setClockingOut(false);
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="report-in-out-page">
      <h1>Report In/Out</h1>
      <p>Track your attendance and working hours</p>

      {loading ? (
        <div className="status-card">
          <p>Loading today's shifts...</p>
        </div>
      ) : todayShifts.length === 0 ? (
        <div className="status-card">
          <Clock size={48} className="clock-icon" />
          <h3>No Shifts Today</h3>
          <p>You don't have any shifts scheduled for today.</p>
        </div>
      ) : (
        <>
          {/* Today's Shifts */}
          <div className="shifts-list">
            <h2>Today's Shifts</h2>
            {todayShifts.map((shift) => {
              const canClockIn = !shift.attendance || !shift.attendance.check_in_time;
              const canClockOut = shift.attendance?.check_in_time && !shift.attendance?.check_out_time;
              const isClockedIn = shift.attendance?.check_in_time;
              const isClockedOut = shift.attendance?.check_out_time;

              return (
                <div key={shift.shift_id} className="shift-card">
                  <div className="shift-info">
                    <h3>{shift.schedule.location.name}</h3>
                    <p className="shift-time">
                      {formatTime(shift.start_time)} - {formatTime(shift.end_time)}
                    </p>
                    {isClockedIn && (
                      <p className="clock-status">
                        Clocked in: {formatTime(shift.attendance.check_in_time)}
                      </p>
                    )}
                    {isClockedOut && (
                      <p className="clock-status">
                        Clocked out: {formatTime(shift.attendance.check_out_time)}
                      </p>
                    )}
                  </div>
                  <div className="shift-actions">
                    {canClockIn && (
                      <button
                        className="report-in-btn"
                        onClick={() => handleClockIn(shift)}
                        disabled={clockingIn}
                      >
                        <CheckCircle size={20} color="white" /> Clock In
                      </button>
                    )}
                    {canClockOut && (
                      <button
                        className="report-out-btn"
                        onClick={() => handleClockOut(shift)}
                        disabled={clockingOut}
                      >
                        <XCircle size={20} color="white" /> Clock Out
                      </button>
                    )}
                    {isClockedOut && (
                      <span className="status-badge completed">Completed</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Status Message */}
      {status && (
        <p className={`status ${status.startsWith("✅") ? "success" : "error"}`}>
          {status}
        </p>
      )}
    </div>
  );
}

export default ReportInOut;
