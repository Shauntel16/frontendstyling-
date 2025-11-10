import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { studentAssistantService } from '../services/studentAssistantService';
import { attendanceService } from '../services/attendanceService';
import { leaveRequestService } from '../services/leaveRequestService';
import { shiftExchangeService } from '../services/shiftExchangeService';
import { reportService } from '../services/reportService';
import { locationService } from '../services/locationService';
import { scheduleService } from '../services/scheduleService';
import { shiftService } from '../services/shiftService';
import { exportToPDF, exportToWord, exportToCSV } from '../utils/exportUtils';
import '../styles/Dashboard.css';
import '../styles/AdminDashboard.scss';
import '../styles/ReportSection.scss';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [user, setUser] = useState(null);
  
  // Data states
  const [students, setStudents] = useState([]);
  const [attendances, setAttendances] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [shiftExchanges, setShiftExchanges] = useState([]);
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportParams, setReportParams] = useState({
    location_id: 9, // Default to iCenter (ID: 9)
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
  });
  
  // Student management states
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newStudent, setNewStudent] = useState({
    name: '',
    email: '',
    phone: '',
    location_id: 9, // Default to iCenter (ID: 9)
    schedule_type: 'WEEKDAY',
  });
  const [locations, setLocations] = useState([]);
  const [createLoading, setCreateLoading] = useState(false);
  
  // Student leave requests view
  const [selectedStudentLeaves, setSelectedStudentLeaves] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  
  // Schedules state
  const [schedules, setSchedules] = useState([]);
  const [schedulesLoading, setSchedulesLoading] = useState(false);
  const [scheduleFilter, setScheduleFilter] = useState({
    location_id: null, // null = all locations
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
  });
  
  // Clash detection state
  const [clashes, setClashes] = useState([]);
  const [clashesLoading, setClashesLoading] = useState(false);
  const [showClashes, setShowClashes] = useState(false);
  
  // Shift editing state
  const [editingShift, setEditingShift] = useState(null);
  const [showShiftModal, setShowShiftModal] = useState(false);
  const [shiftForm, setShiftForm] = useState({
    shift_date: '',
    start_time: '',
    end_time: '',
    shift_Status: 'ACTIVE',
  });

  // Library closure state
  const [closureForm, setClosureForm] = useState({
    closure_date: '',
    closure_type: 'OTHER',
    reason: '',
    loc_id: 'both', // 'both', or specific location_id
  });
  const [reportingClosure, setReportingClosure] = useState(false);
  const [studentReportedClosures, setStudentReportedClosures] = useState([]);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (!userData || JSON.parse(userData).role !== 'admin') {
      navigate('/login');
      return;
    }
    setUser(JSON.parse(userData));
    loadOverview();
    loadLocations();

    // Set up auto-refresh for real-time data (overview & other dynamic tabs only)
    const refreshInterval = setInterval(() => {
      loadOverview();
      // NOTE: we intentionally DO NOT auto-generate reports here. Reports should only be
      // generated when the admin explicitly clicks "Generate Report" to avoid unexpected
      // report API calls and to ensure the UI shows results only after user action.
    }, 30000); // Refresh every 30 seconds

    return () => clearInterval(refreshInterval);
  }, [navigate]);

  // Reload data when switching to certain tabs to ensure fresh data
  useEffect(() => {
    if (activeTab === 'overview' || activeTab === 'students' || activeTab === 'schedules') {
      // Reload relevant data when switching to these tabs
      if (activeTab === 'overview') {
        loadOverview();
      } else if (activeTab === 'schedules') {
        loadSchedules();
      }
    } else if (activeTab === 'reports') {
      // Do NOT auto-generate reports when switching to the reports tab. The report results
      // should only appear after the admin clicks "Generate Report". Clear any previous
      // report results so the section starts empty and the user must trigger generation.
      setReportData(null);
    } else {
      // Clear report data when switching away from reports tab
      setReportData(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // Data is loaded dynamically when tabs are switched or actions are performed
  // No auto-refresh interval - data loads on-demand

  const loadLocations = async () => {
    try {
      const response = await locationService.getAll();
      setLocations(response.data || []);
    } catch (error) {
      console.error('Error loading locations:', error);
    }
  };

  const loadSchedules = async () => {
    setSchedulesLoading(true);
    try {
      const response = await scheduleService.getAll(scheduleFilter.location_id || null);
      // Backend returns { success: true, data: schedules }
      const schedulesData = response.data?.data || response.data || [];
      console.log('Loaded schedules:', schedulesData.length, schedulesData);
      setSchedules(schedulesData);
    } catch (error) {
      console.error('Error loading schedules:', error);
      setSchedules([]);
    } finally {
      setSchedulesLoading(false);
    }
  };

  const loadClashes = async () => {
    setClashesLoading(true);
    try {
      const response = await scheduleService.detectClashes(
        scheduleFilter.location_id || null,
        scheduleFilter.month,
        scheduleFilter.year
      );
      const clashesData = response.data?.data || response.data || [];
      setClashes(clashesData);
      setShowClashes(true);
    } catch (error) {
      console.error('Error loading clashes:', error);
      setClashes([]);
      alert('Error detecting clashes: ' + (error.response?.data?.message || error.message));
    } finally {
      setClashesLoading(false);
    }
  };

  const handleDeleteSchedule = async (schedule_id, studentName) => {
    if (!window.confirm(`Are you sure you want to delete the schedule for ${studentName}? This will delete all associated shifts.`)) {
      return;
    }

    try {
      await scheduleService.deleteSchedule(schedule_id);
      alert('Schedule deleted successfully');
      loadSchedules();
      if (showClashes) loadClashes();
    } catch (error) {
      console.error('Error deleting schedule:', error);
      alert('Error deleting schedule: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleRegenerateWithAI = async (schedule) => {
    if (!window.confirm(`Regenerate schedule for ${schedule.studentAssistant?.name} using AI? This will delete the current schedule and create a new one based on their timetable.`)) {
      return;
    }

    try {
      const month = new Date(schedule.month_start).getMonth() + 1;
      const year = new Date(schedule.month_start).getFullYear();
      await scheduleService.regenerateWithAI(
        schedule.studAssi_id,
        month,
        year,
        schedule.loc_id
      );
      alert('Schedule regenerated successfully using AI');
      loadSchedules();
      if (showClashes) loadClashes();
    } catch (error) {
      console.error('Error regenerating schedule:', error);
      alert('Error regenerating schedule: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleEditShift = (shift, schedule) => {
    setEditingShift(shift);
    const shiftDate = new Date(shift.shift_date);
    const startTime = new Date(shift.start_time);
    const endTime = new Date(shift.end_time);
    
    setShiftForm({
      shift_date: shiftDate.toISOString().split('T')[0],
      start_time: startTime.toTimeString().slice(0, 5),
      end_time: endTime.toTimeString().slice(0, 5),
      shift_Status: shift.shift_Status || 'ACTIVE',
    });
    setShowShiftModal(true);
  };

  const handleSaveShift = async () => {
    if (!editingShift) return;

    try {
      const shiftDate = new Date(shiftForm.shift_date);
      const [startHours, startMinutes] = shiftForm.start_time.split(':');
      const [endHours, endMinutes] = shiftForm.end_time.split(':');
      
      const startTime = new Date(shiftDate);
      startTime.setHours(parseInt(startHours), parseInt(startMinutes), 0, 0);
      
      const endTime = new Date(shiftDate);
      endTime.setHours(parseInt(endHours), parseInt(endMinutes), 0, 0);

      await shiftService.update(editingShift.shift_id, {
        shift_date: shiftDate.toISOString(),
        start_time: startTime.toISOString(),
        end_time: endTime.toISOString(),
        shift_Status: shiftForm.shift_Status,
      });

      alert('Shift updated successfully');
      setShowShiftModal(false);
      setEditingShift(null);
      loadSchedules();
      if (showClashes) loadClashes();
    } catch (error) {
      console.error('Error updating shift:', error);
      alert('Error updating shift: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleDeleteShift = async (shift_id) => {
    if (!window.confirm('Are you sure you want to delete this shift?')) {
      return;
    }

    try {
      await shiftService.delete(shift_id);
      alert('Shift deleted successfully');
      loadSchedules();
      if (showClashes) loadClashes();
    } catch (error) {
      console.error('Error deleting shift:', error);
      alert('Error deleting shift: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleReportClosure = async (e) => {
    e.preventDefault();
    setReportingClosure(true);
    try {
      // Use the new backend API that supports "both" locations
      const reportData = {
        closure_date: closureForm.closure_date,
        closure_type: closureForm.closure_type,
        reason: closureForm.reason,
      };
      
      if (closureForm.loc_id === 'both') {
        reportData.locations = 'both'; // Backend will handle this
      } else {
        reportData.loc_id = parseInt(closureForm.loc_id);
      }
      
      const response = await reportService.reportDisruption(reportData);
      
      const locationNames = closureForm.loc_id === 'both'
        ? 'Both Locations (iCenter and Circular 2)'
        : locations.find(loc => loc.location_id === parseInt(closureForm.loc_id))?.name || 'location';
      
      alert(`Library closure reported successfully for ${locationNames}! All schedules have been updated.`);
      setClosureForm({
        closure_date: '',
        closure_type: 'OTHER',
        reason: '',
        loc_id: 'both',
      });
      
      // Reload schedules to show updated closure status
      loadSchedules();
    } catch (error) {
      alert(error.response?.data?.message || 'Error reporting closure');
    } finally {
      setReportingClosure(false);
    }
  };

  const loadOverview = async () => {
    setLoading(true);
    try {
      const [studentsRes, attendancesRes, leavesRes, pendingRes, exchangesRes] = await Promise.all([
        studentAssistantService.getAll().catch((err) => {
          console.error('Error loading students:', err);
          return { data: [] };
        }),
        attendanceService.getAll().catch((err) => {
          console.error('Error loading attendance:', err);
          return { data: [] };
        }),
        leaveRequestService.getAll().catch((err) => {
          console.error('Error loading leave requests:', err);
          return { data: [] };
        }),
        leaveRequestService.getPending().catch((err) => {
          console.error('Error loading pending leaves:', err);
          return { data: [] };
        }),
        shiftExchangeService.getAll().catch((err) => {
          console.error('Error loading shift exchanges:', err);
          return { data: [] };
        }),
      ]);

      setStudents(studentsRes.data || []);
      setAttendances(attendancesRes.data?.attendances || attendancesRes.data || []);
      setLeaveRequests(leavesRes.data || []);
      setPendingLeaves(pendingRes.data || []);
      setShiftExchanges(exchangesRes.data || []);
      
      // Load student-reported closures
      try {
        const studentClosuresRes = await reportService.getStudentReportedClosures();
        setStudentReportedClosures(studentClosuresRes.data || []);
      } catch (error) {
        console.error('Error loading student-reported closures:', error);
        setStudentReportedClosures([]);
      }
    } catch (error) {
      console.error('Error loading overview data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    // Clear storage and navigate immediately
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    // Call logout API in background (don't wait)
    authService.logout();
    // Navigate immediately
    navigate('/login');
  };

  const handleGenerateReport = async (forceRefresh = false) => {
    // Don't load if already loading unless forced
    if (reportLoading && !forceRefresh) return;
    
    setReportLoading(true);
    try {
      // Get current date if viewing current month
      const now = new Date();
      const isCurrentMonth = reportParams.month === (now.getMonth() + 1) && 
                           reportParams.year === now.getFullYear();

      // Get real-time data including coverage analysis
      const response = await reportService.getMonthlyReport(
        reportParams.location_id,
        reportParams.month,
        reportParams.year,
        { 
          include_coverage_analysis: true,
          real_time: isCurrentMonth // Get real-time data if viewing current month
        }
      );

      if (response.data) {
        // Process and enrich the coverage analysis
        const data = response.data;
        if (data.coverage_analysis) {
          // Calculate additional metrics
          const totalGapHours = data.coverage_analysis.total_gap_hours || 0;
          const coveragePercentage = data.coverage_analysis.current_coverage_percentage || 0;
          
          // Generate specific recommendations based on gaps
          const recommendations = data.coverage_analysis.recommendations?.map(rec => ({
            ...rec,
            cost_effective: rec.coverage_potential / rec.count > 80, // Mark as cost-effective if coverage per hire is good
            hours_per_week: rec.schedule_type === 'WEEKDAY' ? 20 : 
                          rec.schedule_type === 'WEEKDAY_6_HOURS' ? 30 : 12,
          })) || [];

          // Sort recommendations by effectiveness
          recommendations.sort((a, b) => (b.coverage_potential / b.count) - (a.coverage_potential / a.count));

          // Add specific optimization tips based on the data
          // Note: "Multiple gaps detected" tip is shown separately in the UI, so we exclude it here to avoid duplication
          const totalGaps = data.coverage_analysis.total_gaps || 0;
          const bestRecommendation = recommendations.length > 0 ? recommendations[0] : null;
          const optimizationTips = [
            coveragePercentage < 70 && totalGaps > 0 ? `Critical: Coverage below 70% - Immediate hiring recommended. ${totalGaps} coverage gaps detected requiring ${bestRecommendation?.count || 0} new student assistant${bestRecommendation?.count !== 1 ? 's' : ''} with schedule type ${bestRecommendation?.schedule_type || 'WEEKDAY'}.` : null,
            totalGapHours > 40 && bestRecommendation ? `Consider hiring ${bestRecommendation.count} student assistant${bestRecommendation.count !== 1 ? 's' : ''} with schedule type ${bestRecommendation.schedule_type} to cover ${totalGapHours} gap hours` : null,
            // Removed duplicate "Multiple gaps detected" tip - it's shown separately in the UI
            totalGaps > 0 && bestRecommendation ? `To address ${totalGaps} coverage gaps, hire ${bestRecommendation.count} new student assistant${bestRecommendation.count !== 1 ? 's' : ''} and assign schedule type: ${bestRecommendation.schedule_type}` : null,
          ].filter(tip => tip !== null);

          // Update the coverage analysis with enriched data
          data.coverage_analysis = {
            ...data.coverage_analysis,
            recommendations,
            optimization_tips: optimizationTips,
          };
        }

        setReportData(data);
      }
    } catch (error) {
      console.error('Report error:', error);
      const errorMessage = error.response?.data?.message || 'Error generating report';
      // Show error but keep existing data
      setError(errorMessage);
    } finally {
      setReportLoading(false);
    }
  };

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    setCreateLoading(true);
    try {
      // First check if there are any gaps that need filling
      const month = new Date().getMonth() + 1;
      const year = new Date().getFullYear();
      const coverageResponse = await reportService.getMonthlyReport(
        newStudent.location_id,
        month,
        year,
        { include_coverage_analysis: true }
      );

      // Support both single-month coverage_analysis and possible monthly_coverage arrays
      let coverageData = coverageResponse.data?.coverage_analysis;
      if (!coverageData && Array.isArray(coverageResponse.data?.monthly_coverage) && coverageResponse.data.monthly_coverage.length > 0) {
        // Use the first month (should match current month query)
        coverageData = coverageResponse.data.monthly_coverage[0];
      }

      const hasGaps = !!coverageData && (
        (coverageData.total_gap_hours || 0) > 0 ||
        (coverageData.current_coverage_percentage || 100) < 80 ||
        (coverageData.recommendations && coverageData.recommendations.length > 0)
      );

      if (!hasGaps) {
        alert('Cannot create new student assistant at this time. There are no coverage gaps that need to be filled in the selected location.');
        setCreateLoading(false);
        return;
      }

      // Check if this schedule type is actually needed based on recommendations
      const matchingRecommendation = coverageData.recommendations?.find(
        rec => rec.schedule_type === newStudent.schedule_type
      );

      if (!matchingRecommendation) {
        const recommendedTypes = coverageData.recommendations
          ?.map(rec => rec.schedule_type)
          .join(', ');
        
        if (!window.confirm(
          `Warning: The selected schedule type (${newStudent.schedule_type}) is not currently recommended for coverage gaps.\n\n` +
          `Recommended schedule types are: ${recommendedTypes}\n\n` +
          `Do you still want to proceed with creating this student assistant?`
        )) {
          setCreateLoading(false);
          return;
        }
      }

      // If we pass the checks, proceed with creating the student
      const studentData = {
        name: newStudent.name,
        email: newStudent.email,
        cellphone: newStudent.phone, // Backend expects 'cellphone'
        location_id: newStudent.location_id,
        schedule_type: newStudent.schedule_type || 'WEEKDAY',
      };
      
      const response = await studentAssistantService.create(studentData);
      const tempPassword = response.data?.data?.tempPassword || 'Generated by system';
      alert(`Student assistant created successfully!\n\nCredentials sent via email.\nEmail: ${newStudent.email}\nTemporary Password: ${tempPassword}\n\nStudent should change this password after first login.`);
      setShowCreateForm(false);
      setNewStudent({ name: '', email: '', phone: '', location_id: 9, schedule_type: 'WEEKDAY' });
      loadOverview();
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.response?.data || error.message || 'Error creating student assistant';
      alert(errorMsg);
      console.error('Create student error:', error);
    } finally {
      setCreateLoading(false);
    }
  };

  const handleSoftDelete = async (email) => {
    if (!window.confirm(`Are you sure you want to soft delete student with email ${email}?`)) {
      return;
    }
    try {
      await studentAssistantService.remove(email);
      alert('Student assistant soft deleted successfully');
      loadOverview();
    } catch (error) {
      alert(error.response?.data?.message || 'Error soft deleting student');
    }
  };

  const handleHardDelete = async (email) => {
    if (!window.confirm(`⚠️ WARNING: Are you sure you want to PERMANENTLY DELETE student with email ${email}? This cannot be undone!`)) {
      return;
    }
    try {
      await studentAssistantService.hardDelete(email);
      alert('Student assistant permanently deleted');
      loadOverview();
    } catch (error) {
      alert(error.response?.data?.message || 'Error hard deleting student');
    }
  };

  const handleViewStudentLeaves = async (studAssi_id) => {
    try {
      const response = await leaveRequestService.getByStudent(studAssi_id);
      setSelectedStudentLeaves(response.data || []);
      setSelectedStudentId(studAssi_id);
    } catch (error) {
      alert(error.response?.data?.message || 'Error loading student leave requests');
    }
  };

  const handleDownloadProof = async (leave_id) => {
    try {
      await leaveRequestService.downloadProof(leave_id);
    } catch (error) {
      alert(error.response?.data?.message || 'Error downloading proof');
    }
  };

  const handleApproveLeave = async (leave_id) => {
    try {
      await leaveRequestService.updateStatus(leave_id, 'APPROVED');
      loadOverview();
      if (selectedStudentId) {
        handleViewStudentLeaves(selectedStudentId);
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Error approving leave');
    }
  };

  const handleDeclineLeave = async (leave_id) => {
    try {
      await leaveRequestService.updateStatus(leave_id, 'DECLINED');
      loadOverview();
      if (selectedStudentId) {
        handleViewStudentLeaves(selectedStudentId);
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Error declining leave');
    }
  };

  const renderOverview = () => (
    <div className="dashboard-content">
      <h2 style={{ marginBottom: '20px', fontSize: '24px', fontWeight: 600, color: '#1f2937' }}>
        Welcome back ,Administrator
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

  const renderStudents = () => (
    <div className="dashboard-content">
      <div className="section-header">
        <h2>Student Assistants</h2>
        <button
          className="btn-create"
          onClick={() => setShowCreateForm(!showCreateForm)}
        >
          {showCreateForm ? 'Cancel' : '+ Create Student Assistant'}
        </button>
      </div>

      {showCreateForm && (
        <div className="create-form">
          <h3>Create New Student Assistant</h3>
          <form onSubmit={handleCreateStudent}>
            <div className="form-group">
              <label>Name *</label>
              <input
                type="text"
                required
                value={newStudent.name}
                onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Email *</label>
              <input
                type="email"
                required
                value={newStudent.email}
                onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Phone *</label>
              <input
                type="tel"
                required
                value={newStudent.phone}
                onChange={(e) => setNewStudent({ ...newStudent, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Location *</label>
              <select
                required
                value={newStudent.location_id}
                onChange={(e) => setNewStudent({ ...newStudent, location_id: parseInt(e.target.value) })}
              >
                {locations
                  .filter((loc) => {
                    // Only show iCenter (ID: 9) and Circular2 (ID: 10)
                    return loc.location_id === 9 || loc.location_id === 10;
                  })
                  .map((loc) => (
                    <option key={loc.location_id} value={loc.location_id}>
                      {loc.name}
                    </option>
                  ))}
              </select>
            </div>
            <div className="form-group">
              <label>Schedule Type *</label>
              <select
                required
                value={newStudent.schedule_type || 'WEEKDAY'}
                onChange={(e) => setNewStudent({ ...newStudent, schedule_type: e.target.value })}
              >
                <option value="WEEKDAY">WEEKDAY - Monday to Friday, 4 hours per day (8 AM - 12 PM)</option>
                <option value="WEEKDAY_6_HOURS">WEEKDAY_6_HOURS - Monday to Friday, 6 hours per day (8 AM - 2 PM, varied patterns)</option>
                <option value="TWO_DAYS_SATURDAY">TWO_DAYS_SATURDAY - 2 weekdays per week (6 hours each) + 2 Saturdays per month (8 hours each, 9 AM - 5 PM)</option>
              </select>
              <small style={{ fontSize: '0.8125rem', color: '#666', display: 'block', marginTop: '0.25rem' }}>
                {newStudent.schedule_type === 'WEEKDAY' 
                  ? 'Generates shifts Monday-Friday, 4 hours per day (8 AM - 12 PM). Total: ~20 hours/week.'
                  : newStudent.schedule_type === 'WEEKDAY_6_HOURS'
                  ? 'Generates shifts Monday-Friday, 6 hours per day (8 AM - 2 PM) with varied patterns (1, 2, or 3 shifts per day). Total: ~30 hours/week.'
                  : 'Generates shifts for 2 weekdays per week (6 hours each) and 2 Saturdays per month (8 hours each, 9 AM - 5 PM). Total: ~12 hours/week + 16 hours/month.'}
              </small>
            </div>
            <div className="form-group" style={{ padding: '0.75rem', backgroundColor: '#e7f3ff', borderRadius: '4px', border: '1px solid #b3d9ff' }}>
              <small style={{ fontSize: '0.8125rem', color: '#0066cc', display: 'block' }}>
                <strong>ℹ️ Password Information:</strong><br />
                A temporary password will be automatically generated by the system and sent to the student assistant's email address. They will be required to change it on first login.
              </small>
            </div>
            <button type="submit" className="btn-submit" disabled={createLoading}>
              {createLoading ? 'Creating...' : 'Create Student Assistant'}
            </button>
          </form>
        </div>
      )}

      {loading ? (
        <p>Loading student assistants...</p>
      ) : students.length === 0 ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>
          <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>No student assistants found</p>
          <p style={{ fontSize: '0.9rem' }}>Create a new student assistant using the form above.</p>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Schedule Type</th>
                <th>Location</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.stud_Assistance_id}>
                  <td>{student.name}</td>
                  <td>{student.user?.email || 'N/A'}</td>
                  <td>{student.phone}</td>
                  <td>
                    <span className={`status-badge ${student.status?.toLowerCase()}`}>
                      {student.status || 'ACTIVE'}
                    </span>
                  </td>
                  <td>
                    <span style={{
                      padding: '0.25rem 0.5rem',
                      borderRadius: '4px',
                      fontSize: '0.8125rem',
                      fontWeight: '500',
                      backgroundColor: student.schedule_type === 'TWO_DAYS_SATURDAY' ? '#fff3e0' : '#e8f5e9',
                      color: student.schedule_type === 'TWO_DAYS_SATURDAY' ? '#e65100' : '#2e7d32',
                      border: `1px solid ${student.schedule_type === 'TWO_DAYS_SATURDAY' ? '#ffb74d' : '#81c784'}`,
                    }}>
                      {student.schedule_type === 'TWO_DAYS_SATURDAY' ? '2 Days + Sat' : 'Weekday'}
                    </span>
                  </td>
                  <td>{student.location?.name || 'N/A'}</td>
                  <td className="action-buttons">
                    <button
                      className="btn-view"
                      onClick={() => handleViewStudentLeaves(student.stud_Assistance_id)}
                      title="View Leave Requests"
                    >
                      View Leaves
                    </button>
                    <button
                      className="btn-soft-delete"
                      onClick={() => handleSoftDelete(student.user?.email)}
                      title="Soft Delete"
                    >
                      Soft Delete
                    </button>
                    <button
                      className="btn-hard-delete"
                      onClick={() => handleHardDelete(student.user?.email)}
                      title="Hard Delete (Permanent)"
                    >
                      Hard Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedStudentLeaves !== null && (
        <div className="student-leaves-modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Leave Requests for Student</h3>
              <button onClick={() => { setSelectedStudentLeaves(null); setSelectedStudentId(null); }}>
                ×
              </button>
            </div>
            {selectedStudentLeaves.length === 0 ? (
              <p>No leave requests found for this student.</p>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Start Date</th>
                      <th>End Date</th>
                      <th>Status</th>
                      <th>Reason</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedStudentLeaves.map((leave) => (
                      <tr key={leave.leave_id}>
                        <td>{leave.leave_type}</td>
                        <td>{new Date(leave.start_Date).toLocaleDateString()}</td>
                        <td>{new Date(leave.end_date).toLocaleDateString()}</td>
                        <td>
                          <span className={`status-badge ${leave.isGranted?.toLowerCase()}`}>
                            {leave.isGranted}
                          </span>
                        </td>
                        <td>{leave.reason}</td>
                        <td>
                          {leave.proof_file_name && (
                            <button
                              className="btn-download"
                              onClick={() => handleDownloadProof(leave.leave_id)}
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
            )}
          </div>
        </div>
      )}
    </div>
  );

  const renderAttendance = () => (
    <div className="dashboard-content">
      <h2>Attendance Records</h2>
      {loading ? (
        <p>Loading attendance records...</p>
      ) : attendances.length === 0 ? (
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

  return (
    <div className="dashboard">
      <div className="sidebar">
        <h2>Admin Dashboard</h2>
        <div className="user-info">
          <p>Library Administrator</p>
          <p className="user-email">{user?.email}</p>
        </div>
        <nav>
          <button
            className={activeTab === 'overview' ? 'active' : ''}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            className={activeTab === 'students' ? 'active' : ''}
            onClick={() => setActiveTab('students')}
          >
            Students
          </button>
          <button
            className={activeTab === 'attendance' ? 'active' : ''}
            onClick={() => setActiveTab('attendance')}
          >
            Attendance
          </button>
          <button
            className={activeTab === 'leaves' ? 'active' : ''}
            onClick={() => setActiveTab('leaves')}
          >
            Leave Requests
          </button>
          <button
            className={activeTab === 'exchanges' ? 'active' : ''}
            onClick={() => setActiveTab('exchanges')}
          >
            Shift Exchanges
          </button>
          <button
            className={activeTab === 'reports' ? 'active' : ''}
            onClick={() => setActiveTab('reports')}
          >
            Generate Report
          </button>
          <button
            className={activeTab === 'schedules' ? 'active' : ''}
            onClick={() => {
              setActiveTab('schedules');
              loadSchedules();
            }}
          >
            View Schedules
          </button>
          <button
            className={activeTab === 'closure' ? 'active' : ''}
            onClick={() => setActiveTab('closure')}
          >
            Report Closure
          </button>
        </nav>
        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </div>

      <div className="main-content">
        <div className="header">
          <h1>
            {activeTab === 'overview' && 'Overview'}
            {activeTab === 'students' && 'Student Assistants'}
            {activeTab === 'attendance' && 'Attendance Records'}
            {activeTab === 'leaves' && 'Leave Requests'}
            {activeTab === 'exchanges' && 'Shift Exchanges'}
            {activeTab === 'reports' && 'Generate Monthly Report'}
            {activeTab === 'schedules' && 'View Student Schedules'}
            {activeTab === 'closure' && 'Report Library Closure'}
          </h1>
        </div>

        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <>
            {activeTab === 'overview' && renderOverview()}
            {activeTab === 'students' && renderStudents()}
            {activeTab === 'attendance' && renderAttendance()}
            {activeTab === 'leaves' && (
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
            )}
            {activeTab === 'exchanges' && (
              <div className="dashboard-content">
                <h2>Shift Exchanges</h2>
                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Requester</th>
                        <th>Accepter</th>
                        <th>Requested Shift</th>
                        <th>Return Shift</th>
                        <th>Reason</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shiftExchanges.map((exchange) => {
                        const requestedShiftDate = exchange.shifts?.shift_date
                          ? new Date(exchange.shifts.shift_date)
                          : null;
                        const requestedStart = exchange.shifts?.start_time
                          ? new Date(exchange.shifts.start_time)
                          : null;
                        const requestedEnd = exchange.shifts?.end_time
                          ? new Date(exchange.shifts.end_time)
                          : null;
                        
                        const returnShiftDate = exchange.return_shift?.shift_date
                          ? new Date(exchange.return_shift.shift_date)
                          : null;
                        const returnStart = exchange.return_shift?.start_time
                          ? new Date(exchange.return_shift.start_time)
                          : null;
                        const returnEnd = exchange.return_shift?.end_time
                          ? new Date(exchange.return_shift.end_time)
                          : null;
                        
                        return (
                          <tr key={exchange.exchange_id}>
                            <td>{exchange.requester?.name || 'N/A'}</td>
                            <td>{exchange.accepter?.name || 'Pending'}</td>
                            <td>
                              {requestedShiftDate && requestedStart && requestedEnd ? (
                                <div>
                                  <div>{requestedShiftDate.toLocaleDateString('en-US', {
                                    weekday: 'short',
                                    month: 'short',
                                    day: 'numeric',
                                  })}</div>
                                  <div style={{ fontSize: '0.8125rem', color: '#666' }}>
                                    {requestedStart.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})} - {requestedEnd.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
                                  </div>
                                </div>
                              ) : 'N/A'}
                            </td>
                            <td>
                              {exchange.shift_Exchange_status === 'ACCEPTED' && returnShiftDate && returnStart && returnEnd ? (
                                <div>
                                  <div>{returnShiftDate.toLocaleDateString('en-US', {
                                    weekday: 'short',
                                    month: 'short',
                                    day: 'numeric',
                                  })}</div>
                                  <div style={{ fontSize: '0.8125rem', color: '#666' }}>
                                    {returnStart.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})} - {returnEnd.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
                                  </div>
                                </div>
                              ) : exchange.shift_Exchange_status === 'ACCEPTED' ? 'Not provided' : '-'}
                            </td>
                            <td>{exchange.reason || 'N/A'}</td>
                            <td>
                              <span
                                className={`status-badge ${exchange.shift_Exchange_status?.toLowerCase()}`}
                              >
                                {exchange.shift_Exchange_status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {activeTab === 'schedules' && (
              <div className="dashboard-content">
                <div className="section-header">
                  <h2>Schedule Management</h2>
                  <div className="filter-controls" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <select
                      value={scheduleFilter.location_id || ''}
                      onChange={(e) => {
                        const newFilter = { 
                          ...scheduleFilter, 
                          location_id: e.target.value ? parseInt(e.target.value) : null 
                        };
                        setScheduleFilter(newFilter);
                        setTimeout(() => loadSchedules(), 100);
                      }}
                      className="filter-select"
                    >
                      <option value="">All Locations</option>
                      {locations.map((loc) => (
                        <option key={loc.location_id} value={loc.location_id}>
                          {loc.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={scheduleFilter.month}
                      onChange={(e) => {
                        const newFilter = { ...scheduleFilter, month: parseInt(e.target.value) };
                        setScheduleFilter(newFilter);
                      }}
                      className="filter-select"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
                        <option key={m} value={m}>
                          {new Date(2024, m - 1).toLocaleDateString('en-US', { month: 'long' })}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={scheduleFilter.year}
                      onChange={(e) => {
                        const newFilter = { ...scheduleFilter, year: parseInt(e.target.value) };
                        setScheduleFilter(newFilter);
                      }}
                      min="2024"
                      max="2030"
                      style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ddd', width: '100px' }}
                    />
                    <button onClick={loadSchedules} className="btn-refresh">
                      🔄 Refresh
                    </button>
                    <button 
                      onClick={loadClashes} 
                      className="btn-refresh"
                      style={{ backgroundColor: clashes.length > 0 ? '#dc3545' : '#28a745', color: 'white' }}
                      disabled={clashesLoading}
                    >
                      {clashesLoading ? '⏳ Detecting...' : `🔍 Detect Clashes ${clashes.length > 0 ? `(${clashes.length})` : ''}`}
                    </button>
                  </div>
                </div>

                {/* Clash Detection Section */}
                {showClashes && (
                  <div style={{ 
                    marginBottom: '2rem', 
                    padding: '1rem', 
                    backgroundColor: clashes.length > 0 ? '#fff3cd' : '#d4edda',
                    border: `2px solid ${clashes.length > 0 ? '#ffc107' : '#28a745'}`,
                    borderRadius: '8px'
                  }}>
                    <h3 style={{ marginTop: 0, color: clashes.length > 0 ? '#856404' : '#155724' }}>
                      {clashes.length > 0 ? `⚠️ ${clashes.length} Clash(es) Detected` : '✅ No Clashes Detected'}
                    </h3>
                    {clashes.length > 0 && (
                      <div style={{ marginTop: '1rem' }}>
                        {clashes.map((clash, idx) => (
                          <div key={idx} style={{ 
                            marginBottom: '1rem', 
                            padding: '1rem', 
                            backgroundColor: 'white',
                            borderRadius: '4px',
                            border: '1px solid #dee2e6'
                          }}>
                            <div style={{ fontWeight: 'bold', marginBottom: '0.5rem', color: clash.severity === 'HIGH' ? '#dc3545' : '#ffc107' }}>
                              {clash.type === 'SAME_SA_OVERLAP' && '🔄 Same Student Overlap'}
                              {clash.type === 'EXCEEDED_MAX_SAS' && '👥 Exceeded Max SAs (2)'}
                              {clash.type === 'OVERLAPPING_SHIFTS' && '⏰ Overlapping Shifts'}
                            </div>
                            <div style={{ fontSize: '0.9rem', color: '#495057' }}>
                              {clash.message}
                            </div>
                            <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: '#6c757d' }}>
                              Date: {new Date(clash.date).toLocaleDateString()} | 
                              Location: {clash.location?.name || 'N/A'}
                              {clash.startTime && (
                                <> | Time: {new Date(clash.startTime).toLocaleTimeString()} - {new Date(clash.endTime).toLocaleTimeString()}</>
                              )}
                            </div>
                            {clash.shifts && (
                              <div style={{ marginTop: '0.5rem', fontSize: '0.85rem' }}>
                                <strong>Affected Shifts:</strong>
                                <ul style={{ margin: '0.25rem 0', paddingLeft: '1.5rem' }}>
                                  {clash.shifts.map((shift, sIdx) => (
                                    <li key={sIdx}>
                                      {shift.studentAssistant?.name} - {new Date(shift.shift_date).toLocaleDateString()} 
                                      {' '}{new Date(shift.start_time).toLocaleTimeString()} - {new Date(shift.end_time).toLocaleTimeString()}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    <button 
                      onClick={() => setShowClashes(false)}
                      style={{ marginTop: '1rem', padding: '0.5rem 1rem', backgroundColor: '#6c757d', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                    >
                      Hide Clashes
                    </button>
                  </div>
                )}

                {schedulesLoading ? (
                  <div className="loading">Loading schedules...</div>
                ) : schedules.length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>
                    <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>No schedules found</p>
                    <p style={{ fontSize: '0.9rem' }}>Schedules are automatically generated when student assistants are created, or you can generate them manually.</p>
                  </div>
                ) : (
                  <div className="schedules-container">
                    {schedules.map((schedule) => (
                      <div key={schedule.schedule_id} className="schedule-card">
                        <div className="schedule-header">
                          <h3>{schedule.studentAssistant?.name || 'Unknown Student'}</h3>
                          <div className="schedule-meta">
                            <span className="location-badge">
                              {schedule.location?.name || 'Unknown Location'}
                            </span>
                            <span className="date-range">
                              {new Date(schedule.month_start).toLocaleDateString()} - {new Date(schedule.month_end).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        
                        <div className="schedule-details">
                          <p><strong>Email:</strong> {schedule.studentAssistant?.user?.email || 'N/A'}</p>
                          <p><strong>Total Shifts:</strong> {schedule.shifts?.length || 0}</p>
                          <p><strong>Reviewed By:</strong> {schedule.administrator?.name || 'N/A'}</p>
                          <p><strong>Status:</strong> {schedule.is_generated ? '✅ Generated' : '⏳ Pending'}</p>
                        </div>

                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', flexWrap: 'wrap' }}>
                          <button
                            onClick={() => handleRegenerateWithAI(schedule)}
                            style={{
                              padding: '0.5rem 1rem',
                              backgroundColor: '#2196f3',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '0.875rem'
                            }}
                            title="Regenerate schedule using AI based on student's timetable"
                          >
                            🤖 Regenerate with AI
                          </button>
                          <button
                            onClick={() => handleDeleteSchedule(schedule.schedule_id, schedule.studentAssistant?.name)}
                            style={{
                              padding: '0.5rem 1rem',
                              backgroundColor: '#dc3545',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '0.875rem'
                            }}
                            title="Delete this schedule and all its shifts"
                          >
                            🗑️ Delete Schedule
                          </button>
                        </div>

                        <details className="shifts-details" style={{ marginTop: '1rem' }}>
                          <summary>View Shifts ({schedule.shifts?.length || 0})</summary>
                          {schedule.shifts && schedule.shifts.length > 0 && (
                            <div className="shifts-list">
                              <table className="shifts-table">
                                <thead>
                                  <tr>
                                    <th>Date</th>
                                    <th>Start Time</th>
                                    <th>End Time</th>
                                    <th>Status</th>
                                    <th>Holiday</th>
                                    <th>Closure</th>
                                    <th>Actions</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {schedule.shifts.slice(0, 20).map((shift) => (
                                    <tr key={shift.shift_id}>
                                      <td>{new Date(shift.shift_date).toLocaleDateString()}</td>
                                      <td>{new Date(shift.start_time).toLocaleTimeString()}</td>
                                      <td>{new Date(shift.end_time).toLocaleTimeString()}</td>
                                      <td>
                                        <span className={`status-badge ${shift.shift_Status?.toLowerCase()}`}>
                                          {shift.shift_Status}
                                        </span>
                                      </td>
                                      <td>{shift.is_holiday ? '✅' : '❌'}</td>
                                      <td>{shift.is_library_closure ? '✅' : '❌'}</td>
                                      <td>
                                        <button
                                          onClick={() => handleEditShift(shift, schedule)}
                                          style={{
                                            padding: '0.25rem 0.5rem',
                                            backgroundColor: '#ffc107',
                                            color: '#000',
                                            border: 'none',
                                            borderRadius: '3px',
                                            cursor: 'pointer',
                                            fontSize: '0.75rem',
                                            marginRight: '0.25rem'
                                          }}
                                          title="Edit shift"
                                        >
                                          ✏️ Edit
                                        </button>
                                        <button
                                          onClick={() => handleDeleteShift(shift.shift_id)}
                                          style={{
                                            padding: '0.25rem 0.5rem',
                                            backgroundColor: '#dc3545',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '3px',
                                            cursor: 'pointer',
                                            fontSize: '0.75rem'
                                          }}
                                          title="Delete shift"
                                        >
                                          🗑️
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                              {schedule.shifts.length > 20 && (
                                <p className="more-shifts">... and {schedule.shifts.length - 20} more shifts</p>
                              )}
                            </div>
                          )}
                        </details>
                      </div>
                    ))}
                  </div>
                )}

                {/* Shift Edit Modal */}
                {showShiftModal && editingShift && (
                  <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.5)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000
                  }}>
                    <div style={{
                      backgroundColor: 'white',
                      padding: '2rem',
                      borderRadius: '8px',
                      maxWidth: '500px',
                      width: '90%',
                      maxHeight: '90vh',
                      overflow: 'auto'
                    }}>
                      <h3 style={{ marginTop: 0 }}>Edit Shift</h3>
                      <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Date:</label>
                        <input
                          type="date"
                          value={shiftForm.shift_date}
                          onChange={(e) => setShiftForm({ ...shiftForm, shift_date: e.target.value })}
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #ddd' }}
                        />
                      </div>
                      <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Start Time:</label>
                        <input
                          type="time"
                          value={shiftForm.start_time}
                          onChange={(e) => setShiftForm({ ...shiftForm, start_time: e.target.value })}
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #ddd' }}
                        />
                      </div>
                      <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>End Time:</label>
                        <input
                          type="time"
                          value={shiftForm.end_time}
                          onChange={(e) => setShiftForm({ ...shiftForm, end_time: e.target.value })}
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #ddd' }}
                        />
                      </div>
                      <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Status:</label>
                        <select
                          value={shiftForm.shift_Status}
                          onChange={(e) => setShiftForm({ ...shiftForm, shift_Status: e.target.value })}
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #ddd' }}
                        >
                          <option value="ACTIVE">ACTIVE</option>
                          <option value="DEACTIVATED">DEACTIVATED</option>
                        </select>
                      </div>
                      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => {
                            setShowShiftModal(false);
                            setEditingShift(null);
                          }}
                          style={{
                            padding: '0.5rem 1rem',
                            backgroundColor: '#6c757d',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer'
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleSaveShift}
                          style={{
                            padding: '0.5rem 1rem',
                            backgroundColor: '#28a745',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer'
                          }}
                        >
                          Save Changes
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
            {activeTab === 'reports' && (
              <div className="dashboard-content">
                {/* Informational summary about the enhanced coverage system */}
                <div className="info-box">
                  <h3>What this enhanced report helps you decide</h3>
                  <p>
                    The enhanced coverage analysis provides data-driven recommendations so administrators can make confident staffing decisions for the selected location and month. The report highlights:
                  </p>
                  <ul>
                    <li><strong>Which schedule type(s) to use</strong> — compares WEEKDAY, WEEKDAY_6_HOURS and TWO_DAYS_SATURDAY options and shows which mix best fills the detected gaps.</li>
                    <li><strong>How many assistants to hire</strong> — estimates the number of additional assistants required (and expected hours) to cover identified gap windows.</li>
                    <li><strong>How to optimize coverage</strong> — practical suggestions (e.g., part-time 4-hour shifts, shift swaps, cross-training) that maximize coverage with minimal hires.</li>
                    <li><strong>When additional staff is actually needed</strong> — clear triggers such as average coverage dropping below thresholds or total gap hours exceeding existing capacity.</li>
                  </ul>
                  <p className="muted">Tip: Generate the report for the current month to start — the recommendations update automatically when coverage gaps change.</p>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h2>Generate Monthly Report</h2>
                  {reportData && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <span style={{ 
                        fontSize: '0.875rem', 
                        color: '#666',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}>
                        <span style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor: '#28a745',
                          display: 'inline-block',
                          animation: 'pulse 2s infinite'
                        }}></span>
                        Last updated: {new Date().toLocaleTimeString()}
                      </span>
                      <button
                        onClick={() => handleGenerateReport(true)}
                        style={{
                          padding: '0.5rem',
                          background: 'none',
                          border: '1px solid #ddd',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}
                        title="Refresh data"
                      >
                        🔄 Refresh
                      </button>
                    </div>
                  )}
                </div>
                <div className="report-form">
                  <div className="report-form-row">
                    <div className="form-group">
                      <label>Location:</label>
                      <select
                        value={reportParams.location_id}
                        onChange={(e) =>
                          setReportParams({ ...reportParams, location_id: parseInt(e.target.value) })
                        }
                      >
                        <option value={9}>iCenter</option>
                        <option value={10}>Circular2</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Month:</label>
                      <select
                        value={reportParams.month}
                        onChange={(e) =>
                          setReportParams({ ...reportParams, month: parseInt(e.target.value) })
                        }
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
                          <option key={m} value={m}>
                            {new Date(2024, m - 1).toLocaleDateString('en-US', { month: 'long' })}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Year:</label>
                      <input
                        type="number"
                        value={reportParams.year}
                        onChange={(e) =>
                          setReportParams({ ...reportParams, year: parseInt(e.target.value) })
                        }
                        min="2024"
                        max="2030"
                      />
                    </div>
                  </div>
                  <div className="report-form-button">
                    <button
                      onClick={handleGenerateReport}
                      disabled={reportLoading}
                      className="btn-generate-report"
                    >
                      {reportLoading ? 'Generating...' : 'Generate Report'}
                    </button>
                  </div>
                </div>

                {reportData && (
                  <div className="report-results">
                    {/* Coverage Analysis Section */}
                    <div className="coverage-analysis" style={{ 
                      backgroundColor: '#f8f9fa',
                      padding: '1.5rem',
                      borderRadius: '8px',
                      marginBottom: '2rem',
                      border: '1px solid #e9ecef'
                    }}>
                      <h3 style={{ color: '#004E97', marginBottom: '1rem' }}>Coverage Analysis & Recommendations</h3>
                      
                      {(reportData.monthly_coverage || reportData.monthly_coverage_analyses) ? (
                        (reportData.monthly_coverage || reportData.monthly_coverage_analyses).map((cov, cIdx) => (
                          <div key={cIdx} style={{ marginBottom: '1.5rem' }}>
                            <h4 style={{ color: '#2c3e50', marginBottom: '0.5rem' }}>{cov.month_label || (cov.month && cov.year ? `${new Date(cov.year, cov.month - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}` : `Month ${cIdx + 1}`)}</h4>
                            <div style={{ marginBottom: '1rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                              <div style={{ padding: '1rem', backgroundColor: 'white', borderRadius: '6px', border: '1px solid #dee2e6' }}>
                                <div style={{ fontSize: '0.875rem', color: '#6c757d' }}>Total Gap Hours</div>
                                <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#dc3545' }}>
                                  {cov.total_gap_hours || 0} hours
                                </div>
                              </div>
                              <div style={{ padding: '1rem', backgroundColor: 'white', borderRadius: '6px', border: '1px solid #dee2e6' }}>
                                <div style={{ fontSize: '0.875rem', color: '#6c757d' }}>Coverage Percentage</div>
                                <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: (cov.current_coverage_percentage || 0) >= 80 ? '#28a745' : '#dc3545' }}>
                                  {cov.current_coverage_percentage || 0}%
                                </div>
                              </div>
                              <div style={{ padding: '1rem', backgroundColor: 'white', borderRadius: '6px', border: '1px solid #dee2e6' }}>
                                <div style={{ fontSize: '0.875rem', color: '#6c757d' }}>Uncovered Shifts</div>
                                <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#ffc107' }}>
                                  {cov.uncovered_shifts || 0} shifts
                                </div>
                              </div>
                            </div>

                            <div style={{ marginBottom: '1rem' }}>
                              <h4 style={{ color: '#2c3e50', marginBottom: '0.5rem' }}>Recommended Hiring Plan</h4>
                              {cov.recommendations && cov.recommendations.length > 0 ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                  {cov.recommendations.map((rec, idx) => (
                                    <div key={idx} style={{ 
                                      padding: '1rem',
                                      backgroundColor: 'white',
                                      borderRadius: '6px',
                                      border: '1px solid #dee2e6',
                                      boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                                    }}>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                        <div>
                                          <h5 style={{ color: '#004E97', marginBottom: '0.5rem' }}>{rec.schedule_type}</h5>
                                          <p style={{ fontSize: '0.9rem', color: '#495057' }}>{rec.description}</p>
                                        </div>
                                        <div style={{ 
                                          backgroundColor: '#e3f2fd',
                                          padding: '0.5rem 1rem',
                                          borderRadius: '4px',
                                          color: '#0d47a1'
                                        }}>
                                          Hire {rec.count} Assistant{rec.count !== 1 ? 's' : ''}
                                        </div>
                                      </div>
                                      <div style={{ 
                                        marginTop: '0.75rem',
                                        display: 'flex',
                                        gap: '1rem',
                                        fontSize: '0.875rem'
                                      }}>
                                        <span style={{ color: '#28a745' }}>✓ {rec.coverage_potential}% coverage potential</span>
                                        <span style={{ color: '#6c757d' }}>• {rec.hours_per_week || rec.hours_per_week}</span>
                                        {rec.cost_effective && <span style={{ color: '#28a745' }}>• Most cost-effective</span>}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div style={{ padding: '1rem', backgroundColor: '#d4edda', color: '#155724', borderRadius: '4px' }}>
                                  Current staffing levels are adequate. No additional hires needed at this time.
                                </div>
                              )}
                            </div>

                            {cov.optimization_tips && (
                              <div>
                                <h4 style={{ color: '#2c3e50', marginBottom: '0.5rem' }}>Optimization Tips</h4>
                                <ul style={{ 
                                  listStyle: 'none',
                                  padding: 0,
                                  display: 'grid',
                                  gap: '0.5rem'
                                }}>
                                  {cov.optimization_tips.map((tip, idx) => (
                                    <li key={idx} style={{
                                      padding: '0.75rem',
                                      backgroundColor: 'white',
                                      borderRadius: '4px',
                                      border: '1px solid #dee2e6',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '0.5rem'
                                    }}>
                                      <span style={{ color: '#004E97' }}>•</span>
                                      {tip}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        ))
                      ) : reportData.coverage_analysis ? (
                        <>
                          <div style={{ marginBottom: '1.5rem' }}>
                            <h4 style={{ color: '#2c3e50', marginBottom: '0.5rem' }}>Current Coverage Status</h4>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                              <div style={{ padding: '1rem', backgroundColor: 'white', borderRadius: '6px', border: '1px solid #dee2e6' }}>
                                <div style={{ fontSize: '0.875rem', color: '#6c757d' }}>Total Coverage Gaps</div>
                                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#dc3545' }}>
                                  {reportData.coverage_analysis.total_gaps || 0} gaps
                                </div>
                                <div style={{ fontSize: '0.75rem', color: '#6c757d', marginTop: '0.25rem' }}>
                                  {reportData.coverage_analysis.total_gap_hours || 0} total hours
                                </div>
                              </div>
                              <div style={{ padding: '1rem', backgroundColor: 'white', borderRadius: '6px', border: '1px solid #dee2e6' }}>
                                <div style={{ fontSize: '0.875rem', color: '#6c757d' }}>Coverage Percentage</div>
                                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: reportData.coverage_analysis.current_coverage_percentage >= 80 ? '#28a745' : reportData.coverage_analysis.current_coverage_percentage >= 70 ? '#ffc107' : '#dc3545' }}>
                                  {reportData.coverage_analysis.current_coverage_percentage || 0}%
                                </div>
                                <div style={{ fontSize: '0.75rem', color: '#6c757d', marginTop: '0.25rem' }}>
                                  {reportData.coverage_analysis.current_coverage_percentage < 70 ? 'Critical - Immediate action needed' : reportData.coverage_analysis.current_coverage_percentage < 80 ? 'Below target' : 'Adequate'}
                                </div>
                              </div>
                              <div style={{ padding: '1rem', backgroundColor: 'white', borderRadius: '6px', border: '1px solid #dee2e6' }}>
                                <div style={{ fontSize: '0.875rem', color: '#6c757d' }}>Uncovered Shifts</div>
                                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#ffc107' }}>
                                  {reportData.coverage_analysis.uncovered_shifts || 0} shifts
                                </div>
                              </div>
                              {reportData.coverage_analysis.weekdays_with_gaps !== undefined && (
                                <div style={{ padding: '1rem', backgroundColor: 'white', borderRadius: '6px', border: '1px solid #dee2e6' }}>
                                  <div style={{ fontSize: '0.875rem', color: '#6c757d' }}>Days with Gaps</div>
                                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#495057' }}>
                                    {reportData.coverage_analysis.weekdays_with_gaps || 0} weekdays
                                  </div>
                                  {reportData.coverage_analysis.saturdays_with_gaps > 0 && (
                                    <div style={{ fontSize: '0.75rem', color: '#6c757d', marginTop: '0.25rem' }}>
                                      {reportData.coverage_analysis.saturdays_with_gaps} Saturdays
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          <div style={{ marginBottom: '1.5rem' }}>
                            <h4 style={{ color: '#2c3e50', marginBottom: '0.75rem' }}>Recommended Hiring Plan</h4>
                            {reportData.coverage_analysis.recommendations && reportData.coverage_analysis.recommendations.length > 0 ? (
                              <>
                                <div style={{ 
                                  padding: '0.75rem', 
                                  backgroundColor: '#fff3cd', 
                                  border: '1px solid #ffc107',
                                  borderRadius: '4px',
                                  marginBottom: '1rem',
                                  fontSize: '0.9rem',
                                  color: '#856404'
                                }}>
                                  <strong>Action Required:</strong> Hire {reportData.coverage_analysis.recommendations[0].count} new student assistant{reportData.coverage_analysis.recommendations[0].count !== 1 ? 's' : ''} with schedule type <strong>{reportData.coverage_analysis.recommendations[0].schedule_type}</strong> to cover {reportData.coverage_analysis.recommendations[0].coverage_potential}% of gaps.
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                  {reportData.coverage_analysis.recommendations.map((rec, idx) => (
                                    <div key={idx} style={{ 
                                      padding: '1.25rem',
                                      backgroundColor: idx === 0 ? '#e3f2fd' : 'white',
                                      borderRadius: '6px',
                                      border: idx === 0 ? '2px solid #2196f3' : '1px solid #dee2e6',
                                      boxShadow: idx === 0 ? '0 2px 8px rgba(33, 150, 243, 0.2)' : '0 1px 3px rgba(0,0,0,0.1)'
                                    }}>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                                        <div style={{ flex: 1 }}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                            <h5 style={{ color: '#004E97', margin: 0, fontSize: '1.1rem' }}>
                                              {rec.schedule_type === 'WEEKDAY' ? 'WEEKDAY (4 hours/day)' :
                                               rec.schedule_type === 'WEEKDAY_6_HOURS' ? 'WEEKDAY_6_HOURS (6 hours/day)' :
                                               'TWO_DAYS_SATURDAY (2 weekdays + 2 Saturdays)'}
                                            </h5>
                                            {idx === 0 && (
                                              <span style={{ 
                                                backgroundColor: '#4caf50',
                                                color: 'white',
                                                padding: '0.25rem 0.5rem',
                                                borderRadius: '4px',
                                                fontSize: '0.75rem',
                                                fontWeight: 'bold'
                                              }}>
                                                RECOMMENDED
                                              </span>
                                            )}
                                          </div>
                                          <p style={{ fontSize: '0.9rem', color: '#495057', margin: 0 }}>
                                            {rec.description}
                                          </p>
                                        </div>
                                        <div style={{ 
                                          backgroundColor: idx === 0 ? '#2196f3' : '#e3f2fd',
                                          padding: '0.75rem 1.25rem',
                                          borderRadius: '6px',
                                          color: idx === 0 ? 'white' : '#0d47a1',
                                          fontWeight: 'bold',
                                          textAlign: 'center',
                                          minWidth: '140px'
                                        }}>
                                          <div style={{ fontSize: '0.75rem', opacity: 0.9 }}>Hire</div>
                                          <div style={{ fontSize: '1.25rem' }}>{rec.count} Assistant{rec.count !== 1 ? 's' : ''}</div>
                                          <div style={{ fontSize: '0.75rem', opacity: 0.9, marginTop: '0.25rem' }}>
                                            Assign: {rec.schedule_type}
                                          </div>
                                        </div>
                                      </div>
                                      <div style={{ 
                                        display: 'flex',
                                        flexWrap: 'wrap',
                                        gap: '1rem',
                                        fontSize: '0.875rem',
                                        paddingTop: '0.75rem',
                                        borderTop: '1px solid #e9ecef'
                                      }}>
                                        <span style={{ color: '#28a745', fontWeight: '500' }}>
                                          ✓ {rec.coverage_potential}% coverage potential
                                        </span>
                                        {rec.hours_per_day && (
                                          <span style={{ color: '#6c757d' }}>
                                            • {rec.hours_per_day} hours/day
                                          </span>
                                        )}
                                        {rec.weekday_hours && rec.saturday_hours && (
                                          <span style={{ color: '#6c757d' }}>
                                            • {rec.weekday_hours}h weekdays, {rec.saturday_hours}h Saturdays
                                          </span>
                                        )}
                                        {rec.cost_effective && (
                                          <span style={{ color: '#28a745', fontWeight: '500' }}>
                                            • Most cost-effective option
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </>
                            ) : (
                              <div style={{ padding: '1rem', backgroundColor: '#d4edda', color: '#155724', borderRadius: '4px' }}>
                                Current staffing levels are adequate. No additional hires needed at this time.
                              </div>
                            )}
                          </div>

                          <div>
                            <h4 style={{ color: '#2c3e50', marginBottom: '0.5rem' }}>Optimization Tips</h4>
                            <ul style={{ 
                              listStyle: 'none',
                              padding: 0,
                              display: 'grid',
                              gap: '0.5rem'
                            }}>
                              {reportData.coverage_analysis.current_coverage_percentage < 70 && (
                                <li style={{
                                  padding: '0.75rem',
                                  backgroundColor: '#f8d7da',
                                  borderRadius: '4px',
                                  border: '1px solid #f5c6cb',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.5rem',
                                  color: '#721c24'
                                }}>
                                  <span style={{ fontWeight: 'bold' }}>⚠️ Critical:</span>
                                  Coverage below 70% - Immediate hiring recommended. {reportData.coverage_analysis.total_gaps || 0} coverage gaps detected requiring {reportData.coverage_analysis.recommendations?.[0]?.count || 0} new student assistant{reportData.coverage_analysis.recommendations?.[0]?.count !== 1 ? 's' : ''} with schedule type <strong>{reportData.coverage_analysis.recommendations?.[0]?.schedule_type || 'WEEKDAY'}</strong>.
                                </li>
                              )}
                              {reportData.coverage_analysis.weekdays_with_gaps > 5 && (
                                <li style={{
                                  padding: '0.75rem',
                                  backgroundColor: '#fff3cd',
                                  borderRadius: '4px',
                                  border: '1px solid #ffc107',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.5rem',
                                  color: '#856404'
                                }}>
                                  <span style={{ fontWeight: 'bold' }}>📅 Multiple gaps detected:</span>
                                  {reportData.coverage_analysis.weekdays_with_gaps} weekdays have coverage gaps. Consider adjusting shift patterns or hiring additional staff with schedule type <strong>{reportData.coverage_analysis.recommendations?.[0]?.schedule_type || 'WEEKDAY'}</strong>.
                                </li>
                              )}
                              {reportData.coverage_analysis.total_gaps > 0 && reportData.coverage_analysis.recommendations && reportData.coverage_analysis.recommendations.length > 0 && (
                                <li style={{
                                  padding: '0.75rem',
                                  backgroundColor: '#d1ecf1',
                                  borderRadius: '4px',
                                  border: '1px solid #bee5eb',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.5rem',
                                  color: '#0c5460'
                                }}>
                                  <span style={{ fontWeight: 'bold' }}>💡 Hiring Recommendation:</span>
                                  To cover {reportData.coverage_analysis.total_gaps} gaps ({reportData.coverage_analysis.total_gap_hours} hours), hire <strong>{reportData.coverage_analysis.recommendations[0].count}</strong> student assistant{reportData.coverage_analysis.recommendations[0].count !== 1 ? 's' : ''} and assign them schedule type <strong>{reportData.coverage_analysis.recommendations[0].schedule_type}</strong>. This will provide {reportData.coverage_analysis.recommendations[0].coverage_potential}% coverage.
                                </li>
                              )}
                              {reportData.coverage_analysis.optimization_tips && reportData.coverage_analysis.optimization_tips.map((tip, idx) => (
                                <li key={idx} style={{
                                  padding: '0.75rem',
                                  backgroundColor: 'white',
                                  borderRadius: '4px',
                                  border: '1px solid #dee2e6',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.5rem'
                                }}>
                                  <span style={{ color: '#004E97' }}>•</span>
                                  {tip}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </>
                      ) : null}
                    </div>

                    {/* Regular Report Data */}
                    {reportData.summary?.total_students === 0 && reportData.students?.length === 0 ? (
                      <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: '#f5f5f5', borderRadius: '8px', marginTop: '1rem' }}>
                        <p style={{ fontSize: '1.1rem', color: '#666', marginBottom: '0.5rem' }}>No data available for this report</p>
                        <p style={{ fontSize: '0.9rem', color: '#999' }}>
                          There are no student assistants in this location for the selected month.
                          Create student assistants and generate schedules to see report data.
                        </p>
                      </div>
                    ) : (
                      <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                      <h3>Report Results</h3>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          onClick={async () => {
                            const locationName = reportParams.location_id === 9 ? 'iCenter' : 'Circular2';
                            try {
                              await exportToPDF(reportData, reportParams, locationName);
                            } catch (error) {
                              console.error('Error exporting PDF:', error);
                              alert('Error exporting PDF. Please try again.');
                            }
                          }}
                          className="btn-download"
                          style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                          title="Export to PDF (Choose save location if supported)"
                        >
                          📄 Export PDF
                        </button>
                        <button
                          onClick={async () => {
                            const locationName = reportParams.location_id === 9 ? 'iCenter' : 'Circular2';
                            try {
                              await exportToWord(reportData, reportParams, locationName);
                            } catch (error) {
                              console.error('Error exporting to Word:', error);
                              alert('Error exporting to Word. Please try again.');
                            }
                          }}
                          className="btn-download"
                          style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                          title="Export to Word"
                        >
                          📝 Export Word
                        </button>
                        <button
                          onClick={async () => {
                            const locationName = reportParams.location_id === 9 ? 'iCenter' : 'Circular2';
                            try {
                              await exportToCSV(reportData, reportParams, locationName);
                            } catch (error) {
                              console.error('Error exporting CSV:', error);
                              alert('Error exporting CSV. Please try again.');
                            }
                          }}
                          className="btn-download"
                          style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                          title="Export to CSV (Choose save location if supported)"
                        >
                          📊 Export CSV
                        </button>
                      </div>
                    </div>
                    {/* Only show summary if there's actual data */}
                    {reportData.summary && reportData.summary.total_students > 0 && (
                      <div className="report-summary">
                        <h4>Summary</h4>
                        <p>Total Students: {reportData.summary.total_students}</p>
                        <p>Students Checked In: {reportData.summary.students_checked_in}</p>
                        <p>Students with Absences: {reportData.summary.students_with_absences}</p>
                        <p>Total Hours Worked: {reportData.summary.total_hours_worked}</p>
                        <p>Total Shifts Scheduled: {reportData.summary.total_shifts_scheduled}</p>
                        <p>Total Shifts Attended: {reportData.summary.total_shifts_attended}</p>
                        {reportData.summary.library_closures > 0 && (
                          <p>Library Closures: {reportData.summary.library_closures}</p>
                        )}
                      </div>
                    )}

                    {/* Only show shortages if there are any */}
                    {reportData.shortages && reportData.shortages.length > 0 && reportData.shortages.some(s => s.type !== 'NO_SHORTAGES') && (
                      <div className="report-shortages">
                        <h4>Shortages & Alerts</h4>
                        {reportData.shortages
                          .filter(shortage => shortage.type !== 'NO_SHORTAGES')
                          .map((shortage, idx) => (
                            <div key={idx} className={`shortage-alert ${shortage.severity?.toLowerCase()}`}>
                              <strong>{shortage.type}:</strong> {shortage.message}
                            </div>
                          ))}
                      </div>
                    )}

                    {/* Only show student details if there are students */}
                    {reportData.students && reportData.students.length > 0 && (
                      <div className="report-students">
                        <h4>Student Details</h4>
                        <div className="table-container">
                          <table>
                            <thead>
                              <tr>
                                <th>Name</th>
                                <th>Total Shifts</th>
                                <th>Attended</th>
                                <th>Absences</th>
                                <th>Total Hours</th>
                                <th>Rating</th>
                              </tr>
                            </thead>
                            <tbody>
                              {reportData.students.map((student) => (
                                <tr key={student.stud_Assistance_id}>
                                  <td>{student.name}</td>
                                  <td>{student.total_shifts || 0}</td>
                                  <td>{student.attendance_records || 0}</td>
                                  <td>{student.absences || 0}</td>
                                  <td>{student.total_hours || 0} hrs</td>
                                  <td>
                                    <span className={`status-badge ${student.attendance_rating?.toLowerCase()}`}>
                                      {student.attendance_rating || 'N/A'}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Only show daily coverage if there's actual coverage data */}
                    {reportData.daily_coverage && reportData.daily_coverage.length > 0 && 
                     reportData.daily_coverage.some(day => day.scheduled_count > 0 || day.attended_count > 0) && (() => {
                      // Get today's date in local timezone (YYYY-MM-DD format)
                      const today = new Date();
                      const todayYear = today.getFullYear();
                      const todayMonth = today.getMonth();
                      const todayDay = today.getDate();
                      const todayStr = `${todayYear}-${String(todayMonth + 1).padStart(2, '0')}-${String(todayDay).padStart(2, '0')}`;
                      
                      // Show all days (don't filter), but we'll check if it's a future date for display
                      
                      return (
                        <div className="report-daily-coverage" style={{ marginTop: '2rem' }}>
                          <h4>Daily Coverage</h4>
                          {reportData.daily_coverage_error && (
                            <div style={{ padding: '0.75rem', backgroundColor: '#fff3cd', borderRadius: '4px', marginBottom: '1rem', color: '#856404' }}>
                              ⚠️ Warning: {reportData.daily_coverage_error}
                            </div>
                          )}
                          <p style={{ fontSize: '0.875rem', color: '#666', marginBottom: '1rem' }}>
                            Shows time slots, assistants present, gaps (times when no one was working), and overtime/under-coverage issues for each day of the month. Today is highlighted.
                          </p>
                          {reportData.daily_coverage.length === 0 ? (
                            <p style={{ padding: '1rem', backgroundColor: '#f5f5f5', borderRadius: '4px', color: '#666' }}>
                              No daily coverage data available for this month. This could mean there are no shifts scheduled for this location and month.
                            </p>
                          ) : (
                            <div className="table-container" style={{ maxHeight: '600px', overflowY: 'auto' }}>
                              <table style={{ fontSize: '0.875rem' }}>
                                <thead>
                                  <tr>
                                    <th>Date</th>
                                    <th>Day</th>
                                    <th>Time Slots & Assistants Present</th>
                                    <th>Gaps (No Coverage)</th>
                                    <th>Under-Coverage</th>
                                    <th>Late Clock-Ins</th>
                                    <th>Early Clock-Outs</th>
                                    <th>Overtime Issues</th>
                                    <th>Status</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {reportData.daily_coverage.map((day, idx) => {
                                    const isToday = day.date === todayStr;
                                    const isFuture = day.date > todayStr;
                                    return (
                                      <tr key={idx} style={{
                                        backgroundColor: isToday ? '#e3f2fd' : 
                                                        isFuture ? '#f9f9f9' :
                                                        day.is_closure ? '#fff3cd' : 
                                                        day.is_weekend ? '#f5f5f5' : 
                                                        day.gaps_count > 0 || day.under_coverage_count > 0 ? '#ffe6e6' : 
                                                        'white',
                                        borderLeft: isToday ? '4px solid #2196f3' : 'none',
                                        fontWeight: isToday ? 'bold' : 'normal',
                                        opacity: isFuture ? 0.6 : 1
                                      }}>
                                        <td>
                                          {new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                          {isToday && <span style={{ marginLeft: '0.5rem', color: '#2196f3', fontSize: '0.75rem' }}>(Today)</span>}
                                          {isFuture && <span style={{ marginLeft: '0.5rem', color: '#999', fontSize: '0.75rem' }}>(Upcoming)</span>}
                                        </td>
                                        <td>{day.day_name}</td>
                                        {isFuture ? (
                                          <>
                                            <td colSpan="5" style={{ textAlign: 'center', color: '#999', fontStyle: 'italic' }}>
                                              No data available for future dates
                                            </td>
                                          </>
                                        ) : (
                                          <>
                                  <td>
                                    <div style={{ fontSize: '0.75rem' }}>
                                      <strong>{day.coverage_percentage}%</strong> ({day.time_slots.filter(s => s.has_attended_coverage).length}/{day.time_slots.length} slots covered)
                                    </div>
                                    <details style={{ marginTop: '0.25rem' }}>
                                      <summary style={{ cursor: 'pointer', fontSize: '0.75rem', color: '#0066cc' }}>View Time Slots & Assistants</summary>
                                      <div style={{ marginTop: '0.5rem', padding: '0.5rem', background: '#f9f9f9', borderRadius: '4px', fontSize: '0.7rem' }}>
                                        {day.time_slots.map((slot, slotIdx) => (
                                          <div key={slotIdx} style={{ marginBottom: '0.25rem', padding: '0.25rem', borderLeft: slot.has_attended_coverage ? '3px solid #28a745' : slot.has_coverage ? '3px solid #ffc107' : '3px solid #dc3545' }}>
                                            <strong>{slot.time_range}:</strong> {slot.has_attended_coverage ? (
                                              <span>
                                                {slot.assistants.filter(a => a.attended).map(a => (
                                                  <div key={a.stud_Assistance_id} style={{ 
                                                    marginLeft: '0.5rem',
                                                    marginTop: '0.125rem',
                                                    padding: '0.25rem',
                                                    borderRadius: '3px',
                                                    backgroundColor: '#d4edda',
                                                    color: '#155724',
                                                    fontSize: '0.7rem',
                                                    display: 'inline-block'
                                                  }}>
                                                    <div><strong>{a.name}</strong> ✓</div>
                                                    {a.check_in_time && (
                                                      <div style={{ fontSize: '0.65rem', marginTop: '0.125rem' }}>
                                                        Clock In: {new Date(a.check_in_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                                      </div>
                                                    )}
                                                    {a.check_out_time && (
                                                      <div style={{ fontSize: '0.65rem' }}>
                                                        Clock Out: {new Date(a.check_out_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                                      </div>
                                                    )}
                                                    {a.check_in_time && !a.check_out_time && (
                                                      <div style={{ fontSize: '0.65rem', color: '#ff9800', fontWeight: 'bold' }}>
                                                        ⏳ Still Clocked In
                                                      </div>
                                                    )}
                                                  </div>
                                                ))}
                                              </span>
                                            ) : slot.has_coverage ? (
                                              <span style={{ color: '#856404' }}>
                                                Scheduled: {slot.assistants.map(a => a.name).join(', ')} ⚠ (Not attended)
                                              </span>
                                            ) : (
                                              <span style={{ color: '#dc3545', fontWeight: 'bold' }}>NO COVERAGE</span>
                                            )}
                                          </div>
                                        ))}
                                      </div>
                                    </details>
                                  </td>
                                  <td>
                                    {day.gaps_count > 0 ? (
                                      <div style={{ color: '#dc3545', fontSize: '0.75rem' }}>
                                        <strong>{day.gaps_count}</strong> gap(s)
                                        <details style={{ marginTop: '0.25rem' }}>
                                          <summary style={{ cursor: 'pointer', fontSize: '0.7rem' }}>View Gaps</summary>
                                          <div style={{ marginTop: '0.25rem', fontSize: '0.7rem' }}>
                                            {day.gaps.map((gap, gapIdx) => (
                                              <div key={gapIdx}>{gap}</div>
                                            ))}
                                          </div>
                                        </details>
                                      </div>
                                    ) : (
                                      <span style={{ color: '#28a745' }}>✓ None</span>
                                    )}
                                  </td>
                                  <td>
                                    {day.under_coverage_count > 0 ? (
                                      <div style={{ color: '#ffc107', fontSize: '0.75rem' }}>
                                        <strong>{day.under_coverage_count}</strong> slot(s)
                                        <details style={{ marginTop: '0.25rem' }}>
                                          <summary style={{ cursor: 'pointer', fontSize: '0.7rem' }}>View</summary>
                                          <div style={{ marginTop: '0.25rem', fontSize: '0.7rem' }}>
                                            {day.under_coverage_slots.map((slot, slotIdx) => (
                                              <div key={slotIdx}>{slot} - Scheduled but not attended</div>
                                            ))}
                                          </div>
                                        </details>
                                      </div>
                                    ) : (
                                      <span style={{ color: '#28a745' }}>✓ Adequate</span>
                                    )}
                                  </td>
                                  <td>
                                    {day.late_clock_ins && day.late_clock_ins.length > 0 ? (
                                      <div style={{ color: '#ff5722', fontSize: '0.75rem' }}>
                                        <strong>{day.late_clock_ins.length}</strong> late
                                        <details style={{ marginTop: '0.25rem' }}>
                                          <summary style={{ cursor: 'pointer', fontSize: '0.7rem' }}>View Details</summary>
                                          <div style={{ marginTop: '0.25rem', fontSize: '0.7rem' }}>
                                            {day.late_clock_ins.map((late, lateIdx) => (
                                              <div key={lateIdx} style={{ marginBottom: '0.25rem' }}>
                                                {late.assistant_name}: {late.minutes_late} min late (Scheduled: {late.scheduled_start}, Actual: {late.actual_clock_in})
                                              </div>
                                            ))}
                                          </div>
                                        </details>
                                      </div>
                                    ) : (
                                      <span style={{ color: '#28a745' }}>✓ None</span>
                                    )}
                                  </td>
                                  <td>
                                    {day.early_clock_outs && day.early_clock_outs.length > 0 ? (
                                      <div style={{ color: '#ff9800', fontSize: '0.75rem' }}>
                                        <strong>{day.early_clock_outs.length}</strong> early
                                        <details style={{ marginTop: '0.25rem' }}>
                                          <summary style={{ cursor: 'pointer', fontSize: '0.7rem' }}>View Details</summary>
                                          <div style={{ marginTop: '0.25rem', fontSize: '0.7rem' }}>
                                            {day.early_clock_outs.map((early, earlyIdx) => (
                                              <div key={earlyIdx} style={{ marginBottom: '0.25rem' }}>
                                                {early.assistant_name}: {early.minutes_early} min early (Scheduled: {early.scheduled_end}, Actual: {early.actual_clock_out})
                                              </div>
                                            ))}
                                          </div>
                                        </details>
                                      </div>
                                    ) : (
                                      <span style={{ color: '#28a745' }}>✓ None</span>
                                    )}
                                  </td>
                                  <td>
                                    {day.overtime_issues && day.overtime_issues.length > 0 ? (
                                      <div style={{ color: '#ff9800', fontSize: '0.75rem' }}>
                                        <strong>{day.overtime_issues.length}</strong> issue(s)
                                        <details style={{ marginTop: '0.25rem' }}>
                                          <summary style={{ cursor: 'pointer', fontSize: '0.7rem' }}>View Overtime</summary>
                                          <div style={{ marginTop: '0.25rem', fontSize: '0.7rem' }}>
                                            {day.overtime_issues.map((issue, issueIdx) => (
                                              <div key={issueIdx} style={{ marginBottom: '0.25rem' }}>
                                                {issue.assistant_name}: +{issue.overtime_hours}h (Scheduled: {issue.scheduled_hours}h, Actual: {issue.actual_hours}h)
                                              </div>
                                            ))}
                                          </div>
                                        </details>
                                      </div>
                                    ) : (
                                      <span style={{ color: '#28a745' }}>✓ None</span>
                                    )}
                                  </td>
                                  <td>
                                    {day.is_closure ? (
                                      <span className="badge closure">Closure</span>
                                    ) : day.is_weekend ? (
                                      <span style={{ color: '#666' }}>Weekend</span>
                                    ) : day.gaps_count > 0 || day.under_coverage_count > 0 || 
                                         (day.late_clock_ins && day.late_clock_ins.length > 0) || 
                                         (day.early_clock_outs && day.early_clock_outs.length > 0) ? (
                                      <span style={{ color: '#dc3545', fontWeight: 'bold' }}>⚠ Issues</span>
                                    ) : (
                                      <span style={{ color: '#28a745' }}>✓ Good</span>
                                    )}
                                  </td>
                                  </>
                                        )}
                                </tr>
                              );
                              })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                    </>
                    )}
                  </div>
                )}
              </div>
            )}
            {activeTab === 'closure' && (
              <div className="dashboard-content">
                {/* Student-Reported Closures Section */}
                {studentReportedClosures.length > 0 && (
                  <div className="section">
                    <h3>Student-Reported Closures (Pending Review)</h3>
                    <p className="info-text" style={{ fontSize: '0.875rem', color: '#666', marginBottom: '1rem' }}>
                      These closures were reported by students and are waiting for your review. You can log them into the system using the form below.
                    </p>
                    <div className="table-container">
                      <table>
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Location</th>
                            <th>Type</th>
                            <th>Reason</th>
                            <th>Reported By</th>
                          </tr>
                        </thead>
                        <tbody>
                          {studentReportedClosures.map((closure) => (
                            <tr key={closure.closure_id}>
                              <td>{new Date(closure.closure_date).toLocaleDateString()}</td>
                              <td>{closure.location?.name || 'N/A'}</td>
                              <td>
                                <span className="badge" style={{ 
                                  backgroundColor: '#f0f7ff', 
                                  color: '#0066cc',
                                  border: '1px solid #b3d9ff'
                                }}>
                                  {closure.closure_type}
                                </span>
                              </td>
                              <td>{closure.reason}</td>
                              <td>
                                {closure.reported_by_student?.name ? (
                                  <div>
                                    <div>{closure.reported_by_student.name}</div>
                                    <div style={{ fontSize: '0.8125rem', color: '#666' }}>
                                      {closure.reported_by_student.user?.email || 'N/A'}
                                    </div>
                                  </div>
                                ) : 'N/A'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
                
                <div className="section-header">
                  <h2>Report Library Closure/Disruption</h2>
                </div>
                <div className="section">
                  <p className="info-text">Report a library closure or disruption. This will automatically mark the date as a day off in all student schedules for the selected location(s). You can select "Both Locations" to apply the closure to iCenter and Circular 2 simultaneously. Closure days are not counted as absent days and are excluded from hours worked calculations.</p>
                  <form onSubmit={handleReportClosure} className="disruption-form">
                    <div className="form-group">
                      <label>Closure Date:</label>
                      <input
                        type="date"
                        value={closureForm.closure_date}
                        onChange={(e) =>
                          setClosureForm({ ...closureForm, closure_date: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Closure Type:</label>
                      <select
                        value={closureForm.closure_type}
                        onChange={(e) =>
                          setClosureForm({ ...closureForm, closure_type: e.target.value })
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
                      <label>Location:</label>
                      <select
                        value={closureForm.loc_id}
                        onChange={(e) =>
                          setClosureForm({ ...closureForm, loc_id: e.target.value })
                        }
                        required
                      >
                        <option value="both">Both Locations (iCenter & Circular 2)</option>
                        {locations.map((loc) => (
                          <option key={loc.location_id} value={loc.location_id}>
                            {loc.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Reason/Description:</label>
                      <textarea
                        value={closureForm.reason}
                        onChange={(e) =>
                          setClosureForm({ ...closureForm, reason: e.target.value })
                        }
                        required
                        rows="4"
                        placeholder="Describe the closure or disruption..."
                      />
                    </div>
                    <button type="submit" className="btn-submit" disabled={reportingClosure}>
                      {reportingClosure ? 'Reporting...' : 'Report Closure'}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;

