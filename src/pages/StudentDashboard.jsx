import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { scheduleService } from '../services/scheduleService';
import { studentAssistantService } from '../services/studentAssistantService';
import StudentOverview from './student/StudentOverview';
import StudentSchedule from './student/StudentSchedule';
import StudentAttendance from './student/StudentAttendance';
import StudentLeaveRequests from './student/StudentLeaveRequests';
import StudentShiftExchanges from './student/StudentShiftExchanges';
import StudentTimetable from './student/StudentTimetable';
import StudentDisruption from './student/StudentDisruption';
import '../styles/Dashboard.css';
import '../styles/StudentDashboard.scss';

const StudentDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [user, setUser] = useState(null);
  const [studentLocationId, setStudentLocationId] = useState(null);
  const [schedule, setSchedule] = useState(null);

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
    
    // Fetch student name
    fetchStudentName();
    
    // Load initial schedule to extract location_id
    const loadInitialSchedule = async () => {
      try {
        const now = new Date();
        const scheduleRes = await scheduleService.getMySchedule(now.getMonth() + 1, now.getFullYear()).catch(() => ({ data: null }));
        if (scheduleRes.data) {
          setSchedule(scheduleRes.data);
          if (scheduleRes.data?.location?.location_id) {
            setStudentLocationId(scheduleRes.data.location.location_id);
          } else if (scheduleRes.data?.loc_id) {
            setStudentLocationId(scheduleRes.data.loc_id);
          }
        }
      } catch (error) {
        console.error('Error loading initial schedule:', error);
      }
    };
    loadInitialSchedule();
  }, [navigate]);

  const handleLogout = () => {
    // Clear storage and navigate immediately
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    // Call logout API in background (don't wait)
    authService.logout();
    // Navigate immediately
    navigate('/login');
  };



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

        {activeTab === 'overview' && <StudentOverview user={user} studentLocationId={studentLocationId} setStudentLocationId={setStudentLocationId} />}
        {activeTab === 'schedule' && <StudentSchedule user={user} studentLocationId={studentLocationId} schedule={schedule} setSchedule={setSchedule} />}
        {activeTab === 'attendance' && <StudentAttendance />}
        {activeTab === 'leaves' && <StudentLeaveRequests />}
        {activeTab === 'exchanges' && <StudentShiftExchanges user={user} />}
        {activeTab === 'timetable' && <StudentTimetable />}
        {activeTab === 'disruption' && <StudentDisruption />}
      </div>
    </div>
  );
};

export default StudentDashboard;

