import { useState, useEffect } from 'react';
import { leaveRequestService } from '../../services/leaveRequestService';
import '../../styles/Dashboard.css';

const AdminLeaveRequests = () => {
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadLeaveRequests();
  }, []);

  const loadLeaveRequests = async () => {
    setLoading(true);
    try {
      const response = await leaveRequestService.getAll();
      setLeaveRequests(response.data || []);
    } catch (error) {
      console.error('Error loading leave requests:', error);
      setLeaveRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveLeave = async (leave_id) => {
    try {
      await leaveRequestService.updateStatus(leave_id, 'APPROVED');
      loadLeaveRequests();
    } catch (error) {
      alert(error.response?.data?.message || 'Error approving leave');
    }
  };

  const handleDeclineLeave = async (leave_id) => {
    try {
      await leaveRequestService.updateStatus(leave_id, 'DECLINED');
      loadLeaveRequests();
    } catch (error) {
      alert(error.response?.data?.message || 'Error declining leave');
    }
  };

  const handleDownloadProof = async (leave_id) => {
    try {
      await leaveRequestService.downloadProof(leave_id);
    } catch (error) {
      alert(error.response?.data?.message || 'Error downloading proof');
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="dashboard-content">
      <h2>All Leave Requests</h2>
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Type</th>
              <th>Start Date</th>
              <th>End Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {leaveRequests.map((leave) => (
              <tr key={leave.leave_id}>
                <td>{leave.studentAssistant?.name || 'N/A'}</td>
                <td>{leave.leave_type}</td>
                <td>{new Date(leave.start_Date).toLocaleDateString()}</td>
                <td>{new Date(leave.end_date).toLocaleDateString()}</td>
                <td>
                  <span className={`status-badge ${leave.isGranted?.toLowerCase()}`}>
                    {leave.isGranted}
                  </span>
                </td>
                <td>
                  {leave.proof_file_name && (
                    <button
                      className="btn-download"
                      onClick={() => handleDownloadProof(leave.leave_id)}
                      title="Download Proof"
                    >
                      Download Proof
                    </button>
                  )}
                  {leave.isGranted === 'PENDING' && (
                    <>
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
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminLeaveRequests;

