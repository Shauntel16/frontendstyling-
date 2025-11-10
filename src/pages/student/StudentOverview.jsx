import { useState, useEffect } from 'react';
import { scheduleService } from '../../services/scheduleService';
import { attendanceService } from '../../services/attendanceService';
import { leaveRequestService } from '../../services/leaveRequestService';
import { shiftExchangeService } from '../../services/shiftExchangeService';
import '../../styles/Dashboard.css';

const StudentOverview = ({ user, studentLocationId, setStudentLocationId }) => {
  const [schedule, setSchedule] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [pendingExchanges, setPendingExchanges] = useState([]);
  const [totalHoursWorked, setTotalHoursWorked] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadOverview();
    const refreshInterval = setInterval(() => {
      loadOverview();
    }, 30000);
    return () => clearInterval(refreshInterval);
  }, []);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const now = new Date();
      const [scheduleRes, attendanceRes, leavesRes, pendingRes] = await Promise.all([
        scheduleService
          .getMySchedule(now.getMonth() + 1, now.getFullYear())
          .catch(() => ({ data: null })),
        attendanceService.getMyAttendance().catch(() => ({ data: [] })),
        leaveRequestService.getMyRequests().catch(() => ({ data: [] })),
        shiftExchangeService.getPending().catch(() => ({ data: [] })),
      ]);

      setSchedule(scheduleRes.data);
      
      // Extract location_id from schedule if available
      if (scheduleRes.data?.location?.location_id) {
        setStudentLocationId(scheduleRes.data.location.location_id);
      } else if (scheduleRes.data?.loc_id) {
        setStudentLocationId(scheduleRes.data.loc_id);
      }
      
      // Attendance response format: { attendances: [...], total_hours_worked: ... }
      const attendanceData = attendanceRes.data?.attendances || attendanceRes.data?.data?.attendances || attendanceRes.data || [];
      setAttendance(Array.isArray(attendanceData) ? attendanceData : []);
      setTotalHoursWorked(attendanceRes.data?.total_hours_worked || attendanceRes.data?.data?.total_hours_worked || 0);
      setLeaveRequests(leavesRes.data || []);
      setPendingExchanges((pendingRes.data?.data || pendingRes.data || []));
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="dashboard-content">
      <h2 style={{ marginBottom: '20px', fontSize: '24px', fontWeight: 600, color: '#1f2937' }}>
        Welcome back, {user?.name || 'Student Assistant'}
      </h2>
      <div className="stats-grid">
        <div className="stat-card">
          <h3 style={{ fontWeight: 'bold' }}>{attendance.length}</h3>
          <p>Attendance Records</p>
        </div>
        <div className="stat-card">
          <h3 style={{ fontWeight: 'bold' }}>{totalHoursWorked.toFixed(2)}</h3>
          <p>Total Hours Worked</p>
        </div>
        <div className="stat-card">
          <h3 style={{ fontWeight: 'bold' }}>{leaveRequests.length}</h3>
          <p>Leave Requests</p>
        </div>
        <div className="stat-card">
          <h3 style={{ fontWeight: 'bold' }}>{pendingExchanges.length}</h3>
          <p>Pending Exchanges</p>
        </div>
      </div>

      <div className="section">
        <h2>Quick Info</h2>
        <div style={{ padding: '1rem', background: '#f9f9f9', borderRadius: '6px', fontSize: '0.875rem' }}>
          <p><strong>ℹ️ Clock In/Out:</strong> Navigate to the <strong>Schedule</strong> tab to clock in/out for your shifts. Each shift has its own clock in/out buttons.</p>
        </div>
      </div>

      {schedule && (
        <div className="section">
          <h2>My Schedule</h2>
          <div className="schedule-calendar">
            {schedule.shifts?.slice(0, 7).map((shift) => {
              // Find accepted shift exchanges related to this shift in overview
              const exchangeAsRequester = schedule.acceptedExchanges?.find(
                (ex) => ex.shifts?.shift_id === shift.shift_id && ex.requester_id === user?.id
              );
              const receivedExchange = schedule.acceptedExchanges?.find(
                (ex) => ex.return_shift?.shift_id === shift.shift_id && ex.requester_id === user?.id
              );
              const exchangeAsAccepter = schedule.acceptedExchanges?.find(
                (ex) => ex.return_shift?.shift_id === shift.shift_id && ex.accepter_id === user?.id
              );
              
              return (
                <div key={shift.shift_id} className="shift-card">
                  <div className="shift-date">
                    {new Date(shift.shift_date).toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </div>
                  <div className="shift-time">
                    {new Date(shift.start_time).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    -{' '}
                    {new Date(shift.end_time).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                  {shift.is_holiday && (
                    <span className="badge holiday">Holiday</span>
                  )}
                  {shift.is_library_closure && (
                    <span className="badge closure">Closure</span>
                  )}
                  {exchangeAsRequester && exchangeAsRequester.accepter && (
                    <div style={{ fontSize: '0.75rem', color: '#2e7d32', marginTop: '0.25rem' }}>
                      ↻ Exchanged with {exchangeAsRequester.accepter.name}
                    </div>
                  )}
                  {receivedExchange && receivedExchange.accepter && (
                    <div style={{ fontSize: '0.75rem', color: '#1565c0', marginTop: '0.25rem' }}>
                      ↻ Received from exchange
                    </div>
                  )}
                  {exchangeAsAccepter && exchangeAsAccepter.requester && (
                    <div style={{ fontSize: '0.75rem', color: '#e65100', marginTop: '0.25rem' }}>
                      ↻ Accepted from {exchangeAsAccepter.requester.name}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentOverview;

