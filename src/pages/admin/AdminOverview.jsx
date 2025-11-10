import { useState, useEffect } from 'react';
import { studentAssistantService } from '../../services/studentAssistantService';
import { attendanceService } from '../../services/attendanceService';
import { leaveRequestService } from '../../services/leaveRequestService';
import { shiftExchangeService } from '../../services/shiftExchangeService';
import { reportService } from '../../services/reportService';
import '../../styles/Dashboard.css';

const AdminOverview = () => {
  const [students, setStudents] = useState([]);
  const [attendances, setAttendances] = useState([]);
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [shiftExchanges, setShiftExchanges] = useState([]);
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
      const [studentsRes, attendancesRes, pendingRes, exchangesRes] = await Promise.all([
        studentAssistantService.getAll().catch(() => ({ data: [] })),
        attendanceService.getAll().catch(() => ({ data: [] })),
        leaveRequestService.getPending().catch(() => ({ data: [] })),
        shiftExchangeService.getAll().catch(() => ({ data: [] })),
      ]);

      setStudents(studentsRes.data || []);
      setAttendances(attendancesRes.data?.attendances || attendancesRes.data || []);
      setPendingLeaves(pendingRes.data || []);
      setShiftExchanges(exchangesRes.data || []);
    } catch (error) {
      console.error('Error loading overview data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveLeave = async (leave_id) => {
    try {
      await leaveRequestService.updateStatus(leave_id, 'APPROVED');
      loadOverview();
    } catch (error) {
      alert(error.response?.data?.message || 'Error approving leave');
    }
  };

  const handleDeclineLeave = async (leave_id) => {
    try {
      await leaveRequestService.updateStatus(leave_id, 'DECLINED');
      loadOverview();
    } catch (error) {
      alert(error.response?.data?.message || 'Error declining leave');
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="dashboard-content">
      <h2 style={{ marginBottom: '20px', fontSize: '24px', fontWeight: 600, color: '#1f2937' }}>
        Welcome back, Administrator
      </h2>
      <div className="stats-grid">
        <div className="stat-card">
          <h3>{students.length}</h3>
          <p>Student Assistants</p>
        </div>
        <div className="stat-card">
          <h3>{attendances.length}</h3>
          <p>Attendance Records</p>
        </div>
        <div className="stat-card">
          <h3>{pendingLeaves.length}</h3>
          <p>Pending Leave Requests</p>
        </div>
        <div className="stat-card">
          <h3>{shiftExchanges.length}</h3>
          <p>Shift Exchanges</p>
        </div>
      </div>

      <div className="section">
        <h2>Pending Leave Requests</h2>
        {pendingLeaves.length === 0 ? (
          <p>No pending leave requests</p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Type</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Reason</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingLeaves.map((leave) => (
                  <tr key={leave.leave_id}>
                    <td>{leave.studentAssistant?.name || 'N/A'}</td>
                    <td>{leave.leave_type}</td>
                    <td>{new Date(leave.start_Date).toLocaleDateString()}</td>
                    <td>{new Date(leave.end_date).toLocaleDateString()}</td>
                    <td>{leave.reason}</td>
                    <td>
                      <button
                        className="btn-approve"
                        onClick={() => handleApproveLeave(leave.leave_id)}
                      >
                        Approve
                      </button>
                      <button
                        className="btn-decline"
                        onClick={() => handleDeclineLeave(leave.leave_id)}
                      >
                        Decline
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminOverview;

