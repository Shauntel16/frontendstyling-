import React, { useState, useEffect } from "react";
import "../styles/ViewSchedule.scss";
import api from "../utils/api";

const ViewSchedule = () => {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLocation, setSelectedLocation] = useState("");
  const [locations, setLocations] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    fetchLocations();
    fetchSchedules();
  }, [selectedLocation, selectedMonth, selectedYear]);

  const fetchLocations = async () => {
    try {
      const response = await api.get("/location/");
      if (response.data.success) {
        setLocations(response.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching locations:", err);
    }
  };

  const fetchSchedules = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedLocation) params.location_id = selectedLocation;
      
      const response = await api.get("/schedules/", { params });
      if (response.data.success) {
        // Filter schedules by month/year
        const filtered = (response.data.data || []).filter(schedule => {
          const scheduleDate = new Date(schedule.month_start);
          return scheduleDate.getMonth() + 1 === parseInt(selectedMonth) &&
                 scheduleDate.getFullYear() === parseInt(selectedYear);
        });
        setSchedules(filtered);
      }
    } catch (err) {
      console.error("Error fetching schedules:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };


  return (
    <div className="view-schedule">
      <h1>Student Assistants' Schedules</h1>

      {/* Filters */}
      <div style={{ marginBottom: "2em", display: "flex", gap: "1em", alignItems: "center" }}>
        <div>
          <label>Location: </label>
          <select
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
            style={{ padding: "0.5em", marginLeft: "0.5em" }}
          >
            <option value="">All Locations</option>
            {locations.map((loc) => (
              <option key={loc.location_id} value={loc.location_id}>
                {loc.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>Month: </label>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            style={{ padding: "0.5em", marginLeft: "0.5em" }}
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
              <option key={month} value={month}>
                {new Date(2000, month - 1).toLocaleString("default", { month: "long" })}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>Year: </label>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            style={{ padding: "0.5em", marginLeft: "0.5em" }}
          >
            {Array.from({ length: 3 }, (_, i) => new Date().getFullYear() - 1 + i).map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Schedules List */}
      {loading ? (
        <p>Loading schedules...</p>
      ) : schedules.length === 0 ? (
        <p>No schedules found for the selected criteria.</p>
      ) : (
        <div className="all-timetables-view">
          <div className="timetable-list">
            {schedules.map((schedule) => (
              <div key={schedule.sched_id} className="assistant-timetable-card">
                <h3>
                  {schedule.studentAssistant?.name || "Unknown"}'s Schedule
                  <span style={{ fontSize: "0.8em", fontWeight: "normal", marginLeft: "1em" }}>
                    ({schedule.location?.name || "Unknown Location"})
                  </span>
                </h3>
                <p style={{ fontSize: "0.9em", color: "#666", marginBottom: "1em" }}>
                  {schedule.studentAssistant?.user?.email || "Unknown email"} | 
                  Schedule Type: {schedule.schedule_type || "Unknown"}
                </p>
                <div className="timetable-grid">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Start Time</th>
                        <th>End Time</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {schedule.shifts && schedule.shifts.length > 0 ? (
                        schedule.shifts.map((shift) => (
                          <tr key={shift.shift_id}>
                            <td>{formatDate(shift.shift_date)}</td>
                            <td>{formatTime(shift.start_time)}</td>
                            <td>{formatTime(shift.end_time)}</td>
                            <td>
                              <span className={`status-badge ${shift.shift_Status?.toLowerCase()}`}>
                                {shift.shift_Status}
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="4" style={{ textAlign: "center" }}>
                            No shifts scheduled
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ViewSchedule;
