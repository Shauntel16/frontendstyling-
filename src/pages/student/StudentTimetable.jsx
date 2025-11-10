import { useState } from 'react';
import { studentAssistantService } from '../../services/studentAssistantService';
import '../../styles/Dashboard.css';

const StudentTimetable = () => {
  const [timetableFile, setTimetableFile] = useState(null);
  const [uploadingTimetable, setUploadingTimetable] = useState(false);

  const handleUploadTimetable = async (e) => {
    e.preventDefault();
    if (!timetableFile) {
      alert('Please select a timetable file');
      return;
    }
    
    setUploadingTimetable(true);
    try {
      const response = await studentAssistantService.uploadTimetable(timetableFile);
      alert('Timetable uploaded successfully!');
      setTimetableFile(null);
      // Reset file input
      const fileInput = document.getElementById('timetable-file');
      if (fileInput) fileInput.value = '';
    } catch (error) {
      alert(error.response?.data?.message || 'Error uploading timetable');
    } finally {
      setUploadingTimetable(false);
    }
  };

  return (
    <div className="dashboard-content">
      <div className="section-header">
        <h2>Upload Class Timetable</h2>
      </div>
      <div className="section">
        <p className="info-text">Upload your class timetable to help with schedule generation. The admin can use this when creating your monthly schedule.</p>
        <form onSubmit={handleUploadTimetable} className="timetable-form">
          <div className="form-group">
            <label>Select Timetable File:</label>
            <input
              id="timetable-file"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              onChange={(e) => setTimetableFile(e.target.files[0])}
              required
            />
            <small>Accepted formats: PDF, JPG, PNG, DOC, DOCX</small>
          </div>
          <button type="submit" className="btn-submit" disabled={uploadingTimetable}>
            {uploadingTimetable ? 'Uploading...' : 'Upload Timetable'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default StudentTimetable;

