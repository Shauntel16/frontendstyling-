import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { attendanceService } from '../services/attendanceService';
import { scheduleService } from '../services/scheduleService';
import { leaveRequestService } from '../services/leaveRequestService';
import { shiftExchangeService } from '../services/shiftExchangeService';
import { studentAssistantService } from '../services/studentAssistantService';
import { reportService } from '../services/reportService';
import '../styles/Dashboard.css';
import '../styles/StudentDashboard.scss';

const StudentDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [user, setUser] = useState(null);
  const [studentLocationId, setStudentLocationId] = useState(null);
  
  // Data states
  const [schedule, setSchedule] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [pendingExchanges, setPendingExchanges] = useState([]);
  const [myExchanges, setMyExchanges] = useState([]);
  const [acceptExchangeId, setAcceptExchangeId] = useState(null);
  const [selectedReturnShift, setSelectedReturnShift] = useState('');
  const [loading, setLoading] = useState(false);
  const [clockedIn, setClockedIn] = useState(null);
  const [todayShifts, setTodayShifts] = useState([]);
  const [availableShifts, setAvailableShifts] = useState([]);

  // Form states
  const [leaveForm, setLeaveForm] = useState({
    leave_type: 'SICK',
    start_Date: '',
    end_date: '',
    reason: '',
  });
  const [uploadingProof, setUploadingProof] = useState({});
  const [myShifts, setMyShifts] = useState([]);
  const [studentsInLocation, setStudentsInLocation] = useState([]);
  const [shiftExchangeForm, setShiftExchangeForm] = useState({
    shiftFK_id: '',
    reason: '',
    requestType: 'broadcast', // 'broadcast' or 'specific'
    specific_assistant_id: '',
  });
  const [disruptionForm, setDisruptionForm] = useState({
    reason: '',
    closure_date: '',
    closure_type: 'OTHER',
    // No location field - admin will determine which location(s) when logging
  });
  const [timetableFile, setTimetableFile] = useState(null);
  const [uploadingTimetable, setUploadingTimetable] = useState(false);
  const [totalHoursWorked, setTotalHoursWorked] = useState(0);

  // Debug: Log user changes
  useEffect(() => {
    console.log('👤 Current user state:', user);
    console.log('👤 User name:', user?.name);
  }, [user]);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (!userData || JSON.parse(userData).role !== 'assistant') {
      navigate('/login');
      return;
    }
    const parsedUser = JSON.parse(userData);
    
    // Fetch student assistant name using getMyProfile
    const fetchStudentName = async () => {
      try {
        const studentRes = await studentAssistantService.getMyProfile();
        console.log('👤 getMyProfile response:', studentRes);
        
        // The response structure: { success: true, data: { name, stud_Assistance_id, email, ... } }
        const studentData = studentRes?.data || studentRes;
        
        if (studentData && studentData.name) {
          const studentName = studentData.name;
          console.log('✅ Found student name:', studentName);
          
          const updatedUser = { ...parsedUser, name: studentName };
          setUser(updatedUser);
          localStorage.setItem('user', JSON.stringify(updatedUser));
          console.log('✅ Successfully set user name:', studentName);
          
          // Also set location_id if available
          if (studentData.location_id) {
            setStudentLocationId(studentData.location_id);
          }
        } else {
          console.warn('⚠️ Name field not found in student data. Available fields:', Object.keys(studentData || {}));
          setUser(parsedUser);
        }
      } catch (error) {
        console.error('❌ Error fetching student name:', error);
        setUser(parsedUser);
      }
    };
    
    // Fetch student name first, then load overview
    fetchStudentName();
    loadOverview();
  }, [navigate]);

  // Reload data when switching to certain tabs to ensure fresh data
  useEffect(() => {
    if (activeTab === 'overview' || activeTab === 'schedule' || activeTab === 'attendance') {
      loadOverview();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // Auto-refresh data every 30 seconds for dynamic updates
  useEffect(() => {
    const refreshInterval = setInterval(() => {
      // Auto-refresh on tabs that show dynamic data
      if (activeTab === 'overview' || activeTab === 'schedule' || activeTab === 'attendance') {
        loadOverview();
      }
    }, 30000); // Refresh every 30 seconds

    // Cleanup interval on unmount or tab change
    return () => clearInterval(refreshInterval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const now = new Date();
      const [scheduleRes, attendanceRes, leavesRes, pendingRes, exchangesRes] = await Promise.all([
        scheduleService
          .getMySchedule(now.getMonth() + 1, now.getFullYear())
          .catch(() => ({ data: null })),
        attendanceService.getMyAttendance().catch(() => ({ data: [] })),
        leaveRequestService.getMyRequests().catch(() => ({ data: [] })),
        shiftExchangeService.getPending().catch(() => ({ data: [] })),
        shiftExchangeService.getMyExchanges().catch((error) => {
          console.error('❌ [FRONTEND] Error fetching my exchanges:', error);
          console.error('❌ [FRONTEND] Error response:', error.response?.data || error.response);
          console.error('❌ [FRONTEND] Error status:', error.response?.status);
          console.error('❌ [FRONTEND] Error message:', error.message);
          console.error('❌ [FRONTEND] Full error:', error);
          // Return structure that matches success response but with empty array
          return { 
            success: false,
            data: [],
            message: error.response?.data?.message || error.message || 'Failed to fetch exchanges'
          };
        }),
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
        
        // Parse exchanges response
        // Backend returns: { success: true, data: exchanges }
        // shiftExchangeService.getMyExchanges() returns response.data = { success: true, data: exchanges }
        // So exchangesRes = { success: true, data: exchanges }
        // Therefore exchangesRes.data = exchanges array
        console.log('🔍 [FRONTEND] Raw exchangesRes:', exchangesRes);
        console.log('🔍 [FRONTEND] exchangesRes.success:', exchangesRes.success);
        
        // Extract exchanges array - handle both success and error cases
        let finalExchanges = [];
        if (exchangesRes.success && exchangesRes.data) {
          finalExchanges = Array.isArray(exchangesRes.data) ? exchangesRes.data : [];
        } else if (Array.isArray(exchangesRes.data)) {
          finalExchanges = exchangesRes.data;
        } else if (exchangesRes.data?.data && Array.isArray(exchangesRes.data.data)) {
          finalExchanges = exchangesRes.data.data;
        }
        
        console.log('🔍 [FRONTEND] Final exchanges array length:', finalExchanges.length);
        if (finalExchanges.length > 0) {
          console.log('🔍 [FRONTEND] First exchange sample:', {
            id: finalExchanges[0].exchange_id || finalExchanges[0].id,
            requester_id: finalExchanges[0].requester_id,
            accepter_id: finalExchanges[0].accepter_id,
            status: finalExchanges[0].shift_Exchange_status || finalExchanges[0].status
          });
        } else {
          console.warn('⚠️ [FRONTEND] No exchanges found. Check backend console for 500 error details.');
        }
        
        setMyExchanges(finalExchanges);

      // Load shifts and students in location for shift exchange
      try {
        const [shiftsRes, studentsRes] = await Promise.all([
          studentAssistantService.getMyShifts().catch(() => ({ data: { data: [] } })),
          studentAssistantService.getStudentsInMyLocation().catch(() => ({ data: { data: [] } })),
        ]);
        setMyShifts((shiftsRes.data?.data || shiftsRes.data || []));
        setStudentsInLocation((studentsRes.data?.data || studentsRes.data || []));
      } catch (error) {
        console.error('Error loading shifts/students:', error);
      }

      // Get today's shifts and check attendance status
      const allShifts = myShifts || [];
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      // Filter today's shifts
      const todayShiftsList = allShifts.filter(shift => {
        const shiftDate = new Date(shift.shift_date);
        shiftDate.setHours(0, 0, 0, 0);
        return shiftDate.getTime() === today.getTime();
      });
      setTodayShifts(todayShiftsList);

      // Check if currently clocked in (find most recent active attendance)
      const attendanceArray = attendanceRes.data?.attendances || attendanceRes.data?.data?.attendances || attendanceRes.data || [];
      const todayAttendances = Array.isArray(attendanceArray) ? attendanceArray.filter((a) => {
        const attDate = new Date(a.work_date).toDateString();
        const todayStr = new Date().toDateString();
        return attDate === todayStr;
      }) : [];
      
      // Find active clock-in (no check_out_time)
      const activeAttendance = todayAttendances.find((a) => !a.check_out_time);
      setClockedIn(activeAttendance || null);

      // Calculate available shifts (shifts that haven't been completed)
      const completedShiftIds = todayAttendances
        .filter(att => att.check_out_time !== null)
        .map(att => att.shiftFK_id);
      
      const availableShiftsList = todayShiftsList.filter(shift => 
        !completedShiftIds.includes(shift.shift_id) && 
        !todayAttendances.find(att => att.shiftFK_id === shift.shift_id && !att.check_out_time)
      );
      setAvailableShifts(availableShiftsList);
    } catch (error) {
      console.error('Error loading data:', error);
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

  const handleUploadProof = async (leave_id, file) => {
    if (!file) return;

    setUploadingProof(prev => ({ ...prev, [leave_id]: true }));
    try {
      const response = await leaveRequestService.uploadProof(leave_id, file);
      alert('Proof uploaded successfully!');
      // Reload leave requests to show updated proof status
      loadOverview();
    } catch (error) {
      console.error('Error uploading proof:', error);
      alert(error.response?.data?.message || 'Failed to upload proof. Please try again.');
    } finally {
      setUploadingProof(prev => ({ ...prev, [leave_id]: false }));
    }
  };

  const getCurrentLocation = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by your browser.'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
          });
        },
        (error) => {
          let errorMessage = 'Unable to get your location. ';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage += 'Please allow location access to clock in/out.';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage += 'Location information is unavailable.';
              break;
            case error.TIMEOUT:
              errorMessage += 'Location request timed out.';
              break;
            default:
              errorMessage += 'An unknown error occurred.';
              break;
          }
          reject(new Error(errorMessage));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    });
  };

  const handleClockIn = async (shift_id, shiftLocationId = null) => {
    if (!shift_id) {
      alert('Shift ID is required');
      return;
    }
    try {
      // Get user's current location
      const location = await getCurrentLocation();
      
      // Get location_id from shift, schedule, or student record (in priority order)
      const locationId = shiftLocationId || 
                        studentLocationId || 
                        schedule?.location?.location_id || 
                        schedule?.loc_id || 
                        1;
      
      console.log('[CLOCK-IN] Using location_id:', locationId, 'from:', {
        shiftLocationId,
        studentLocationId,
        scheduleLocationId: schedule?.location?.location_id,
        scheduleLocId: schedule?.loc_id
      });
      
      const response = await attendanceService.clockIn(
        locationId, // Use student's actual location_id
        shift_id, // Required shift_id
        location.latitude,
        location.longitude
      );
      
      const distance = response.distance_from_location || 'Unknown';
      const shiftInfo = response.data?.shift ? ` for shift ${new Date(response.data.shift.start_time).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})} - ${new Date(response.data.shift.end_time).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}` : '';
      alert(`Clocked in successfully${shiftInfo}! You are ${distance} meters from the library.`);
      // Reload schedule and overview to update clock status
      const now = new Date();
      const scheduleRes = await scheduleService.getMySchedule(now.getMonth() + 1, now.getFullYear()).catch(() => ({ data: null }));
      setSchedule(scheduleRes.data);
      loadOverview();
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Error clocking in';
      alert(errorMessage);
      loadOverview(); // Refresh to show current state
    }
  };

  const handleClockOut = async (shift_id) => {
    if (!shift_id) {
      alert('Shift ID is required');
      return;
    }
    try {
      // Get user's current location
      const location = await getCurrentLocation();
      const response = await attendanceService.clockOut(
        shift_id, // Required shift_id
        location.latitude,
        location.longitude
      );
      
      const distance = response.distance_from_location || 'Unknown';
      alert(`Clocked out successfully! You were ${distance} meters from the library.`);
      // Reload schedule and overview to update clock status
      const now = new Date();
      const scheduleRes = await scheduleService.getMySchedule(now.getMonth() + 1, now.getFullYear()).catch(() => ({ data: null }));
      setSchedule(scheduleRes.data);
      loadOverview();
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Error clocking out';
      alert(errorMessage);
      loadOverview();
    }
  };

  const handleSubmitLeave = async (e) => {
    e.preventDefault();
    try {
      // Create leave request without proof - proof can be uploaded later if PENDING or APPROVED
      const response = await leaveRequestService.create(leaveForm, null);
      alert('Leave request submitted successfully! You can upload proof later if needed.');
      setLeaveForm({
        leave_type: 'SICK',
        start_Date: '',
        end_date: '',
        reason: '',
      });
      loadOverview();
    } catch (error) {
      alert(error.response?.data?.message || 'Error submitting leave request');
    }
  };

  const handleRespondExchange = async (exchange_id, status, return_shift_id = null) => {
    try {
      if (status === 'ACCEPTED' && !return_shift_id) {
        // Show shift selection modal
        setAcceptExchangeId(exchange_id);
        return;
      }
      
      const response = await shiftExchangeService.respond(exchange_id, status, return_shift_id);
      alert(status === 'ACCEPTED' 
        ? 'Shift exchange accepted! Your shifts have been swapped.'
        : 'Shift exchange rejected.');
      setAcceptExchangeId(null);
      setSelectedReturnShift('');
      loadOverview();
    } catch (error) {
      alert(error.response?.data?.message || 'Error responding to exchange');
      setAcceptExchangeId(null);
      setSelectedReturnShift('');
    }
  };

  const handleConfirmAccept = async () => {
    if (!selectedReturnShift) {
      alert('Please select a shift to give back to the requester');
      return;
    }
    await handleRespondExchange(acceptExchangeId, 'ACCEPTED', parseInt(selectedReturnShift));
  };

  const handleRequestShiftExchange = async (e) => {
    e.preventDefault();
    if (!shiftExchangeForm.shiftFK_id || !shiftExchangeForm.reason) {
      alert('Please select a shift and provide a reason');
      return;
    }
    if (shiftExchangeForm.requestType === 'specific' && !shiftExchangeForm.specific_assistant_id) {
      alert('Please select a student to send the request to');
      return;
    }
    
    try {
      const data = {
        shiftFK_id: parseInt(shiftExchangeForm.shiftFK_id),
        reason: shiftExchangeForm.reason,
        specific_assistant_id: shiftExchangeForm.requestType === 'specific' 
          ? parseInt(shiftExchangeForm.specific_assistant_id) 
          : null,
      };
      const response = await shiftExchangeService.request(data);
      alert('Shift exchange request sent successfully!');
      setShiftExchangeForm({
        shiftFK_id: '',
        reason: '',
        requestType: 'broadcast',
        specific_assistant_id: '',
      });
      loadOverview();
    } catch (error) {
      alert(error.response?.data?.message || 'Error requesting shift exchange');
    }
  };

  const handleReportDisruption = async (e) => {
    e.preventDefault();
    if (!disruptionForm.reason || !disruptionForm.closure_date) {
      alert('Please provide a reason and date');
      return;
    }
    
    try {
      // Student reports disruption without location - admin will determine location(s) when logging
      const reportData = {
        reason: disruptionForm.reason,
        closure_date: disruptionForm.closure_date,
        closure_type: disruptionForm.closure_type,
        // No loc_id or locations - admin will set this when they log it
      };
      
      const response = await reportService.reportDisruption(reportData);
      
      alert('Disruption reported successfully! Admin will review and log it for the appropriate location(s).');
      setDisruptionForm({
        reason: '',
        closure_date: '',
        closure_type: 'OTHER',
      });
      loadOverview();
    } catch (error) {
      alert(error.response?.data?.message || 'Error reporting disruption');
    }
  };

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

  const renderOverview = () => (
    <div className="dashboard-content">
      <h2 style={{ marginBottom: '20px', fontSize: '24px', fontWeight: 600, color: '#1f2937' }}>
        Welcome back , {user?.name || 'Student Assistant'}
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

  return (
    <div className="dashboard">
      <div className="sidebar">
        <h2>Student Dashboard</h2>
        <div className="user-info">
          <p>Student Assistant</p>
          <p className="user-email">{user?.email || 'Student Assistant'}</p>
        </div>
        <nav>
          <button
            className={activeTab === 'overview' ? 'active' : ''}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            className={activeTab === 'schedule' ? 'active' : ''}
            onClick={() => setActiveTab('schedule')}
          >
            Schedule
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
            className={activeTab === 'timetable' ? 'active' : ''}
            onClick={() => setActiveTab('timetable')}
          >
            Upload Timetable
          </button>
          <button
            className={activeTab === 'disruption' ? 'active' : ''}
            onClick={() => setActiveTab('disruption')}
          >
            Report Disruption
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
            {activeTab === 'schedule' && 'My Schedule'}
            {activeTab === 'attendance' && 'My Attendance'}
            {activeTab === 'leaves' && 'Leave Requests'}
            {activeTab === 'exchanges' && 'Shift Exchanges'}
            {activeTab === 'timetable' && 'Upload Class Timetable'}
            {activeTab === 'disruption' && 'Report Library Disruption'}
          </h1>
        </div>

        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <>
            {activeTab === 'overview' && renderOverview()}
            {activeTab === 'schedule' && (
              <div className="dashboard-content">
                <div className="section-header">
                  <h2>My Schedule</h2>
                </div>
                {schedule ? (
                  <div className="section">
                    <div className="schedule-legend" style={{ marginBottom: '1rem', padding: '0.75rem', background: '#fafafa', borderRadius: '6px', fontSize: '0.875rem' }}>
                      <strong>Legend:</strong>{' '}
                      <span className="badge holiday" style={{ marginLeft: '0.5rem' }}>Holiday</span>
                      <span className="badge closure" style={{ marginLeft: '0.5rem' }}>Library Closure</span>
                      <span className="badge" style={{ marginLeft: '0.5rem', background: '#dbeafe', color: '#004E97', border: '1px solid #93c5fd' }}>Sick Leave</span>
                      <span className="badge" style={{ marginLeft: '0.5rem', background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}>Day Off</span>
                      <span className="badge" style={{ marginLeft: '0.5rem', background: '#fee2e2', color: '#991b1b', border: '1px solid #fecaca' }}>Maternity</span>
                      <span className="badge" style={{ marginLeft: '0.5rem', background: '#bfdbfe', color: '#004E97', border: '1px solid #93c5fd' }}>Family Responsibility</span>
                    </div>
                    <div className="schedule-calendar">
                      {schedule.shifts?.map((shift) => {
                        const shiftDate = new Date(shift.shift_date);
                        shiftDate.setHours(0, 0, 0, 0);
                        
                        // Get today's date (normalized to midnight)
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);
                        
                        // Check if shift is today or in the future
                        const isCurrentOrFuture = shiftDate.getTime() >= today.getTime();
                        
                        // Check if this shift date falls within any leave request
                        const leaveRequest = schedule.leaveRequests?.find((leave) => {
                          const leaveStart = new Date(leave.start_Date);
                          leaveStart.setHours(0, 0, 0, 0);
                          const leaveEnd = new Date(leave.end_date);
                          leaveEnd.setHours(23, 59, 59, 999);
                          return shiftDate >= leaveStart && shiftDate <= leaveEnd;
                        });

                        // Find accepted shift exchanges related to this shift
                        // Scenario 1: I requested an exchange - this is my original shift I gave away
                        const exchangeAsRequester = schedule.acceptedExchanges?.find(
                          (ex) => ex.shifts?.shift_id === shift.shift_id && ex.requester_id === parseInt(user?.id)
                        );
                        
                        // Scenario 2: I'm the requester and this is the return shift I received
                        const receivedReturnShift = schedule.acceptedExchanges?.find(
                          (ex) => ex.return_shift?.shift_id === shift.shift_id && ex.requester_id === parseInt(user?.id)
                        );
                        
                        // Scenario 3: I accepted an exchange - this is the shift I received from requester
                        const exchangeAsAccepterReceived = schedule.acceptedExchanges?.find(
                          (ex) => ex.shifts?.shift_id === shift.shift_id && ex.accepter_id === parseInt(user?.id)
                        );
                        
                        // Scenario 4: I accepted an exchange - this is my shift that I gave back
                        const exchangeAsAccepterGiven = schedule.acceptedExchanges?.find(
                          (ex) => ex.return_shift?.shift_id === shift.shift_id && ex.accepter_id === parseInt(user?.id)
                        );

                        return (
                          <div key={shift.shift_id} className="shift-card">
                            <div className="shift-date">
                              {new Date(shift.shift_date).toLocaleDateString('en-US', {
                                weekday: 'long',
                                year: 'numeric',
                                month: 'long',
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
                            <div className="shift-badges">
                              {shift.is_holiday && (
                                <span className="badge holiday">Holiday</span>
                              )}
                              {shift.is_library_closure && (
                                <span className="badge closure">Library Closure</span>
                              )}
                              {leaveRequest && (
                                <span 
                                  className="badge" 
                                  style={{
                                    background: leaveRequest.leave_type === 'SICK' ? '#dbeafe' : 
                                               leaveRequest.leave_type === 'DAY_OFF' ? '#fef3c7' :
                                               leaveRequest.leave_type === 'MATERNITY_LEAVE' ? '#fee2e2' :
                                               '#bfdbfe',
                                    color: leaveRequest.leave_type === 'SICK' ? '#004E97' :
                                           leaveRequest.leave_type === 'DAY_OFF' ? '#92400e' :
                                           leaveRequest.leave_type === 'MATERNITY_LEAVE' ? '#991b1b' :
                                           '#004E97',
                                    border: `1px solid ${
                                      leaveRequest.leave_type === 'SICK' ? '#93c5fd' :
                                      leaveRequest.leave_type === 'DAY_OFF' ? '#fde68a' :
                                      leaveRequest.leave_type === 'MATERNITY_LEAVE' ? '#fecaca' :
                                      '#93c5fd'
                                    }`,
                                  }}
                                >
                                  {leaveRequest.leave_type === 'SICK' ? 'Sick Leave' :
                                   leaveRequest.leave_type === 'DAY_OFF' ? 'Day Off' :
                                   leaveRequest.leave_type === 'MATERNITY_LEAVE' ? 'Maternity Leave' :
                                   'Family Responsibility'}
                                  {leaveRequest.isGranted === 'PENDING' && ' (Pending)'}
                                </span>
                              )}
                            </div>
                            
                            {/* Display shift exchange information - only for accepted exchanges */}
                            
                            {/* Scenario 1: I requested - this is my original shift I gave away */}
                            {exchangeAsRequester && exchangeAsRequester.accepter && (
                              <div style={{
                                marginTop: '0.75rem',
                                padding: '0.75rem',
                                background: '#e8f5e9',
                                border: '1px solid #81c784',
                                borderRadius: '4px',
                                fontSize: '0.875rem',
                              }}>
                                <div style={{ fontWeight: '500', color: '#2e7d32', marginBottom: '0.25rem' }}>
                                  ↻ Shift Exchanged
                                </div>
                                <div style={{ color: '#555', fontSize: '0.8125rem' }}>
                                  Accepted by: <strong>{exchangeAsRequester.accepter.name}</strong>
                                </div>
                                {exchangeAsRequester.return_shift && (
                                  <div style={{ color: '#555', fontSize: '0.8125rem', marginTop: '0.25rem' }}>
                                    Your new shift: <strong>
                                      {new Date(exchangeAsRequester.return_shift.shift_date).toLocaleDateString('en-US', {
                                        month: 'short',
                                        day: 'numeric',
                                      })} {' '}
                                      {new Date(exchangeAsRequester.return_shift.start_time).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })} - {new Date(exchangeAsRequester.return_shift.end_time).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })}
                                    </strong>
                                  </div>
                                )}
                              </div>
                            )}
                            
                            {/* Scenario 2: I requested - this is the return shift I received */}
                            {receivedReturnShift && receivedReturnShift.accepter && (
                              <div style={{
                                marginTop: '0.75rem',
                                padding: '0.75rem',
                                background: '#e3f2fd',
                                border: '1px solid #64b5f6',
                                borderRadius: '4px',
                                fontSize: '0.875rem',
                              }}>
                                <div style={{ fontWeight: '500', color: '#1565c0', marginBottom: '0.25rem' }}>
                                  ↻ Received from Exchange
                                </div>
                                <div style={{ color: '#555', fontSize: '0.8125rem' }}>
                                  Exchanged with: <strong>{receivedReturnShift.accepter.name}</strong>
                                </div>
                                {receivedReturnShift.shifts && (
                                  <div style={{ color: '#555', fontSize: '0.8125rem', marginTop: '0.25rem' }}>
                                    Your original shift (given away): <strong>
                                      {new Date(receivedReturnShift.shifts.shift_date).toLocaleDateString('en-US', {
                                        month: 'short',
                                        day: 'numeric',
                                      })} {' '}
                                      {new Date(receivedReturnShift.shifts.start_time).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })} - {new Date(receivedReturnShift.shifts.end_time).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })}
                                    </strong>
                                  </div>
                                )}
                              </div>
                            )}
                            
                            {/* Scenario 3: I accepted - this is the shift I received from requester */}
                            {exchangeAsAccepterReceived && exchangeAsAccepterReceived.requester && (
                              <div style={{
                                marginTop: '0.75rem',
                                padding: '0.75rem',
                                background: '#fff3e0',
                                border: '1px solid #ffb74d',
                                borderRadius: '4px',
                                fontSize: '0.875rem',
                              }}>
                                <div style={{ fontWeight: '500', color: '#e65100', marginBottom: '0.25rem' }}>
                                  ↻ Accepted Exchange
                                </div>
                                <div style={{ color: '#555', fontSize: '0.8125rem' }}>
                                  Exchanged with: <strong>{exchangeAsAccepterReceived.requester.name}</strong>
                                </div>
                                {exchangeAsAccepterReceived.return_shift && (
                                  <div style={{ color: '#555', fontSize: '0.8125rem', marginTop: '0.25rem' }}>
                                    Your shift given in return: <strong>
                                      {new Date(exchangeAsAccepterReceived.return_shift.shift_date).toLocaleDateString('en-US', {
                                        month: 'short',
                                        day: 'numeric',
                                      })} {' '}
                                      {new Date(exchangeAsAccepterReceived.return_shift.start_time).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })} - {new Date(exchangeAsAccepterReceived.return_shift.end_time).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })}
                                    </strong>
                                  </div>
                                )}
                              </div>
                            )}
                            
                            {/* Scenario 4: I accepted - this is my shift that I gave back */}
                            {exchangeAsAccepterGiven && exchangeAsAccepterGiven.requester && (
                              <div style={{
                                marginTop: '0.75rem',
                                padding: '0.75rem',
                                background: '#fce4ec',
                                border: '1px solid #f48fb1',
                                borderRadius: '4px',
                                fontSize: '0.875rem',
                              }}>
                                <div style={{ fontWeight: '500', color: '#880e4f', marginBottom: '0.25rem' }}>
                                  ↻ Given in Exchange
                                </div>
                                <div style={{ color: '#555', fontSize: '0.8125rem' }}>
                                  Exchanged with: <strong>{exchangeAsAccepterGiven.requester.name}</strong>
                                </div>
                                {exchangeAsAccepterGiven.shifts && (
                                  <div style={{ color: '#555', fontSize: '0.8125rem', marginTop: '0.25rem' }}>
                                    Shift you received: <strong>
                                      {new Date(exchangeAsAccepterGiven.shifts.shift_date).toLocaleDateString('en-US', {
                                        month: 'short',
                                        day: 'numeric',
                                      })} {' '}
                                      {new Date(exchangeAsAccepterGiven.shifts.start_time).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })} - {new Date(exchangeAsAccepterGiven.shifts.end_time).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })}
                                    </strong>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Clock In/Out Buttons - Only show for current date and future dates */}
                            {shift.clock_status && isCurrentOrFuture && (
                              <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #e5e5e5' }}>
                                {shift.clock_status.is_completed ? (
                                  <div style={{ 
                                    padding: '0.5rem', 
                                    background: '#e8f5e9', 
                                    borderRadius: '4px', 
                                    fontSize: '0.875rem',
                                    color: '#2e7d32',
                                    textAlign: 'center'
                                  }}>
                                    ✓ Completed
                                    {shift.clock_status.check_in_time && (
                                      <div style={{ fontSize: '0.75rem', marginTop: '0.25rem', color: '#555' }}>
                                        {new Date(shift.clock_status.check_in_time).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})} - {shift.clock_status.check_out_time && new Date(shift.clock_status.check_out_time).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
                                      </div>
                                    )}
                                  </div>
                                ) : shift.clock_status.can_clock_in ? (
                                  <button 
                                    className="btn-clock-in" 
                                    onClick={() => {
                                      // Get location_id from schedule (already loaded)
                                      const locId = schedule?.location?.location_id || schedule?.loc_id || studentLocationId || 1;
                                      handleClockIn(shift.shift_id, locId);
                                    }}
                                    style={{ width: '100%', padding: '0.5rem', fontSize: '0.875rem' }}
                                  >
                                    📍 Clock In
                                  </button>
                                ) : shift.clock_status.can_clock_out ? (
                                  <div>
                                    <div style={{ 
                                      fontSize: '0.75rem', 
                                      color: '#666', 
                                      marginBottom: '0.5rem',
                                      textAlign: 'center'
                                    }}>
                                      Clocked in: {shift.clock_status.check_in_time && new Date(shift.clock_status.check_in_time).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
                                    </div>
                                    <button 
                                      className="btn-clock-out" 
                                      onClick={() => handleClockOut(shift.shift_id)}
                                      style={{ width: '100%', padding: '0.5rem', fontSize: '0.875rem' }}
                                    >
                                      📍 Clock Out
                                    </button>
                                  </div>
                                ) : shift.clock_status.reason ? (
                                  <div style={{ 
                                    padding: '0.5rem', 
                                    background: '#fff3cd', 
                                    borderRadius: '4px', 
                                    fontSize: '0.75rem',
                                    color: '#856404',
                                    textAlign: 'center'
                                  }}>
                                    {shift.clock_status.reason}
                                  </div>
                                ) : null}
                              </div>
                            )}
                            {/* Show message for past dates */}
                            {shift.clock_status && !isCurrentOrFuture && (
                              <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #e5e5e5' }}>
                                {shift.clock_status.is_completed ? (
                                  <div style={{ 
                                    padding: '0.5rem', 
                                    background: '#e8f5e9', 
                                    borderRadius: '4px', 
                                    fontSize: '0.875rem',
                                    color: '#2e7d32',
                                    textAlign: 'center'
                                  }}>
                                    ✓ Completed
                                    {shift.clock_status.check_in_time && (
                                      <div style={{ fontSize: '0.75rem', marginTop: '0.25rem', color: '#555' }}>
                                        {new Date(shift.clock_status.check_in_time).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})} - {shift.clock_status.check_out_time && new Date(shift.clock_status.check_out_time).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div style={{ 
                                    padding: '0.5rem', 
                                    background: '#f5f5f5', 
                                    borderRadius: '4px', 
                                    fontSize: '0.75rem',
                                    color: '#666',
                                    textAlign: 'center'
                                  }}>
                                    Past date - Clock in/out unavailable
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <p>No schedule found. Please contact your administrator.</p>
                )}
              </div>
            )}
            {activeTab === 'attendance' && (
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
            )}
            {activeTab === 'leaves' && (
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
                          // Can upload proof only if status is PENDING or APPROVED
                          // Cannot upload if DECLINED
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
            )}
            {activeTab === 'exchanges' && (
              <div className="dashboard-content">
                <div className="section-header">
                  <h2>Shift Exchanges</h2>
                </div>

                <div className="section">
                  <h3>Request Shift Exchange</h3>
                  <form onSubmit={handleRequestShiftExchange} className="exchange-form">
                    <div className="form-group">
                      <label>Select Shift to Exchange:</label>
                      <select
                        value={shiftExchangeForm.shiftFK_id}
                        onChange={(e) =>
                          setShiftExchangeForm({ ...shiftExchangeForm, shiftFK_id: e.target.value })
                        }
                        required
                      >
                        <option value="">-- Select a shift --</option>
                        {myShifts.length === 0 ? (
                          <option value="">No shifts available</option>
                        ) : (
                          myShifts.map((shift) => {
                            const startTime = new Date(shift.start_time);
                            const endTime = new Date(shift.end_time);
                            const hours = (endTime - startTime) / (1000 * 60 * 60);
                            return (
                              <option key={shift.shift_id} value={shift.shift_id}>
                                {shift.shift_date_formatted} - {startTime.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})} to {endTime.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})} ({hours.toFixed(1)}h)
                              </option>
                            );
                          })
                        )}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Reason for Exchange:</label>
                      <textarea
                        value={shiftExchangeForm.reason}
                        onChange={(e) =>
                          setShiftExchangeForm({ ...shiftExchangeForm, reason: e.target.value })
                        }
                        required
                        rows="3"
                        placeholder="Explain why you need to exchange this shift..."
                      />
                    </div>
                    <div className="form-group">
                      <label>Send Request To:</label>
                      <select
                        value={shiftExchangeForm.requestType === 'specific' && shiftExchangeForm.specific_assistant_id 
                          ? `specific_${shiftExchangeForm.specific_assistant_id}` 
                          : shiftExchangeForm.requestType}
                        onChange={(e) => {
                          const value = e.target.value;
                          if (value === 'broadcast') {
                            setShiftExchangeForm({ 
                              ...shiftExchangeForm, 
                              requestType: 'broadcast', 
                              specific_assistant_id: '' 
                            });
                          } else if (value.startsWith('specific_')) {
                            const assistantId = value.replace('specific_', '');
                            setShiftExchangeForm({ 
                              ...shiftExchangeForm, 
                              requestType: 'specific',
                              specific_assistant_id: assistantId
                            });
                          }
                        }}
                        required
                      >
                        <option value="broadcast">Broadcast to all students in my location</option>
                        {studentsInLocation.map((student) => (
                          <option key={student.stud_Assistance_id} value={`specific_${student.stud_Assistance_id}`}>
                            Send to {student.name} ({student.user?.email})
                          </option>
                        ))}
                      </select>
                    </div>
                    <button type="submit" className="btn-submit">Request Shift Exchange</button>
                  </form>
                </div>

                <div className="section">
                  <h3>Pending Exchange Requests (I Can Accept)</h3>
                  {pendingExchanges.length === 0 ? (
                    <p>No pending exchange requests</p>
                  ) : (
                    <div className="table-container">
                      <table>
                        <thead>
                          <tr>
                            <th>Requester</th>
                            <th>Requested Shift</th>
                            <th>Reason</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pendingExchanges.map((exchange) => {
                            const shiftDate = exchange.shifts?.shift_date 
                              ? new Date(exchange.shifts.shift_date) 
                              : null;
                            const startTime = exchange.shifts?.start_time 
                              ? new Date(exchange.shifts.start_time) 
                              : null;
                            const endTime = exchange.shifts?.end_time 
                              ? new Date(exchange.shifts.end_time) 
                              : null;
                            const exchangeId = exchange.exchange_id || exchange.id;
                            const isAccepting = acceptExchangeId === exchangeId;
                            
                            return (
                              <tr key={exchange.exchange_id || exchange.id}>
                                <td>{exchange.requester?.name || 'N/A'}</td>
                                <td>
                                  {shiftDate && startTime && endTime ? (
                                    <div>
                                      <div>{shiftDate.toLocaleDateString('en-US', {
                                        weekday: 'short',
                                        month: 'short',
                                        day: 'numeric',
                                      })}</div>
                                      <div style={{ fontSize: '0.8125rem', color: '#666' }}>
                                        {startTime.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})} - {endTime.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
                                      </div>
                                    </div>
                                  ) : 'N/A'}
                                </td>
                                <td>{exchange.reason || 'N/A'}</td>
                                <td>
                                  {isAccepting ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                      <select
                                        value={selectedReturnShift}
                                        onChange={(e) => setSelectedReturnShift(e.target.value)}
                                        style={{ padding: '0.375rem', fontSize: '0.8125rem', borderRadius: '4px', border: '1px solid #e5e5e5' }}
                                      >
                                        <option value="">-- Select your shift to give back --</option>
                                        {myShifts
                                          .filter(shift => {
                                            // Don't allow selecting the same shift they're receiving
                                            return shift.shift_id !== exchange.shiftFK_id;
                                          })
                                          .map((shift) => {
                                            const sDate = new Date(shift.shift_date);
                                            const sStart = new Date(shift.start_time);
                                            const sEnd = new Date(shift.end_time);
                                            const hours = (sEnd - sStart) / (1000 * 60 * 60);
                                            return (
                                              <option key={shift.shift_id} value={shift.shift_id}>
                                                {shift.shift_date_formatted} - {sStart.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})} to {sEnd.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})} ({hours.toFixed(1)}h)
                                              </option>
                                            );
                                          })}
                                      </select>
                                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <button
                                          className="btn-approve"
                                          onClick={handleConfirmAccept}
                                          disabled={!selectedReturnShift}
                                        >
                                          Confirm Accept
                                        </button>
                                        <button
                                          className="btn-decline"
                                          onClick={() => {
                                            setAcceptExchangeId(null);
                                            setSelectedReturnShift('');
                                          }}
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <>
                                      <button
                                        className="btn-approve"
                                        onClick={() => handleRespondExchange(exchange.exchange_id || exchange.id, 'ACCEPTED')}
                                      >
                                        Accept
                                      </button>
                                      <button
                                        className="btn-decline"
                                        onClick={() => handleRespondExchange(exchange.exchange_id || exchange.id, 'REJECTED')}
                                      >
                                        Reject
                                      </button>
                                    </>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="section">
                  <h3>My Requested Exchanges</h3>
                  <p style={{ fontSize: '0.875rem', color: '#666', marginBottom: '1rem' }}>
                    All exchanges I've requested (pending, accepted, or rejected)
                  </p>
                  {(() => {
                    // Debug: Log current state
                    console.log('🔍 [My Requested Exchanges] Current user:', user);
                    console.log('🔍 [My Requested Exchanges] All myExchanges:', myExchanges);
                    console.log('🔍 [My Requested Exchanges] myExchanges length:', myExchanges?.length || 0);
                    
                    // Get user ID - should be the stud_Assistance_id
                    const userId = user?.id;
                    console.log('🔍 [My Requested Exchanges] User ID:', userId);
                    
                    // Filter all exchanges where this student is the requester
                    const requestedExchanges = (myExchanges || []).filter(exchange => {
                      if (!exchange) return false;
                      // Handle both number and string comparisons
                      const requesterId = parseInt(exchange.requester_id);
                      const currentUserId = parseInt(userId);
                      const matches = requesterId === currentUserId && !isNaN(requesterId) && !isNaN(currentUserId);
                      if (matches) {
                        const exchangeId = exchange.exchange_id || exchange.id;
                        console.log('✅ [My Requested Exchanges] Match found - Exchange ID:', exchangeId);
                      }
                      return matches;
                    });
                    
                    console.log('🔍 [My Requested Exchanges] Filtered requestedExchanges:', requestedExchanges.length);
                    
                    return (
                      <div className="table-container">
                        <table>
                          <thead>
                            <tr>
                              <th>Sent To</th>
                              <th>Requested Shift</th>
                              <th>Return Shift (If Accepted)</th>
                              <th>Accepter</th>
                              <th>Reason</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {requestedExchanges.length > 0 ? (
                              requestedExchanges.map((exchange) => {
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
                            
                            // Determine who the request was sent to
                            // If specific_assistant_id exists, it was sent to a specific person
                            // Otherwise it was broadcast to all in location
                            let sentTo = 'All in location';
                            if (exchange.specific_assistant_id) {
                              // Try to find the specific assistant in the studentsInLocation list
                              const specificStudent = studentsInLocation.find(
                                s => s.stud_Assistance_id === exchange.specific_assistant_id
                              );
                              if (specificStudent) {
                                sentTo = `${specificStudent.name} (${specificStudent.user?.email || 'email not available'})`;
                              } else if (exchange.accepter?.name) {
                                // If accepted, we can show accepter name even if not in current location list
                                sentTo = `${exchange.accepter.name}`;
                              } else {
                                sentTo = 'Specific student (pending)';
                              }
                            }
                            
                            return (
                              <tr key={exchange.exchange_id || exchange.id}>
                                <td>{sentTo}</td>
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
                                  {(exchange.shift_Exchange_status || exchange.status) === 'ACCEPTED' && returnShiftDate && returnStart && returnEnd ? (
                                    <div>
                                      <div style={{ fontWeight: '500', color: '#007bff' }}>Your New Shift:</div>
                                      <div>{returnShiftDate.toLocaleDateString('en-US', {
                                        weekday: 'short',
                                        month: 'short',
                                        day: 'numeric',
                                      })}</div>
                                      <div style={{ fontSize: '0.8125rem', color: '#666' }}>
                                        {returnStart.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})} - {returnEnd.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
                                      </div>
                                    </div>
                                  ) : (exchange.shift_Exchange_status || exchange.status) === 'ACCEPTED' ? (
                                    <span style={{ color: '#666' }}>Not provided</span>
                                  ) : (
                                    <span style={{ color: '#999' }}>-</span>
                                  )}
                                </td>
                                <td>
                                  {exchange.accepter?.name ? (
                                    <div>
                                      <div>{exchange.accepter.name}</div>
                                      {exchange.accepter.user?.email && (
                                        <div style={{ fontSize: '0.8125rem', color: '#666' }}>
                                          {exchange.accepter.user.email}
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <span style={{ color: '#999' }}>Pending</span>
                                  )}
                                </td>
                                <td>{exchange.reason || 'N/A'}</td>
                                <td>
                                  <span
                                    className={`status-badge ${(exchange.shift_Exchange_status || exchange.status)?.toLowerCase()}`}
                                  >
                                    {exchange.shift_Exchange_status || exchange.status}
                                  </span>
                                </td>
                              </tr>
                            );
                            })
                          ) : (
                            <tr>
                              <td colSpan="6" style={{ textAlign: 'center', color: '#999', padding: '2rem' }}>
                                No exchange requests sent yet. Use the form above to request a shift exchange.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                    );
                  })()}
                </div>

                <div className="section">
                  <h3>My Exchange History</h3>
                  <p style={{ fontSize: '0.875rem', color: '#666', marginBottom: '1rem' }}>
                    All exchanges (requests I sent + requests I accepted) - Total: {myExchanges?.length || 0}
                  </p>
                  {console.log('🔍 [Exchange History] Rendering with', myExchanges?.length || 0, 'exchanges')}
                  {(myExchanges?.length || 0) === 0 && (
                    <div style={{ padding: '2rem', textAlign: 'center', color: '#999', backgroundColor: '#f9f9f9', borderRadius: '6px', marginBottom: '1rem' }}>
                      <p>No exchanges found in database.</p>
                      <p style={{ fontSize: '0.8125rem', marginTop: '0.5rem' }}>This could mean:</p>
                      <ul style={{ fontSize: '0.8125rem', textAlign: 'left', display: 'inline-block', marginTop: '0.5rem' }}>
                        <li>No exchanges have been created yet</li>
                        <li>You haven't requested or accepted any exchanges</li>
                        <li>Check the browser console for API response details</li>
                      </ul>
                    </div>
                  )}
                  <div className="table-container">
                    <table>
                      <thead>
                        <tr>
                          <th>Type</th>
                          <th>Requester</th>
                          <th>Accepter</th>
                          <th>Requested Shift</th>
                          <th>Return Shift</th>
                          <th>Reason</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(myExchanges?.length || 0) > 0 ? (
                          myExchanges.map((exchange) => {
                            if (!exchange) return null;
                            const exchangeId = exchange.exchange_id || exchange.id;
                            console.log('🔍 [Exchange History] Rendering exchange:', exchangeId);
                            // Check if current user is the requester
                            // The user.id from login response is the stud_Assistance_id
                            const userId = user?.id;
                            // Handle both number and string comparisons
                            const requesterId = parseInt(exchange.requester_id);
                            const currentUserId = parseInt(userId);
                            const isRequester = requesterId === currentUserId && !isNaN(requesterId) && !isNaN(currentUserId);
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
                              <td>
                                <span style={{
                                  padding: '0.25rem 0.5rem',
                                  borderRadius: '4px',
                                  fontSize: '0.75rem',
                                  fontWeight: '500',
                                  backgroundColor: isRequester ? '#e3f2fd' : '#f3e5f5',
                                  color: isRequester ? '#1976d2' : '#7b1fa2',
                                }}>
                                  {isRequester ? 'I Requested' : 'I Accepted'}
                                </span>
                              </td>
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
                          }).filter(item => item !== null)
                        ) : (
                          <tr>
                            <td colSpan="7" style={{ textAlign: 'center', color: '#999', padding: '2rem' }}>
                              <div>
                                <p>No exchange history found.</p>
                                <p style={{ fontSize: '0.8125rem', marginTop: '0.5rem' }}>
                                  Check browser console (F12) for API response details.
                                </p>
                                <p style={{ fontSize: '0.8125rem', color: '#666' }}>
                                  Current exchanges count: {myExchanges?.length || 0}
                                </p>
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
            {activeTab === 'timetable' && (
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
            )}
            {activeTab === 'disruption' && (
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
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;

