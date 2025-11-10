import React, { useState, useEffect } from "react";
import "../styles/GenerateReport.scss";
import { Calendar, Clock, CheckCircle, FileText, Users } from "lucide-react";
import { reportService } from "../services/reportService";
import { exportToPDF, exportToWord, exportToCSV } from '../utils/exportUtils';
import sampleReport from "../mocks/sampleReport.json";

function GenerateReport() {
  const [reportParams, setReportParams] = useState({
    location_id: 9, // Default to iCenter (ID: 9)
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [report, setReport] = useState(null);

  const summaryStats = report
    ? [
        {
          label: "Total Hours",
          value: report.summary.total_hours_worked || 0,
          description: "Across all assistants",
          icon: <Clock size={18} color="blue" />,
        },
        {
          label: "Total Shifts Scheduled",
          value: report.summary.total_shifts_scheduled || 0,
          description: "Shifts planned this month",
          icon: <CheckCircle size={18} color="blue" />,
        },
        {
          label: "Leave Requests",
          value: report.summary.total_leave_requests || 0,
          description: "Requests in the month",
          icon: <FileText size={18} color="blue" />,
        },
        {
          label: "Active Assistants",
          value: report.summary.total_students || 0,
          description: "Current active assistants",
          icon: <Users size={18} color="blue" />,
          isAssistants: true,
        },
      ]
    : [];

  const performanceData = report
    ? report.students.map((s) => ({
        name: s.name,
        hours: `${s.total_hours}h`,
        shifts: s.total_shifts,
        leaves: s.leave_days,
        exchanges: s.leave_requests_count || 0,
        avg: s.total_shifts ? `${(s.total_hours / s.total_shifts).toFixed(1)}h` : "0h",
      }))
    : [];

  const generateCSV = () => {
    let csv =
      "Student Name,Total Hours,Number of Shifts,Leave Days,Shift Exchanges,Avg Hours/Shift\n";
    performanceData.forEach((entry) => {
      csv += `${entry.name},${entry.hours},${entry.shifts},${entry.leaves},${entry.exchanges},${entry.avg}\n`;
    });
    return csv;
  };

  const handleDownload = () => {
    const csvData = generateCSV();
    const blob = new Blob([csvData], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const start = startDate || "Start";
    const end = endDate || "End";
    a.download = `Report_${start}_to_${end}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleGenerateReport = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await reportService.getMonthlyReport(
        reportParams.location_id,
        reportParams.month,
        reportParams.year
      );
      if (response && response.data) {
        setReport(response.data);
      } else {
        setError("No data returned from server");
        setReport(sampleReport);
      }
    } catch (err) {
      console.error(err);
      // Fallback to bundled sample report so UI shows example recommendations when backend is unreachable
      setError((err.response?.data?.message || err.message || "Failed to fetch report") + ' — showing sample data');
      setReport(sampleReport);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // auto-load current month for default location
    handleGenerateReport();
  }, []);

  return (
    <div className="monthly-report-page">
      {/* Header */}
      <div className="report-header">
        <div>
          <h1>Generate Report</h1>
        </div>
      </div>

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

      {/* Controls */}
      <div className="report-controls">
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
        <div className="action-controls">
          <button
            className="generate-btn"
            onClick={handleGenerateReport}
            disabled={loading}
          >
            {loading ? "Generating..." : "Generate Report"}
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="summary-cards">
        {summaryStats.map((stat, index) => (
          <div className="stat-card" key={index}>
            <div className="label">
              {stat.label} {stat.icon}
            </div>
            <div className="value">{stat.value}</div>
            <div className={`description ${stat.isCoverage ? "green" : ""}`}>
              {stat.description}
            </div>
          </div>
        ))}
      </div>

      {/* Report Results Section */}
      {report && (
        <div className="report-results">
          {/* Only show report if there's actual data */}
          {report.summary.total_students === 0 && report.students.length === 0 ? (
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
                        await exportToPDF(report, reportParams, locationName);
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
                        await exportToWord(report, reportParams, locationName);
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
                        await exportToCSV(report, reportParams, locationName);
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
              {report.summary && report.summary.total_students > 0 && (
                <div className="report-summary">
                  <h4>Summary</h4>
                  <p>Total Students: {report.summary.total_students}</p>
                  <p>Students Checked In: {report.summary.students_checked_in}</p>
                  <p>Students with Absences: {report.summary.students_with_absences}</p>
                  <p>Total Hours Worked: {report.summary.total_hours_worked}</p>
                  <p>Total Shifts Scheduled: {report.summary.total_shifts_scheduled}</p>
                  <p>Total Shifts Attended: {report.summary.total_shifts_attended}</p>
                  {report.summary.library_closures > 0 && (
                    <p>Library Closures: {report.summary.library_closures}</p>
                  )}
                </div>
              )}

              {/* Only show shortages if there are any */}
              {report.shortages && report.shortages.length > 0 && report.shortages.some(s => s.type !== 'NO_SHORTAGES') && (
                <div className="report-shortages">
                  <h4>Shortages & Alerts</h4>
                  {report.shortages
                    .filter(shortage => shortage.type !== 'NO_SHORTAGES')
                    .map((shortage, idx) => (
                      <div key={idx} className={`shortage-alert ${shortage.severity?.toLowerCase()}`}>
                        <strong>{shortage.type}:</strong> {shortage.message}
                      </div>
                    ))}
                </div>
              )}

              {/* Only show student details if there are students */}
              {report.students && report.students.length > 0 && (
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
                        {report.students.map((student) => (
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
              {report.daily_coverage && report.daily_coverage.length > 0 && 
               report.daily_coverage.some(day => day.scheduled_count > 0 || day.attended_count > 0) && (() => {
                // Get today's date in local timezone (YYYY-MM-DD format)
                const today = new Date();
                const todayYear = today.getFullYear();
                const todayMonth = today.getMonth();
                const todayDay = today.getDate();
                const todayStr = `${todayYear}-${String(todayMonth + 1).padStart(2, '0')}-${String(todayDay).padStart(2, '0')}`;
                
                return (
                  <div className="report-daily-coverage" style={{ marginTop: '2rem' }}>
                    <h4>Daily Coverage</h4>
                    {report.daily_coverage_error && (
                      <div style={{ padding: '0.75rem', backgroundColor: '#fff3cd', borderRadius: '4px', marginBottom: '1rem', color: '#856404' }}>
                        ⚠️ Warning: {report.daily_coverage_error}
                      </div>
                    )}
                    <p style={{ fontSize: '0.875rem', color: '#666', marginBottom: '1rem' }}>
                      Shows time slots, assistants present, gaps (times when no one was working), and overtime/under-coverage issues for each day of the month. Today is highlighted.
                    </p>
                    {report.daily_coverage.length === 0 ? (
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
                            {report.daily_coverage.map((day, idx) => {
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
  );
}

export default GenerateReport;
