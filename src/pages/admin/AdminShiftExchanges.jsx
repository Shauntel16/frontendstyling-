import { useState, useEffect } from 'react';
import { shiftExchangeService } from '../../services/shiftExchangeService';
import '../../styles/Dashboard.css';

const AdminShiftExchanges = () => {
  const [shiftExchanges, setShiftExchanges] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadShiftExchanges();
  }, []);

  const loadShiftExchanges = async () => {
    setLoading(true);
    try {
      const response = await shiftExchangeService.getAll();
      setShiftExchanges(response.data || []);
    } catch (error) {
      console.error('Error loading shift exchanges:', error);
      setShiftExchanges([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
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
  );
};

export default AdminShiftExchanges;

