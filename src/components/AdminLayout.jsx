import { useNavigate, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { authService } from '../services/authService';
import '../styles/Dashboard.css';
import '../styles/AdminDashboard.scss';

const AdminLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (!userData || JSON.parse(userData).role !== 'admin') {
      navigate('/login');
      return;
    }
    setUser(JSON.parse(userData));
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    authService.logout();
    navigate('/login');
  };

  const getActiveTab = () => {
    const path = location.pathname;
    if (path.includes('/overview')) return 'overview';
    if (path.includes('/students')) return 'students';
    if (path.includes('/attendance')) return 'attendance';
    if (path.includes('/leaves')) return 'leaves';
    if (path.includes('/exchanges')) return 'exchanges';
    if (path.includes('/reports')) return 'reports';
    if (path.includes('/schedules')) return 'schedules';
    if (path.includes('/closure')) return 'closure';
    return 'overview';
  };

  const activeTab = getActiveTab();

  const handleNavClick = (path) => {
    navigate(`/admin/dashboard${path}`);
  };

  if (!user) {
    return null; // Will redirect to login
  }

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
            onClick={() => handleNavClick('/overview')}
          >
            Overview
          </button>
          <button
            className={activeTab === 'students' ? 'active' : ''}
            onClick={() => handleNavClick('/students')}
          >
            Students
          </button>
          <button
            className={activeTab === 'attendance' ? 'active' : ''}
            onClick={() => handleNavClick('/attendance')}
          >
            Attendance
          </button>
          <button
            className={activeTab === 'leaves' ? 'active' : ''}
            onClick={() => handleNavClick('/leaves')}
          >
            Leave Requests
          </button>
          <button
            className={activeTab === 'exchanges' ? 'active' : ''}
            onClick={() => handleNavClick('/exchanges')}
          >
            Shift Exchanges
          </button>
          <button
            className={activeTab === 'reports' ? 'active' : ''}
            onClick={() => handleNavClick('/reports')}
          >
            Generate Report
          </button>
          <button
            className={activeTab === 'schedules' ? 'active' : ''}
            onClick={() => handleNavClick('/schedules')}
          >
            View Schedules
          </button>
          <button
            className={activeTab === 'closure' ? 'active' : ''}
            onClick={() => handleNavClick('/closure')}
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
        <Outlet />
      </div>
    </div>
  );
};

export default AdminLayout;

