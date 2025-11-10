import { useState, useEffect } from 'react';
import { scheduleService } from '../../services/scheduleService';
import { attendanceService } from '../../services/attendanceService';
import '../../styles/Dashboard.css';

const StudentSchedule = ({ user, studentLocationId, schedule: initialSchedule, setSchedule, onScheduleUpdate }) => {
  const [schedule, setLocalSchedule] = useState(initialSchedule);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialSchedule) {
      setLocalSchedule(initialSchedule);
    } else {
      loadSchedule();
    }
  }, [initialSchedule]);

  const loadSchedule = async () => {
    setLoading(true);
    try {
      const now = new Date();
      const scheduleRes = await scheduleService.getMySchedule(now.getMonth() + 1, now.getFullYear());
      const scheduleData = scheduleRes.data;
      setLocalSchedule(scheduleData);
      if (setSchedule) setSchedule(scheduleData);
      if (onScheduleUpdate) onScheduleUpdate(scheduleData);
    } catch (error) {
      console.error('Error loading schedule:', error);
    } finally {
      setLoading(false);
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
      const location = await getCurrentLocation();
      
      const locationId = shiftLocationId || 
                        studentLocationId || 
                        schedule?.location?.location_id || 
                        schedule?.loc_id || 
                        1;
      
      const response = await attendanceService.clockIn(
        locationId,
        shift_id,
        location.latitude,
        location.longitude
      );
      
      const distance = response.distance_from_location || 'Unknown';
      const shiftInfo = response.data?.shift ? ` for shift ${new Date(response.data.shift.start_time).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})} - ${new Date(response.data.shift.end_time).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}` : '';
      alert(`Clocked in successfully${shiftInfo}! You are ${distance} meters from the library.`);
      loadSchedule();
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Error clocking in';
      alert(errorMessage);
      loadSchedule();
    }
  };

  const handleClockOut = async (shift_id) => {
    if (!shift_id) {
      alert('Shift ID is required');
      return;
    }
    try {
      const location = await getCurrentLocation();
      const response = await attendanceService.clockOut(
        shift_id,
        location.latitude,
        location.longitude
      );
      
      const distance = response.distance_from_location || 'Unknown';
      alert(`Clocked out successfully! You were ${distance} meters from the library.`);
      loadSchedule();
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Error clocking out';
      alert(errorMessage);
      loadSchedule();
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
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
              
              const today = new Date();
              today.setHours(0, 0, 0, 0);
              
              const isCurrentOrFuture = shiftDate.getTime() >= today.getTime();
              
              const leaveRequest = schedule.leaveRequests?.find((leave) => {
                const leaveStart = new Date(leave.start_Date);
                leaveStart.setHours(0, 0, 0, 0);
                const leaveEnd = new Date(leave.end_date);
                leaveEnd.setHours(23, 59, 59, 999);
                return shiftDate >= leaveStart && shiftDate <= leaveEnd;
              });

              const exchangeAsRequester = schedule.acceptedExchanges?.find(
                (ex) => ex.shifts?.shift_id === shift.shift_id && ex.requester_id === parseInt(user?.id)
              );
              
              const receivedReturnShift = schedule.acceptedExchanges?.find(
                (ex) => ex.return_shift?.shift_id === shift.shift_id && ex.requester_id === parseInt(user?.id)
              );
              
              const exchangeAsAccepterReceived = schedule.acceptedExchanges?.find(
                (ex) => ex.shifts?.shift_id === shift.shift_id && ex.accepter_id === parseInt(user?.id)
              );
              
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
                  
                  {/* Exchange information */}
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

                  {/* Clock In/Out Buttons */}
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
  );
};

export default StudentSchedule;

