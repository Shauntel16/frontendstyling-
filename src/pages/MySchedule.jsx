// src/pages/MySchedule.jsx
import React, { useMemo, useRef, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/MySchedule.scss";
import api from "../utils/api";

const pad = (n) => (n < 10 ? `0${n}` : `${n}`);
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function to12h(dateString) {
  const date = new Date(dateString);
  const h = date.getHours();
  const m = date.getMinutes();
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = ((h + 11) % 12) + 1;
  return `${h12}:${pad(m)} ${suffix}`;
}

const MySchedule = () => {
  const today = new Date();
  const [monthCursor, setMonthCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedISO, setSelectedISO] = useState(toISO(today));
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const itemRefs = useRef({});

  const year = monthCursor.getFullYear();
  const month = monthCursor.getMonth() + 1; // 1-12 for API

  // Fetch schedule data when month changes
  useEffect(() => {
    const fetchSchedule = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await api.get("/schedules/my-schedule", {
          params: { month, year },
        });

        if (response.data.success && response.data.data) {
          // Transform backend shifts to frontend format
          const transformedShifts = (response.data.data.shifts || []).map((shift) => {
            const shiftDate = new Date(shift.shift_date);
            const startTime = new Date(shift.start_time);
            const endTime = new Date(shift.end_time);
            
            return {
              id: shift.shift_id,
              date: toISO(shiftDate),
              start: `${pad(startTime.getHours())}:${pad(startTime.getMinutes())}`,
              end: `${pad(endTime.getHours())}:${pad(endTime.getMinutes())}`,
              startTime: shift.start_time,
              endTime: shift.end_time,
              location: shift.schedule?.location?.name || "Unknown Location",
              shift_id: shift.shift_id,
              is_holiday: shift.is_holiday,
              is_library_closure: shift.is_library_closure,
              attendance: shift.attendance,
            };
          });
          
          setShifts(transformedShifts);
        } else {
          setShifts([]);
        }
      } catch (err) {
        console.error("Error fetching schedule:", err);
        setError(err.response?.data?.message || "Failed to load schedule");
        setShifts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchSchedule();
  }, [month, year]);

  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month, 0);
  const daysInMonth = monthEnd.getDate();
  const firstWeekday = monthStart.getDay();

  const gridDates = useMemo(() => {
    const cells = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month - 1, d));
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [firstWeekday, daysInMonth, year, month]);

  const eventsByDay = useMemo(() => {
    const map = new Map();
    shifts.forEach((s) => {
      if (!map.has(s.date)) map.set(s.date, []);
      map.get(s.date).push(s);
    });
    return map;
  }, [shifts]);

  const monthLabel = `${monthCursor.toLocaleString("default", { month: "long" })} ${year}`;

  const monthShifts = useMemo(
    () =>
      shifts
        .filter((s) => {
          const [yy, mm] = s.date.split("-").map(Number);
          return yy === year && mm === month;
        })
        .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start)),
    [shifts, year, month]
  );

  const goPrev = () => setMonthCursor(new Date(year, month - 2, 1));
  const goNext = () => setMonthCursor(new Date(year, month, 1));

  useEffect(() => {
    const el = itemRefs.current[selectedISO];
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [selectedISO, monthShifts.length]);

  const goToWeeklyReport = () => {
    navigate("/weekly-schedule");
  };

  return (
    <div className="ms-container">
      <main className="ms-content">
        <div className="schedule-page">
          {/* Page header */}
          <div className="page-head">
            <button className="back" onClick={() => navigate(-1)} aria-label="Back">‹</button>
            <h2>My Schedule</h2> {/* ✅ Updated heading */}
            <span className="ghost" />
          </div>

          {/* Calendar */}
          <div className="calendar-card">
            <div className="month-row">
              <button className="nav" onClick={goPrev} aria-label="Previous month">‹</button>
              <div className="month-title">{monthLabel}</div>
              <button className="nav" onClick={goNext} aria-label="Next month">›</button>
            </div>

            <div className="weekdays">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} className="w">{d}</div>
              ))}
            </div>

            <div className="grid">
              {gridDates.map((dateObj, i) => {
                if (!dateObj) return <div key={`b-${i}`} className="cell blank" />;
                const iso = toISO(dateObj);
                const inThisMonth = dateObj.getMonth() === month;
                const isSelected = iso === selectedISO;
                const isToday = iso === toISO(today);
                const hasEvents = eventsByDay.has(iso);

                return (
                  <button
                    key={iso}
                    className={[
                      "cell",
                      inThisMonth ? "" : "muted",
                      isSelected ? "selected" : "",
                      isToday ? "today" : "",
                    ].join(" ").trim()}
                    onClick={() => setSelectedISO(iso)}
                    aria-label={`Day ${dateObj.getDate()}`}
                  >
                    <span className="num">{dateObj.getDate()}</span>
                    {hasEvents && <span className="dot" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* List */}
          <div className="list-card" id="month-list">
            <h3>All Shifts This Month</h3>

            {loading ? (
              <div className="empty">Loading schedule...</div>
            ) : error ? (
              <div className="empty" style={{ color: "#e74c3c" }}>{error}</div>
            ) : monthShifts.length === 0 ? (
              <div className="empty">No shifts scheduled this month.</div>
            ) : (
              <ul className="shift-list">
                {monthShifts.map((s) => (
                  <li
                    key={s.id}
                    id={s.date}
                    ref={(el) => { if (el) itemRefs.current[s.date] = el; }}
                    className={s.date === selectedISO ? "is-selected" : ""}
                  >
                    <div className="date">
                      {new Date(s.date).toLocaleDateString(undefined, {
                        weekday: "short", month: "short", day: "numeric"
                      })}
                    </div>
                    <div className="meta">
                      <div className="time">🕑 {to12h(s.startTime)} — {to12h(s.endTime)}</div>
                      <div className="where">📍 {s.location}</div>
                      {s.is_holiday && <div className="badge" style={{ color: "#f39c12" }}>Holiday</div>}
                      {s.is_library_closure && <div className="badge" style={{ color: "#e74c3c" }}>Library Closed</div>}
                      {s.attendance && <div className="badge" style={{ color: "#27ae60" }}>Attended</div>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Weekly Schedule Button */}
          <div className="weekly-schedule-container">
            <button onClick={goToWeeklyReport} type="button" aria-label="Go to Weekly Schedule">
              Weekly Schedule
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default MySchedule;
