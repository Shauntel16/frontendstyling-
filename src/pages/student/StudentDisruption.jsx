import { useState } from 'react';
import { reportService } from '../../services/reportService';
import '../../styles/Dashboard.css';

const StudentDisruption = () => {
  const [disruptionForm, setDisruptionForm] = useState({
    reason: '',
    closure_date: '',
    closure_type: 'OTHER',
  });

  const handleReportDisruption = async (e) => {
    e.preventDefault();
    if (!disruptionForm.reason || !disruptionForm.closure_date) {
      alert('Please provide a reason and date');
      return;
    }
    
    try {
      const reportData = {
        reason: disruptionForm.reason,
        closure_date: disruptionForm.closure_date,
        closure_type: disruptionForm.closure_type,
      };
      
      const response = await reportService.reportDisruption(reportData);
      
      alert('Disruption reported successfully! Admin will review and log it for the appropriate location(s).');
      setDisruptionForm({
        reason: '',
        closure_date: '',
        closure_type: 'OTHER',
      });
    } catch (error) {
      alert(error.response?.data?.message || 'Error reporting disruption');
    }
  };

  return (
    <div className="dashboard-content">
      <div className="section-header">
        <h2>Report Library Disruption/Closure</h2>
      </div>
      <div className="section">
        <p className="info-text">Report any disruptions or closures that may affect the library operations. The admin will review your report and log it into the system for the appropriate location(s).</p>
        <form onSubmit={handleReportDisruption} className="disruption-form">
          <div className="form-group">
            <label>Disruption Type:</label>
            <select
              value={disruptionForm.closure_type}
              onChange={(e) =>
                setDisruptionForm({ ...disruptionForm, closure_type: e.target.value })
              }
              required
            >
              <option value="OTHER">Other</option>
              <option value="MAINTENANCE">Maintenance</option>
              <option value="INSTITUTIONAL_STRIKE">Institutional Strike</option>
              <option value="FULL_CLOSURE">Full Closure</option>
            </select>
          </div>
          <div className="form-group">
            <label>Date of Disruption:</label>
            <input
              type="date"
              value={disruptionForm.closure_date}
              onChange={(e) =>
                setDisruptionForm({ ...disruptionForm, closure_date: e.target.value })
              }
              required
            />
          </div>
          <div className="form-group">
            <label>Reason/Description:</label>
            <textarea
              value={disruptionForm.reason}
              onChange={(e) =>
                setDisruptionForm({ ...disruptionForm, reason: e.target.value })
              }
              required
              rows="4"
              placeholder="Describe the disruption or closure..."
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
            <strong>ℹ️ Note:</strong> You are only notifying the admin. The admin will determine which location(s) (iCenter, Circular 2, or both) are affected and log it into the system accordingly.
          </div>
          <button type="submit" className="btn-submit">Notify Admin of Disruption</button>
        </form>
      </div>
    </div>
  );
};

export default StudentDisruption;

