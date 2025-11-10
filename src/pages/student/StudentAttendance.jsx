import { useState, useEffect } from 'react';
import { attendanceService } from '../../services/attendanceService';
import '../../styles/Dashboard.css';

const StudentAttendance = () => {
  const [attendance, setAttendance] = useState([]);
  const [totalHoursWorked, setTotalHoursWorked] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAttendance();
  }, []);

  const loadAttendance = async () => {
    setLoading(true);
    try {
      const attendanceRes = await attendanceService.getMyAttendance().catch(() => ({ data: [] }));
      const attendanceData = attendanceRes.data?.attendances || attendanceRes.data?.data?.attendances || attendanceRes.data || [];
      setAttendance(Array.isArray(attendanceData) ? attendanceData : []);
      setTotalHoursWorked(attendanceRes.data?.total_hours_worked || attendanceRes.data?.data?.total_hours_worked || 0);
    } catch (error) {
      console.error('Error loading attendance:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="dashboard-content">
      <div className="section-header">
        <div>
          <h2>My Attendance Records</h2>
          {totalHoursWorked > 0 && (
            <p className="total-hours">Total Hours Worked: <strong>{totalHoursWorked.toFixed(2)} hours</strong></p>
          )}
        </div>
      </div>
      {attendance.length === 0 ? (
        <p>No attendance records found. Start by clocking in for your shift.</p>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Location</th>
                <th>Check In</th>
                <th>Check Out</th>
                <th>Hours Worked</th>
              </tr>
            </thead>
            <tbody>
              {attendance.map((att) => (
                <tr key={att.attendance_id}>
                  <td>{new Date(att.work_date).toLocaleDateString('en-US', {
                    weekday: 'short',
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}</td>
                  <td>{att.location?.name || 'N/A'}</td>
                  <td>
                    {att.check_in_time
                      ? new Date(att.check_in_time).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'Not clocked in'}
                  </td>
                  <td>
                    {att.check_out_time
                      ? new Date(att.check_out_time).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'Not clocked out'}
                  </td>
                  <td>{parseFloat(att.hours_worked || 0).toFixed(2)} hours</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default StudentAttendance;

