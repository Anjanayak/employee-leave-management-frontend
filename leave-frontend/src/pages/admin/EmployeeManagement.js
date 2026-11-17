
import React, { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../../services/api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const EmployeeManagement = () => {
  const [employees, setEmployees] = useState([]);

  const [form, setForm] = useState({
    employeeName: '',
    email: '',
    designation: '',
    password: ''
  });

  const [msg, setMsg] = useState({ text: '', type: '' });
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);

  const [search, setSearch] = useState('');
  const [assignmentFilter, setAssignmentFilter] = useState('ALL');

  // Admin-only employee inspection panel (profile + complete leave history).
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [employeeProfile, setEmployeeProfile] = useState(null);
  const [employeeLeaves, setEmployeeLeaves] = useState([]);
  const [employeeDetailsLoading, setEmployeeDetailsLoading] = useState(false);
  const [employeeDetailsError, setEmployeeDetailsError] = useState('');
  const [employeeDetailsTab, setEmployeeDetailsTab] = useState('PROFILE');

  const fetchEmployees = async () => {
    setFetching(true);

    try {
      const response = await adminApi.get('/api/admin/employees');
      setEmployees(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Fetch employees error:', error.response?.data || error);

      setMsg({
        text: error.response?.data?.message || 'Failed to load employees.',
        type: 'danger'
      });
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const openEmployeeDetails = async (employee, tab = 'PROFILE') => {
    setSelectedEmployee(employee);
    // Employee list response already contains the profile fields.
    setEmployeeProfile(employee);
    setEmployeeLeaves([]);
    setEmployeeDetailsTab(tab);
    setEmployeeDetailsError('');
    setEmployeeDetailsLoading(true);

    try {
  // AdminController: GET /api/admin/leaves/employee/{employeeId}
  const response = await adminApi.get(
    `/api/admin/leaves/employee/${employee.employeeId}`
  );

  const payload = response.data;

  const records = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.content)
        ? payload.content
        : [];

  setEmployeeLeaves(records);

} catch (error) {
  console.error(
    'Employee leave history error:',
    error.response?.data || error
  );

  setEmployeeDetailsError(
    error.response?.data?.message ||
    error.response?.data?.error ||
    "Unable to load this employee's leave history."
  );

} finally {
  setEmployeeDetailsLoading(false);
}
  };

  const closeEmployeeDetails = () => {
    setSelectedEmployee(null);
    setEmployeeProfile(null);
    setEmployeeLeaves([]);
    setEmployeeDetailsError('');
  };

  const getLeaveStatusClass = status => {
    const value = String(status || '').toUpperCase();
    if (value === 'APPROVED') return 'success';
    if (value === 'REJECTED') return 'danger';
    if (value === 'PENDING') return 'warning';
    if (value === 'CANCELLED') return 'secondary';
    return 'info';
  };

  const assignedEmployees = useMemo(
    () => employees.filter(emp => emp.managerId != null),
    [employees]
  );

  const unassignedEmployees = useMemo(
    () => employees.filter(emp => emp.managerId == null),
    [employees]
  );

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();

    return employees.filter(emp => {
      const matchesSearch =
        `${emp.employeeId} ${emp.employeeName || ''} ${emp.email || ''} ${emp.designation || ''} ${emp.managerId ?? ''}`
          .toLowerCase()
          .includes(query);

      const matchesFilter =
        assignmentFilter === 'ALL' ||
        (assignmentFilter === 'ASSIGNED' && emp.managerId != null) ||
        (assignmentFilter === 'UNASSIGNED' && emp.managerId == null);

      return matchesSearch && matchesFilter;
    });
  }, [employees, search, assignmentFilter]);

  // Export only the employees currently visible after search and assignment filters.
  const getEmployeeExportRows = () =>
    filteredEmployees.map(emp => ({
      employeeId: emp.employeeId ?? '',
      employeeName: emp.employeeName || '',
      email: emp.email || '',
      designation: emp.designation || '',
      managerId: emp.managerId ?? '',
      assignmentStatus: emp.managerId != null ? 'Assigned' : 'Not Assigned'
    }));

  const escapeCSV = value => {
    const text = String(value ?? '');
    return `"${text.replace(/"/g, '""')}"`;
  };

  const downloadCSVFile = (filename, headers, rows) => {
    const csvContent = [
      headers.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(','))
    ].join('\r\n');

    // UTF-8 BOM helps spreadsheet applications display names correctly.
    const blob = new Blob(['\uFEFF', csvContent], {
      type: 'text/csv;charset=utf-8;'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const downloadEmployeesCSV = () => {
    const rows = getEmployeeExportRows();

    if (rows.length === 0) {
      setMsg({ text: 'There are no employees to export for the current filters.', type: 'warning' });
      return;
    }

    downloadCSVFile(
      'employee-list.csv',
      ['Employee ID', 'Employee Name', 'Email Address', 'Designation', 'Manager ID', 'Assignment Status'],
      rows.map(emp => [
        emp.employeeId,
        emp.employeeName,
        emp.email,
        emp.designation,
        emp.managerId,
        emp.assignmentStatus
      ])
    );
    setMsg({ text: `Successfully exported ${rows.length} employee record(s) to CSV.`, type: 'success' });
  };

  const downloadEmployeesPDF = () => {
    const rows = getEmployeeExportRows();

    if (rows.length === 0) {
      setMsg({ text: 'There are no employees to export for the current filters.', type: 'warning' });
      return;
    }

    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    doc.setFontSize(17);
    doc.text('Employee List Report', 14, 16);
    doc.setFontSize(9);
    doc.setTextColor(110);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 23);
    doc.text(`Total employees: ${rows.length}`, 14, 29);

    autoTable(doc, {
      startY: 35,
      head: [[
        'Employee ID',
        'Employee Name',
        'Email Address',
        'Designation',
        'Manager ID',
        'Assignment Status'
      ]],
      body: rows.map(emp => [
        emp.employeeId,
        emp.employeeName,
        emp.email,
        emp.designation,
        emp.managerId === '' ? '—' : emp.managerId,
        emp.assignmentStatus
      ]),
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 3, overflow: 'linebreak' },
      headStyles: { fillColor: [49, 94, 219], textColor: 255 },
      alternateRowStyles: { fillColor: [247, 249, 252] },
      margin: { left: 14, right: 14 }
    });

    doc.save('employee-list.pdf');
    setMsg({ text: `Successfully exported ${rows.length} employee record(s) to PDF.`, type: 'success' });
  };

  const handleChange = e => {
    const { name, value } = e.target;

    setForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const resetForm = () => {
    setForm({
      employeeName: '',
      email: '',
      designation: '',
      password: ''
    });
  };

  const handleCreate = async e => {
    e.preventDefault();
    setMsg({ text: '', type: '' });

    const employeeName = form.employeeName.trim();
    const email = form.email.trim().toLowerCase();
    const designation = form.designation.trim();

    if (!employeeName || !email || !designation || !form.password) {
      setMsg({
        text: 'Please fill in all required fields.',
        type: 'danger'
      });
      return;
    }

    if (form.password.length < 8) {
      setMsg({
        text: 'Password must contain at least 8 characters.',
        type: 'danger'
      });
      return;
    }

    setLoading(true);

    try {
      const response = await adminApi.post('/api/admin/employees', {
        employeeName,
        email,
        designation,
        password: form.password
      });

      setMsg({
        text:
          response.data?.message ||
          'Employee and login account created successfully!',
        type: 'success'
      });

      resetForm();
      await fetchEmployees();

    } catch (error) {
      console.error(
        'Create employee error:',
        error.response?.data || error
      );

      setMsg({
        text:
          error.response?.data?.message ||
          error.response?.data?.error ||
          'Failed to register employee. Please try again.',
        type: 'danger'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-fluid employee-management-page py-3">

      <style>{`
        .employee-management-page {
          color: #263449;
        }
        .em-heading {
          font-weight: 750;
          letter-spacing: -0.5px;
        }
        .em-subtitle {
          color: #78869a;
          font-size: 14px;
        }
        .em-card {
          background: #fff;
          border: 1px solid #e9edf3;
          border-radius: 15px;
          box-shadow: 0 4px 16px rgba(25, 42, 70, 0.045);
        }
        .em-stat {
          border: 1px solid #e9edf3;
          background: #fff;
          border-radius: 14px;
          padding: 20px;
          height: 100%;
        }
        .em-stat-icon {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 21px;
        }
        .em-stat-number {
          font-size: 27px;
          font-weight: 750;
          margin-top: 12px;
          line-height: 1.2;
        }
        .em-stat-label {
          color: #78869a;
          font-size: 13px;
        }
        .em-section-title {
          font-weight: 700;
          font-size: 16px;
        }
        .em-form-label {
          font-size: 13px;
          font-weight: 650;
          color: #46546a;
          margin-bottom: 7px;
        }
        .em-input {
          min-height: 43px;
          border-radius: 9px;
          border-color: #dfe5ed;
          font-size: 14px;
        }
        .em-input:focus {
          border-color: #6388e8;
          box-shadow: 0 0 0 3px rgba(74, 115, 220, .10);
        }
        .em-primary-btn {
          background: #315edb;
          border-color: #315edb;
          border-radius: 9px;
          font-weight: 600;
          padding: 10px 17px;
        }
        .em-primary-btn:hover {
          background: #244bbd;
          border-color: #244bbd;
        }
        .em-table th {
          color: #718096;
          background: #f7f9fc;
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: .4px;
          white-space: nowrap;
          padding: 14px 16px;
        }
        .em-table td {
          padding: 14px 16px;
          font-size: 13px;
          vertical-align: middle;
          color: #435168;
        }
        .em-avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: #e9efff;
          color: #315edb;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          margin-right: 10px;
          flex-shrink: 0;
        }
        .em-search {
          max-width: 300px;
        }
        .em-badge {
          border-radius: 20px;
          padding: 6px 10px;
          font-size: 11px;
          font-weight: 700;
        }
        .em-empty {
          padding: 38px 15px;
          text-align: center;
          color: #8793a5;
        }
        .em-detail-panel {
          border: 1px solid #e2e8f0;
          border-radius: 15px;
          background: #fff;
          box-shadow: 0 4px 16px rgba(25, 42, 70, 0.045);
          overflow: hidden;
        }
        .em-detail-stat {
          background: #f7f9fc;
          border: 1px solid #edf0f5;
          border-radius: 10px;
          padding: 13px;
          height: 100%;
        }
        .em-detail-stat strong {
          display: block;
          font-size: 21px;
          color: #263449;
        }
        .em-detail-stat span {
          color: #78869a;
          font-size: 12px;
        }
        .em-detail-table th {
          background: #f7f9fc;
          color: #718096;
          font-size: 11px;
          text-transform: uppercase;
          white-space: nowrap;
        }
        .em-detail-table td {
          font-size: 13px;
          vertical-align: middle;
        }
        @media (max-width: 767px) {
          .em-search {
            max-width: 100%;
            width: 100%;
          }
          .em-card-header {
            flex-direction: column;
            align-items: stretch !important;
            gap: 12px;
          }
        }
      `}</style>

      {/* HEADER */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
        <div>
          <h3 className="em-heading mb-1">Employee Management</h3>
          <p className="em-subtitle mb-0">
            Register employees and manage employee records.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline-primary rounded-3"
          onClick={fetchEmployees}
          disabled={fetching}
        >
          <i className="bi bi-arrow-clockwise me-2"></i>
          Refresh
        </button>
      </div>

      {/* ALERT */}
      {msg.text && (
        <div
          className={`alert alert-${msg.type} alert-dismissible fade show rounded-3`}
          role="alert"
        >
          <i className={`bi ${msg.type === 'success' ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill'} me-2`}></i>
          {msg.text}

          <button
            type="button"
            className="btn-close"
            onClick={() => setMsg({ text: '', type: '' })}
            aria-label="Close"
          />
        </div>
      )}

      {/* STATISTICS */}
      <div className="row g-3 mb-4">

        <div className="col-sm-6 col-xl-4">
          <div className="em-stat">
            <div className="d-flex justify-content-between">
              <div>
                <div className="em-stat-label">Total Employees</div>
                <div className="em-stat-number">{employees.length}</div>
              </div>
              <div className="em-stat-icon text-primary bg-primary bg-opacity-10">
                <i className="bi bi-people"></i>
              </div>
            </div>
          </div>
        </div>

        <div className="col-sm-6 col-xl-4">
          <div className="em-stat">
            <div className="d-flex justify-content-between">
              <div>
                <div className="em-stat-label">Assigned Employees</div>
                <div className="em-stat-number">{assignedEmployees.length}</div>
              </div>
              <div className="em-stat-icon text-success bg-success bg-opacity-10">
                <i className="bi bi-person-check"></i>
              </div>
            </div>
          </div>
        </div>

        <div className="col-sm-6 col-xl-4">
          <div className="em-stat">
            <div className="d-flex justify-content-between">
              <div>
                <div className="em-stat-label">Unassigned Employees</div>
                <div className="em-stat-number">{unassignedEmployees.length}</div>
              </div>
              <div className="em-stat-icon text-warning bg-warning bg-opacity-10">
                <i className="bi bi-person-exclamation"></i>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* LOADING */}
      {fetching && employees.length === 0 ? (
        <div className="em-card text-center py-5">
          <div className="spinner-border text-primary mb-3"></div>
          <p className="text-muted mb-0">Loading employee data...</p>
        </div>
      ) : (
        <>
          {/* ADD EMPLOYEE FORM */}
          <div className="em-card p-4 mb-4">

            <div className="d-flex align-items-center gap-3 mb-4">
              <div className="em-stat-icon text-primary bg-primary bg-opacity-10">
                <i className="bi bi-person-plus"></i>
              </div>
              <div>
                <h5 className="em-section-title mb-1">Add New Employee</h5>
                <p className="em-subtitle mb-0">
                  Create an employee profile and login account.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreate}>
              <div className="row g-3">

                <div className="col-md-6">
                  <label className="em-form-label">Employee Name *</label>
                  <input
                    name="employeeName"
                    type="text"
                    className="form-control em-input"
                    placeholder="Enter employee full name"
                    value={form.employeeName}
                    onChange={handleChange}
                    maxLength={100}
                    required
                    disabled={loading}
                  />
                </div>

                <div className="col-md-6">
                  <label className="em-form-label">Email Address *</label>
                  <input
                    name="email"
                    type="email"
                    className="form-control em-input"
                    placeholder="employee@example.com"
                    value={form.email}
                    onChange={handleChange}
                    required
                    disabled={loading}
                  />
                </div>

                <div className="col-md-6">
                  <label className="em-form-label">Designation *</label>
                  <input
                    name="designation"
                    type="text"
                    className="form-control em-input"
                    placeholder="e.g. Software Engineer"
                    value={form.designation}
                    onChange={handleChange}
                    maxLength={100}
                    required
                    disabled={loading}
                  />
                </div>

                <div className="col-md-6">
                  <label className="em-form-label">Login Password *</label>
                  <input
                    name="password"
                    type="password"
                    className="form-control em-input"
                    placeholder="Minimum 8 characters"
                    value={form.password}
                    onChange={handleChange}
                    minLength={8}
                    maxLength={100}
                    autoComplete="new-password"
                    required
                    disabled={loading}
                  />
                  <small className="text-muted">
                    The employee will use this password to log in.
                  </small>
                </div>

                <div className="col-12 d-flex flex-wrap gap-2">
                  <button
                    type="submit"
                    className="btn btn-primary em-primary-btn"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Registering...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-person-plus me-2"></i>
                        Register Employee
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-3 px-3"
                    onClick={resetForm}
                    disabled={loading}
                  >
                    <i className="bi bi-arrow-counterclockwise me-1"></i>
                    Reset
                  </button>
                </div>

              </div>
            </form>
          </div>

          {/* SELECTED EMPLOYEE PROFILE AND LEAVE HISTORY */}
          {selectedEmployee && (
            <div className="em-detail-panel mb-4">
              <div className="p-4 border-bottom d-flex justify-content-between align-items-start flex-wrap gap-3">
                <div>
                  <div className="d-flex align-items-center gap-3">
                    <span className="em-avatar" style={{ width: 46, height: 46, fontSize: 18 }}>
                      {(employeeProfile?.employeeName || selectedEmployee.employeeName || 'E').charAt(0).toUpperCase()}
                    </span>
                    <div>
                      <h5 className="em-section-title mb-1">
                        {employeeProfile?.employeeName || selectedEmployee.employeeName}
                      </h5>
                      <p className="em-subtitle mb-0">
                        Employee #{selectedEmployee.employeeId} · {employeeProfile?.email || selectedEmployee.email}
                      </p>
                    </div>
                  </div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm rounded-3" onClick={closeEmployeeDetails}>
                  <i className="bi bi-x-lg me-1"></i> Close
                </button>
              </div>

              <div className="px-4 pt-3 border-bottom d-flex gap-2">
                <button
                  type="button"
                  className={`btn btn-sm rounded-3 ${employeeDetailsTab === 'PROFILE' ? 'btn-primary' : 'btn-light'}`}
                  onClick={() => setEmployeeDetailsTab('PROFILE')}
                >
                  <i className="bi bi-person-vcard me-1"></i> Profile
                </button>
                <button
                  type="button"
                  className={`btn btn-sm rounded-3 ${employeeDetailsTab === 'LEAVES' ? 'btn-primary' : 'btn-light'}`}
                  onClick={() => setEmployeeDetailsTab('LEAVES')}
                >
                  <i className="bi bi-calendar2-week me-1"></i> Leave History
                  <span className="badge bg-white text-primary ms-2">{employeeLeaves.length}</span>
                </button>
              </div>

              <div className="p-4">
                {employeeDetailsLoading ? (
                  <div className="text-center py-4">
                    <span className="spinner-border spinner-border-sm text-primary me-2"></span>
                    Loading employee information...
                  </div>
                ) : employeeDetailsTab === 'PROFILE' ? (
                  <div className="row g-3">
                    <div className="col-sm-6 col-lg-3">
                      <div className="em-detail-stat"><span>Employee ID</span><strong>#{employeeProfile?.employeeId ?? selectedEmployee.employeeId}</strong></div>
                    </div>
                    <div className="col-sm-6 col-lg-3">
                      <div className="em-detail-stat"><span>Full Name</span><strong className="fs-6">{employeeProfile?.employeeName || selectedEmployee.employeeName || '—'}</strong></div>
                    </div>
                    <div className="col-sm-6 col-lg-3">
                      <div className="em-detail-stat"><span>Email Address</span><strong className="fs-6 text-break">{employeeProfile?.email || selectedEmployee.email || '—'}</strong></div>
                    </div>
                    <div className="col-sm-6 col-lg-3">
                      <div className="em-detail-stat"><span>Designation</span><strong className="fs-6">{employeeProfile?.designation || selectedEmployee.designation || '—'}</strong></div>
                    </div>
                    <div className="col-sm-6 col-lg-3">
                      <div className="em-detail-stat"><span>Manager ID</span><strong className="fs-6">{(employeeProfile?.managerId ?? selectedEmployee.managerId) != null ? `#${employeeProfile?.managerId ?? selectedEmployee.managerId}` : 'Not assigned'}</strong></div>
                    </div>
                    <div className="col-sm-6 col-lg-3">
                      <div className="em-detail-stat"><span>Assignment</span><strong className="fs-6">{(employeeProfile?.managerId ?? selectedEmployee.managerId) != null ? 'Assigned' : 'Unassigned'}</strong></div>
                    </div>
                    {employeeDetailsError && <div className="col-12"><div className="alert alert-warning mb-0">{employeeDetailsError} Showing available employee-list information.</div></div>}
                  </div>
                ) : (
                  <>
                    {employeeDetailsError && <div className="alert alert-warning">{employeeDetailsError}</div>}
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                      <div>
                        <h6 className="em-section-title mb-1">Leave Request History</h6>
                        <p className="em-subtitle mb-0">All leave applications submitted by this employee.</p>
                      </div>
                      <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-3 py-2">
                        {employeeLeaves.length} Request(s)
                      </span>
                    </div>
                    <div className="table-responsive">
                      <table className="table table-hover em-detail-table mb-0">
                        <thead>
                          <tr>
                            <th>Request ID</th>
                            <th>Leave Type</th>
                            <th>Start Date</th>
                            <th>End Date</th>
                            <th>Reason</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {employeeLeaves.length === 0 ? (
                            <tr><td colSpan="6"><div className="em-empty">No leave requests found for this employee.</div></td></tr>
                          ) : employeeLeaves.map((leave, index) => (
                            <tr key={leave.leaveId ?? index}>
                              <td>#{leave.leaveId ?? '—'}</td>
                              <td>{leave.leaveType || '—'}</td>
                              <td>{leave.startDate || '—'}</td>
                              <td>{leave.endDate || '—'}</td>
                              <td style={{ minWidth: 180, maxWidth: 260 }}>{leave.reason || '—'}</td>
                              <td><span className={`badge bg-${getLeaveStatusClass(leave.status)} bg-opacity-10 text-${getLeaveStatusClass(leave.status)}`}>{leave.status || 'UNKNOWN'}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* EMPLOYEE TABLE */}
          <div className="em-card overflow-hidden">

            <div className="p-4 d-flex justify-content-between align-items-center flex-wrap gap-3 em-card-header">
              <div>
                <h5 className="em-section-title mb-1">Registered Employees</h5>
                <p className="em-subtitle mb-0">
                  View and search all registered employees.
                </p>
              </div>

              <div className="d-flex flex-wrap gap-2">
                <select
                  className="form-select em-input"
                  style={{ width: 'auto' }}
                  value={assignmentFilter}
                  onChange={e => setAssignmentFilter(e.target.value)}
                >
                  <option value="ALL">All Employees</option>
                  <option value="ASSIGNED">Assigned</option>
                  <option value="UNASSIGNED">Unassigned</option>
                </select>

                <div className="input-group em-search">
                  <span className="input-group-text bg-white">
                    <i className="bi bi-search text-muted"></i>
                  </span>
                  <input
                    type="search"
                    className="form-control em-input"
                    placeholder="Search employees..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>

                <button
                  type="button"
                  className="btn btn-outline-success rounded-3"
                  onClick={downloadEmployeesCSV}
                  disabled={fetching || filteredEmployees.length === 0}
                  title="Download the currently filtered employee list as CSV"
                >
                  <i className="bi bi-filetype-csv me-1"></i>
                  CSV
                </button>

                <button
                  type="button"
                  className="btn btn-outline-danger rounded-3"
                  onClick={downloadEmployeesPDF}
                  disabled={fetching || filteredEmployees.length === 0}
                  title="Download the currently filtered employee list as PDF"
                >
                  <i className="bi bi-filetype-pdf me-1"></i>
                  PDF
                </button>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table em-table table-hover mb-0">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Employee ID</th>
                    <th>Email Address</th>
                    <th>Designation</th>
                    <th>Manager ID</th>
                    <th>Assignment Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredEmployees.length === 0 ? (
                    <tr>
                      <td colSpan="7">
                        <div className="em-empty">
                          <i className="bi bi-people fs-2 d-block mb-2"></i>
                          {employees.length === 0
                            ? 'No employees registered yet.'
                            : 'No employees match your search.'}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredEmployees.map(emp => (
                      <tr key={emp.employeeId}>
                        <td>
                          <div className="d-flex align-items-center">
                            <span className="em-avatar">
                              {(emp.employeeName || 'E').charAt(0).toUpperCase()}
                            </span>
                            <span className="fw-semibold text-dark">
                              {emp.employeeName}
                            </span>
                          </div>
                        </td>

                        <td>#{emp.employeeId}</td>
                        <td>{emp.email}</td>
                        <td>{emp.designation || '-'}</td>

                        <td>
                          {emp.managerId != null
                            ? `#${emp.managerId}`
                            : <span className="text-muted">—</span>}
                        </td>

                        <td>
                          {emp.managerId != null ? (
                            <span className="badge bg-success bg-opacity-10 text-success em-badge">
                              <i className="bi bi-check-circle me-1"></i>
                              Assigned
                            </span>
                          ) : (
                            <span className="badge bg-warning bg-opacity-10 text-warning em-badge">
                              <i className="bi bi-exclamation-circle me-1"></i>
                              Not Assigned
                            </span>
                          )}
                        </td>
                        <td className="text-end">
                          <div className="d-flex justify-content-end gap-2">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary rounded-3"
                              onClick={() => openEmployeeDetails(emp, 'PROFILE')}
                              title="View employee profile"
                            >
                              <i className="bi bi-person-vcard me-1"></i> Profile
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-info rounded-3"
                              onClick={() => openEmployeeDetails(emp, 'LEAVES')}
                              title="View employee leave history"
                            >
                              <i className="bi bi-clock-history me-1"></i> Leave History
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 border-top text-muted small">
              Showing {filteredEmployees.length} of {employees.length} employees
            </div>

          </div>
        </>
      )}
    </div>
  );
};

export default EmployeeManagement;
