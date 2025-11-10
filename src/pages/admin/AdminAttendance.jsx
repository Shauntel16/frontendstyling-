import { useState, useEffect } from 'react';
import { attendanceService } from '../../services/attendanceService';
import '../../styles/Dashboard.css';

const AdminAttendance = () => {
  const [attendances, setAttendances] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAttendance();
  }, []);

  const loadAttendance = async () => {
    setLoading(true);
    try {
      const response = await attendanceService.getAll();
      setAttendances(response.data?.attendances || response.data || []);
    } catch (error) {
      console.error('Error loading attendance:', error);
      setAttendances([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="dashboard-content">
      <h2>Attendance Records</h2>
      {attendances.length === 0 ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>
          <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>No attendance records found</p>
          <p style={{ fontSize: '0.9rem' }}>Attendance records will appear here once student assistants clock in/out.</p>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Date</th>
                <th>Check In</th>
                <th>Check Out</th>
                <th>Hours Worked</th>
              </tr>
            </thead>
            <tbody>
              {attendances.slice(0, 20).map((attendance) => (
                <tr key={attendance.attendance_id}>
                  <td>{attendance.studentAssistant?.name || 'N/A'}</td>
                  <td>{new Date(attendance.work_date).toLocaleDateString()}</td>
                  <td>
                    {attendance.check_in_time
                      ? new Date(attendance.check_in_time).toLocaleTimeString()
                      : 'Not clocked in'}
                  </td>
                  <td>
                    {attendance.check_out_time
                      ? new Date(attendance.check_out_time).toLocaleTimeString()
                      : 'Not clocked out'}
                  </td>
                  <td>{parseFloat(attendance.hours_worked || 0).toFixed(2)} hours</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminAttendance;

