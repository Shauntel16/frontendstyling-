import { useState, useEffect } from 'react';
import { leaveRequestService } from '../../services/leaveRequestService';
import '../../styles/Dashboard.css';

const StudentLeaveRequests = () => {
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [leaveForm, setLeaveForm] = useState({
    leave_type: 'SICK',
    start_Date: '',
    end_date: '',
    reason: '',
  });
  const [uploadingProof, setUploadingProof] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadLeaveRequests();
  }, []);

  const loadLeaveRequests = async () => {
    setLoading(true);
    try {
      const leavesRes = await leaveRequestService.getMyRequests().catch(() => ({ data: [] }));
      setLeaveRequests(leavesRes.data || []);
    } catch (error) {
      console.error('Error loading leave requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitLeave = async (e) => {
    e.preventDefault();
    try {
      const response = await leaveRequestService.create(leaveForm, null);
      alert('Leave request submitted successfully! You can upload proof later if needed.');
      setLeaveForm({
        leave_type: 'SICK',
        start_Date: '',
        end_date: '',
        reason: '',
      });
      loadLeaveRequests();
    } catch (error) {
      alert(error.response?.data?.message || 'Error submitting leave request');
    }
  };

  const handleUploadProof = async (leave_id, file) => {
    if (!file) return;

    setUploadingProof(prev => ({ ...prev, [leave_id]: true }));
    try {
      const response = await leaveRequestService.uploadProof(leave_id, file);
      alert('Proof uploaded successfully!');
      loadLeaveRequests();
    } catch (error) {
      console.error('Error uploading proof:', error);
      alert(error.response?.data?.message || 'Failed to upload proof. Please try again.');
    } finally {
      setUploadingProof(prev => ({ ...prev, [leave_id]: false }));
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="dashboard-content">
      <div className="section-header">
        <h2>Leave Requests</h2>
      </div>
      
      <div className="section">
        <h3>Request Leave</h3>
        <form onSubmit={handleSubmitLeave} className="leave-form">
          <div className="form-group">
            <label>Leave Type:</label>
            <select
              value={leaveForm.leave_type}
              onChange={(e) =>
                setLeaveForm({ ...leaveForm, leave_type: e.target.value })
              }
              required
            >
              <option value="SICK">Sick Leave</option>
              <option value="DAY_OFF">Day Off</option>
              <option value="FAMILY_RESPONSIBILITY">Family Responsibility</option>
              <option value="MATERNITY_LEAVE">Maternity Leave</option>
            </select>
          </div>
          <div className="form-group">
            <label>Start Date:</label>
            <input
              type="date"
              value={leaveForm.start_Date}
              onChange={(e) =>
                setLeaveForm({ ...leaveForm, start_Date: e.target.value })
              }
              required
            />
          </div>
          <div className="form-group">
            <label>End Date:</label>
            <input
              type="date"
              value={leaveForm.end_date}
              onChange={(e) =>
                setLeaveForm({ ...leaveForm, end_date: e.target.value })
              }
              required
            />
          </div>
          <div className="form-group">
            <label>Reason:</label>
            <textarea
              value={leaveForm.reason}
              onChange={(e) =>
                setLeaveForm({ ...leaveForm, reason: e.target.value })
              }
              required
              rows="4"
            />
          </div>
          <div style={{ 
            padding: '0.75rem', 
            backgroundColor: '#f0f7ff', 
            border: '1px solid #b3d9ff', 
            borderRadius: '4px', 
            fontSize: '0.875rem',
            color: '#0066cc',
            marginBottom: '1rem'
          }}>
            <strong>ℹ️ Note:</strong> You can upload proof later if your request is approved or still pending. Declined requests cannot have proof uploaded.
          </div>
          <button type="submit" className="btn-submit">Submit Leave Request</button>
        </form>
      </div>

      <div className="section">
        <h3>My Leave Requests</h3>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Type</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Status</th>
                <th>Proof</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {leaveRequests.map((leave) => {
                const canUploadProof = (leave.isGranted === 'PENDING' || leave.isGranted === 'APPROVED') && !leave.proof_file_name;
                const isDeclined = leave.isGranted === 'DECLINED';
                const isUploading = uploadingProof[leave.leave_id];
                
                return (
                  <tr key={leave.leave_id}>
                    <td>{leave.leave_type}</td>
                    <td>{new Date(leave.start_Date).toLocaleDateString()}</td>
                    <td>{new Date(leave.end_date).toLocaleDateString()}</td>
                    <td>
                      <span className={`status-badge ${leave.isGranted?.toLowerCase()}`}>
                        {leave.isGranted}
                      </span>
                    </td>
                    <td>
                      {leave.proof_file_name ? (
                        <span className="proof-uploaded">✓ {leave.proof_file_name}</span>
                      ) : (
                        <span className="no-proof">No proof</span>
                      )}
                    </td>
                    <td>
                      {canUploadProof && !isDeclined && (
                        <div className="upload-proof-section">
                          <input
                            type="file"
                            id={`proof-${leave.leave_id}`}
                            accept="image/*,application/pdf"
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              if (e.target.files[0]) {
                                handleUploadProof(leave.leave_id, e.target.files[0]);
                              }
                            }}
                            disabled={isUploading}
                          />
                          <label htmlFor={`proof-${leave.leave_id}`} className="btn-upload">
                            {isUploading ? 'Uploading...' : 'Upload Proof'}
                          </label>
                          <span style={{ fontSize: '0.8125rem', color: '#666', display: 'block', marginTop: '0.25rem' }}>
                            (PENDING or APPROVED only)
                          </span>
                        </div>
                      )}
                      {isDeclined && (
                        <span style={{ color: '#999', fontSize: '0.8125rem' }}>
                          Cannot upload (declined)
                        </span>
                      )}
                      {leave.proof_file_name && (
                        <>
                          <button
                            className="btn-download"
                            onClick={() => leaveRequestService.downloadProof(leave.leave_id)}
                            style={{ marginTop: '0.5rem', display: 'block' }}
                          >
                            Download Proof
                          </button>
                          {canUploadProof && !isDeclined && (
                            <div className="upload-proof-section" style={{ marginTop: '0.5rem' }}>
                              <input
                                type="file"
                                id={`proof-replace-${leave.leave_id}`}
                                accept="image/*,application/pdf"
                                style={{ display: 'none' }}
                                onChange={(e) => {
                                  if (e.target.files[0]) {
                                    handleUploadProof(leave.leave_id, e.target.files[0]);
                                  }
                                }}
                                disabled={isUploading}
                              />
                              <label htmlFor={`proof-replace-${leave.leave_id}`} className="btn-upload" style={{ fontSize: '0.8125rem' }}>
                                Replace Proof
                              </label>
                            </div>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default StudentLeaveRequests;

