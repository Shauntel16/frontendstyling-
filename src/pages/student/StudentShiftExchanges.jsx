import { useState, useEffect } from 'react';
import { shiftExchangeService } from '../../services/shiftExchangeService';
import { studentAssistantService } from '../../services/studentAssistantService';
import '../../styles/Dashboard.css';

const StudentShiftExchanges = ({ user }) => {
  const [pendingExchanges, setPendingExchanges] = useState([]);
  const [myExchanges, setMyExchanges] = useState([]);
  const [myShifts, setMyShifts] = useState([]);
  const [studentsInLocation, setStudentsInLocation] = useState([]);
  const [shiftExchangeForm, setShiftExchangeForm] = useState({
    shiftFK_id: '',
    reason: '',
    requestType: 'broadcast',
    specific_assistant_id: '',
  });
  const [acceptExchangeId, setAcceptExchangeId] = useState(null);
  const [selectedReturnShift, setSelectedReturnShift] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pendingRes, exchangesRes, shiftsRes, studentsRes] = await Promise.all([
        shiftExchangeService.getPending().catch(() => ({ data: [] })),
        shiftExchangeService.getMyExchanges().catch((error) => {
          console.error('Error fetching my exchanges:', error);
          return { success: false, data: [] };
        }),
        studentAssistantService.getMyShifts().catch(() => ({ data: { data: [] } })),
        studentAssistantService.getStudentsInMyLocation().catch(() => ({ data: { data: [] } })),
      ]);

      setPendingExchanges((pendingRes.data?.data || pendingRes.data || []));
      
      let finalExchanges = [];
      if (exchangesRes.success && exchangesRes.data) {
        finalExchanges = Array.isArray(exchangesRes.data) ? exchangesRes.data : [];
      } else if (Array.isArray(exchangesRes.data)) {
        finalExchanges = exchangesRes.data;
      } else if (exchangesRes.data?.data && Array.isArray(exchangesRes.data.data)) {
        finalExchanges = exchangesRes.data.data;
      }
      setMyExchanges(finalExchanges);
      
      setMyShifts((shiftsRes.data?.data || shiftsRes.data || []));
      setStudentsInLocation((studentsRes.data?.data || studentsRes.data || []));
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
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
      loadData();
    } catch (error) {
      alert(error.response?.data?.message || 'Error requesting shift exchange');
    }
  };

  const handleRespondExchange = async (exchange_id, status, return_shift_id = null) => {
    try {
      if (status === 'ACCEPTED' && !return_shift_id) {
        setAcceptExchangeId(exchange_id);
        return;
      }
      
      const response = await shiftExchangeService.respond(exchange_id, status, return_shift_id);
      alert(status === 'ACCEPTED' 
        ? 'Shift exchange accepted! Your shifts have been swapped.'
        : 'Shift exchange rejected.');
      setAcceptExchangeId(null);
      setSelectedReturnShift('');
      loadData();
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

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  const requestedExchanges = (myExchanges || []).filter(exchange => {
    if (!exchange) return false;
    const requesterId = parseInt(exchange.requester_id);
    const currentUserId = parseInt(user?.id);
    return requesterId === currentUserId && !isNaN(requesterId) && !isNaN(currentUserId);
  });

  return (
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
                                .filter(shift => shift.shift_id !== exchange.shiftFK_id)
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
                  
                  let sentTo = 'All in location';
                  if (exchange.specific_assistant_id) {
                    const specificStudent = studentsInLocation.find(
                      s => s.stud_Assistance_id === exchange.specific_assistant_id
                    );
                    if (specificStudent) {
                      sentTo = `${specificStudent.name} (${specificStudent.user?.email || 'email not available'})`;
                    } else if (exchange.accepter?.name) {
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
      </div>

      <div className="section">
        <h3>My Exchange History</h3>
        <p style={{ fontSize: '0.875rem', color: '#666', marginBottom: '1rem' }}>
          All exchanges (requests I sent + requests I accepted) - Total: {myExchanges?.length || 0}
        </p>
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
                  const userId = user?.id;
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
                    No exchange history found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default StudentShiftExchanges;

