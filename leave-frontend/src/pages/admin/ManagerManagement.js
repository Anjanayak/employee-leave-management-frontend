
import React, { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../../services/api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const ManagerManagement = () => {
  const [managers, setManagers] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [managerForm, setManagerForm] = useState({
    managerName: '',
    email: '',
    designation: '',
    password: ''
  });

  const [assignment, setAssignment] = useState({
    employeeId: '',
    managerId: ''
  });

  const [managerSearch, setManagerSearch] = useState('');
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [assignmentFilter, setAssignmentFilter] = useState('ALL');
  const [managerFilter, setManagerFilter] = useState('ALL');

  // Manager team viewer
  const [selectedManager, setSelectedManager] = useState(null);
  const [managerEmployees, setManagerEmployees] = useState([]);
  const [managerEmployeesLoading, setManagerEmployeesLoading] = useState(false);
  const [managerEmployeesError, setManagerEmployeesError] = useState('');
  const [teamEmployeeSearch, setTeamEmployeeSearch] = useState('');

  const [msg, setMsg] = useState({ text: '', type: '' });
  const [loading, setLoading] = useState(true);
  const [creatingManager, setCreatingManager] = useState(false);
  const [assigningManager, setAssigningManager] = useState(false);

  const fetchManagers = async () => {
    const response = await adminApi.get('/api/admin/managers');
    setManagers(Array.isArray(response.data) ? response.data : []);
  };

  const fetchEmployees = async () => {
    const response = await adminApi.get('/api/admin/employees');
    setEmployees(Array.isArray(response.data) ? response.data : []);
  };

  const refreshData = async () => {
    setLoading(true);
    try {
      await Promise.all([fetchManagers(), fetchEmployees()]);
    } catch (error) {
      console.error('Fetch management data error:', error.response?.data || error);
      setMsg({
        text: error.response?.data?.message || 'Unable to load management data.',
        type: 'danger'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const unassignedEmployees = useMemo(
    () => employees.filter(emp => emp.managerId == null),
    [employees]
  );

  const filteredManagers = useMemo(() => {
    const query = managerSearch.trim().toLowerCase();

    return managers.filter(manager =>
      `${manager.managerId} ${manager.managerName || ''} ${manager.email || ''} ${manager.designation || ''}`
        .toLowerCase()
        .includes(query)
    );
  }, [managers, managerSearch]);

  const filteredEmployees = useMemo(() => {
    const query = employeeSearch.trim().toLowerCase();

    return employees.filter(employee => {
      const matchesSearch =
        `${employee.employeeId} ${employee.employeeName || ''} ${employee.email || ''} ${employee.managerId ?? ''}`
          .toLowerCase()
          .includes(query);

      const matchesAssignment =
        assignmentFilter === 'ALL' ||
        (assignmentFilter === 'ASSIGNED' && employee.managerId != null) ||
        (assignmentFilter === 'UNASSIGNED' && employee.managerId == null);

      const matchesManager =
        managerFilter === 'ALL' ||
        (managerFilter === 'UNASSIGNED' && employee.managerId == null) ||
        Number(employee.managerId) === Number(managerFilter);

      return matchesSearch && matchesAssignment && matchesManager;
    });
  }, [employees, employeeSearch, assignmentFilter, managerFilter]);

  const handleViewManagerEmployees = async manager => {
    setSelectedManager(manager);
    setManagerEmployees([]);
    setManagerEmployeesError('');
    setTeamEmployeeSearch('');
    setManagerEmployeesLoading(true);

    try {
      // ManagerManagementController:
      // GET /api/admin/managers/{managerId}/employees
      const response = await adminApi.get(
        `/api/admin/managers/${manager.managerId}/employees`
      );

      const payload = response.data;
      const records = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
          ? payload.data
          : Array.isArray(payload?.content)
            ? payload.content
            : [];

      setManagerEmployees(records);
    } catch (error) {
      console.error(
        'Fetch manager employees error:',
        error.response?.data || error
      );
      setManagerEmployeesError(
        error.response?.data?.message ||
        error.response?.data?.error ||
        'Unable to load employees assigned to this manager.'
      );
    } finally {
      setManagerEmployeesLoading(false);
    }
  };

  const filteredManagerEmployees = useMemo(() => {
    const query = teamEmployeeSearch.trim().toLowerCase();
    return managerEmployees.filter(employee =>
      `${employee.employeeId ?? ''} ${employee.employeeName || ''} ${employee.email || ''} ${employee.designation || ''}`
        .toLowerCase()
        .includes(query)
    );
  }, [managerEmployees, teamEmployeeSearch]);

  const handleManagerChange = e => {
    const { name, value } = e.target;
    setManagerForm(prev => ({ ...prev, [name]: value }));
  };

  const handleCreateManager = async e => {
    e.preventDefault();
    setMsg({ text: '', type: '' });

    if (managerForm.password.length < 8) {
      setMsg({
        text: 'Password must contain at least 8 characters.',
        type: 'danger'
      });
      return;
    }

    setCreatingManager(true);

    try {
      await adminApi.post('/api/admin/managers', {
        managerName: managerForm.managerName.trim(),
        email: managerForm.email.trim(),
        designation: managerForm.designation.trim(),
        password: managerForm.password
      });

      setManagerForm({
        managerName: '',
        email: '',
        designation: '',
        password: ''
      });

      setMsg({
        text: 'Manager and login account created successfully!',
        type: 'success'
      });

      await fetchManagers();
    } catch (error) {
      console.error('Create manager error:', error.response?.data || error);
      setMsg({
        text:
          error.response?.data?.message ||
          error.response?.data?.error ||
          'Failed to create manager.',
        type: 'danger'
      });
    } finally {
      setCreatingManager(false);
    }
  };

  const handleAssign = async e => {
    e.preventDefault();
    setMsg({ text: '', type: '' });

    if (!assignment.employeeId || !assignment.managerId) {
      setMsg({ text: 'Please select both employee and manager.', type: 'danger' });
      return;
    }

    setAssigningManager(true);

    try {
      await adminApi.put(
        `/api/admin/employees/${assignment.employeeId}/manager`,
        { managerId: Number(assignment.managerId) }
      );

      setMsg({
        text: 'Manager assigned successfully!',
        type: 'success'
      });

      setAssignment({ employeeId: '', managerId: '' });
      await fetchEmployees();
    } catch (error) {
      console.error('Manager assignment error:', error.response?.data || error);
      setMsg({
        text:
          error.response?.data?.message ||
          error.response?.data?.error ||
          'Manager assignment failed.',
        type: 'danger'
      });
    } finally {
      setAssigningManager(false);
    }
  };

  const getManagerName = managerId => {
    const manager = managers.find(
      item => Number(item.managerId) === Number(managerId)
    );
    return manager?.managerName || `Manager #${managerId}`;
  };

  // CSV helper: quote values and escape embedded quotes safely.
  const escapeCSV = value => `"${String(value ?? '').replace(/"/g, '""')}"`;

  const downloadCSVFile = (headers, rows, filename) => {
    if (!rows.length) {
      window.alert('No records available to export.');
      return;
    }

    const csvContent = [
      headers.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(','))
    ].join('\r\n');

    const blob = new Blob(
      ['\uFEFF' + csvContent],
      { type: 'text/csv;charset=utf-8;' }
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const downloadPDFFile = (title, headers, rows, filename) => {
    if (!rows.length) {
      window.alert('No records available to export.');
      return;
    }

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    doc.setFontSize(18);
    doc.setTextColor(30, 64, 175);
    doc.text(title, 14, 18);

    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 25);
    doc.text(`Total Records: ${rows.length}`, 14, 31);

    autoTable(doc, {
      startY: 37,
      head: [headers],
      body: rows,
      theme: 'grid',
      styles: {
        fontSize: 8,
        cellPadding: 3,
        overflow: 'linebreak',
        valign: 'middle'
      },
      headStyles: {
        fillColor: [49, 94, 219],
        textColor: 255,
        fontStyle: 'bold'
      },
      alternateRowStyles: {
        fillColor: [245, 247, 250]
      },
      margin: { left: 14, right: 14 },
      didDrawPage: () => {
        doc.setFontSize(8);
        doc.setTextColor(120);
        doc.text(
          `Page ${doc.internal.getCurrentPageInfo().pageNumber}`,
          doc.internal.pageSize.getWidth() - 14,
          doc.internal.pageSize.getHeight() - 7,
          { align: 'right' }
        );
      }
    });

    doc.save(filename);
  };

  // Export the currently filtered manager list.
  const downloadManagersCSV = () => {
    downloadCSVFile(
      ['Manager ID', 'Manager Name', 'Email Address', 'Designation'],
      filteredManagers.map(manager => [
        manager.managerId,
        manager.managerName,
        manager.email,
        manager.designation
      ]),
      'manager-list.csv'
    );
  };

  const downloadManagersPDF = () => {
    downloadPDFFile(
      'Manager List',
      ['Manager ID', 'Manager Name', 'Email Address', 'Designation'],
      filteredManagers.map(manager => [
        manager.managerId ?? '-',
        manager.managerName || '-',
        manager.email || '-',
        manager.designation || '-'
      ]),
      'manager-list.pdf'
    );
  };

  // Export the currently filtered employee-manager mapping list.
  const downloadMappingCSV = () => {
    downloadCSVFile(
      ['Employee ID', 'Employee Name', 'Email Address', 'Manager ID', 'Manager Name', 'Assignment Status'],
      filteredEmployees.map(employee => [
        employee.employeeId,
        employee.employeeName,
        employee.email,
        employee.managerId ?? '',
        employee.managerId != null ? getManagerName(employee.managerId) : '',
        employee.managerId != null ? 'Assigned' : 'Unassigned'
      ]),
      'employee-manager-mapping.csv'
    );
  };

  const downloadMappingPDF = () => {
    downloadPDFFile(
      'Employee Manager Mapping',
      ['Employee ID', 'Employee Name', 'Email Address', 'Manager ID', 'Manager Name', 'Status'],
      filteredEmployees.map(employee => [
        employee.employeeId ?? '-',
        employee.employeeName || '-',
        employee.email || '-',
        employee.managerId ?? '-',
        employee.managerId != null ? getManagerName(employee.managerId) : '-',
        employee.managerId != null ? 'Assigned' : 'Unassigned'
      ]),
      'employee-manager-mapping.pdf'
    );
  };

  return (
    <div className="container-fluid manager-management-page py-3">

      <style>{`
        .manager-management-page {
          color: #263449;
        }
        .mm-heading {
          font-weight: 750;
          letter-spacing: -0.5px;
        }
        .mm-subtitle {
          color: #78869a;
          font-size: 14px;
        }
        .mm-card {
          background: #fff;
          border: 1px solid #e9edf3;
          border-radius: 15px;
          box-shadow: 0 4px 16px rgba(25, 42, 70, 0.045);
        }
        .mm-stat {
          border-radius: 14px;
          border: 1px solid #e9edf3;
          background: #fff;
          padding: 20px;
          height: 100%;
        }
        .mm-stat-icon {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 21px;
        }
        .mm-stat-number {
          font-size: 27px;
          font-weight: 750;
          margin-top: 12px;
          line-height: 1.2;
        }
        .mm-stat-label {
          color: #78869a;
          font-size: 13px;
        }
        .mm-section-title {
          font-weight: 700;
          font-size: 16px;
        }
        .mm-form-label {
          font-size: 13px;
          font-weight: 650;
          color: #46546a;
          margin-bottom: 7px;
        }
        .mm-input {
          min-height: 43px;
          border-radius: 9px;
          border-color: #dfe5ed;
          font-size: 14px;
        }
        .mm-input:focus {
          border-color: #6388e8;
          box-shadow: 0 0 0 3px rgba(74, 115, 220, .10);
        }
        .mm-primary-btn {
          background: #315edb;
          border-color: #315edb;
          border-radius: 9px;
          font-weight: 600;
          padding: 10px 17px;
        }
        .mm-primary-btn:hover {
          background: #244bbd;
          border-color: #244bbd;
        }
        .mm-table th {
          color: #718096;
          background: #f7f9fc;
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: .4px;
          white-space: nowrap;
          padding: 14px 16px;
        }
        .mm-table td {
          padding: 14px 16px;
          font-size: 13px;
          vertical-align: middle;
          color: #435168;
        }
        .mm-avatar {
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
        }
        .mm-search {
          max-width: 280px;
        }
        .mm-badge {
          border-radius: 20px;
          padding: 6px 10px;
          font-size: 11px;
          font-weight: 700;
        }
        .mm-empty {
          padding: 38px 15px;
          text-align: center;
          color: #8793a5;
        }
        @media (max-width: 767px) {
          .mm-search {
            max-width: 100%;
            width: 100%;
          }
          .mm-card-header {
            flex-direction: column;
            align-items: stretch !important;
            gap: 12px;
          }
        }
      `}</style>

      {/* HEADER */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
        <div>
          <h3 className="mm-heading mb-1">Manager Management</h3>
          <p className="mm-subtitle mb-0">
            Register managers and manage employee team assignments.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline-primary rounded-3"
          onClick={refreshData}
          disabled={loading}
        >
          <i className={`bi bi-arrow-clockwise me-2 ${loading ? 'spinner-border spinner-border-sm' : ''}`}></i>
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
          <div className="mm-stat">
            <div className="d-flex justify-content-between">
              <div>
                <div className="mm-stat-label">Total Managers</div>
                <div className="mm-stat-number">{managers.length}</div>
              </div>
              <div className="mm-stat-icon text-primary bg-primary bg-opacity-10">
                <i className="bi bi-person-badge"></i>
              </div>
            </div>
          </div>
        </div>

        <div className="col-sm-6 col-xl-4">
          <div className="mm-stat">
            <div className="d-flex justify-content-between">
              <div>
                <div className="mm-stat-label">Total Employees</div>
                <div className="mm-stat-number">{employees.length}</div>
              </div>
              <div className="mm-stat-icon text-success bg-success bg-opacity-10">
                <i className="bi bi-people"></i>
              </div>
            </div>
          </div>
        </div>

        <div className="col-sm-6 col-xl-4">
          <div className="mm-stat">
            <div className="d-flex justify-content-between">
              <div>
                <div className="mm-stat-label">Unassigned Employees</div>
                <div className="mm-stat-number">{unassignedEmployees.length}</div>
              </div>
              <div className="mm-stat-icon text-warning bg-warning bg-opacity-10">
                <i className="bi bi-person-exclamation"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* LOADING */}
      {loading ? (
        <div className="mm-card text-center py-5">
          <div className="spinner-border text-primary mb-3" role="status"></div>
          <p className="text-muted mb-0">Loading management data...</p>
        </div>
      ) : (
        <>
          {/* REGISTER MANAGER */}
          <div className="mm-card p-4 mb-4">
            <div className="d-flex align-items-center gap-3 mb-4">
              <div className="mm-stat-icon text-primary bg-primary bg-opacity-10">
                <i className="bi bi-person-plus"></i>
              </div>
              <div>
                <h5 className="mm-section-title mb-1">Register New Manager</h5>
                <p className="mm-subtitle mb-0">
                  Create a manager profile and login account.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateManager}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="mm-form-label">Manager Name *</label>
                  <input
                    name="managerName"
                    type="text"
                    className="form-control mm-input"
                    placeholder="Enter manager full name"
                    value={managerForm.managerName}
                    onChange={handleManagerChange}
                    maxLength={100}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="mm-form-label">Email Address *</label>
                  <input
                    name="email"
                    type="email"
                    className="form-control mm-input"
                    placeholder="manager@example.com"
                    value={managerForm.email}
                    onChange={handleManagerChange}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="mm-form-label">Designation *</label>
                  <input
                    name="designation"
                    type="text"
                    className="form-control mm-input"
                    placeholder="e.g. Engineering Manager"
                    value={managerForm.designation}
                    onChange={handleManagerChange}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="mm-form-label">Login Password *</label>
                  <input
                    name="password"
                    type="password"
                    className="form-control mm-input"
                    placeholder="Minimum 8 characters"
                    value={managerForm.password}
                    onChange={handleManagerChange}
                    minLength={8}
                    maxLength={100}
                    autoComplete="new-password"
                    required
                  />
                  <small className="text-muted">
                    The manager will use this password to log in.
                  </small>
                </div>

                <div className="col-12">
                  <button
                    type="submit"
                    className="btn btn-primary mm-primary-btn"
                    disabled={creatingManager}
                  >
                    {creatingManager ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Creating Manager...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-person-plus me-2"></i>
                        Register Manager
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* ASSIGN MANAGER */}
          <div className="mm-card p-4 mb-4">
            <div className="d-flex align-items-center gap-3 mb-4">
              <div className="mm-stat-icon text-success bg-success bg-opacity-10">
                <i className="bi bi-diagram-3"></i>
              </div>
              <div>
                <h5 className="mm-section-title mb-1">Assign Manager to Employee</h5>
                <p className="mm-subtitle mb-0">
                  Select an employee and assign their reporting manager.
                </p>
              </div>
            </div>

            <form onSubmit={handleAssign}>
              <div className="row g-3 align-items-end">
                <div className="col-lg-5">
                  <label className="mm-form-label">Select Employee *</label>
                  <select
                    className="form-select mm-input"
                    value={assignment.employeeId}
                    onChange={e =>
                      setAssignment(prev => ({
                        ...prev,
                        employeeId: e.target.value
                      }))
                    }
                    required
                  >
                    <option value="">Choose an employee</option>
                    {employees.map(emp => (
                      <option key={emp.employeeId} value={emp.employeeId}>
                        {emp.employeeName} (ID: {emp.employeeId})
                        {emp.managerId != null ? ' - Already assigned' : ''}
                      </option>
                    ))}
                  </select>
                  <small className="text-muted">
                    {unassignedEmployees.length} employees currently unassigned.
                  </small>
                </div>

                <div className="col-lg-5">
                  <label className="mm-form-label">Select Manager *</label>
                  <select
                    className="form-select mm-input"
                    value={assignment.managerId}
                    onChange={e =>
                      setAssignment(prev => ({
                        ...prev,
                        managerId: e.target.value
                      }))
                    }
                    required
                  >
                    <option value="">Choose a manager</option>
                    {managers.map(manager => (
                      <option key={manager.managerId} value={manager.managerId}>
                        {manager.managerName} (ID: {manager.managerId})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-lg-2">
                  <button
                    type="submit"
                    className="btn btn-success w-100 rounded-3 py-2"
                    disabled={
                      assigningManager ||
                      !employees.length ||
                      !managers.length
                    }
                  >
                    {assigningManager ? (
                      <span className="spinner-border spinner-border-sm"></span>
                    ) : (
                      <>
                        <i className="bi bi-link-45deg me-1"></i>
                        Assign
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* MANAGERS TABLE */}
          <div className="mm-card mb-4 overflow-hidden">
            <div className="p-4 d-flex justify-content-between align-items-center flex-wrap gap-3 mm-card-header">
              <div>
                <h5 className="mm-section-title mb-1">Registered Managers</h5>
                <p className="mm-subtitle mb-0">
                  View all registered managers.
                </p>
              </div>

              <div className="d-flex flex-wrap gap-2 align-items-center">
                <div className="input-group mm-search">
                  <span className="input-group-text bg-white">
                    <i className="bi bi-search text-muted"></i>
                  </span>
                  <input
                    type="search"
                    className="form-control mm-input"
                    placeholder="Search managers..."
                    value={managerSearch}
                    onChange={e => setManagerSearch(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-success btn-sm rounded-3"
                  onClick={downloadManagersCSV}
                  disabled={filteredManagers.length === 0}
                  title="Download filtered manager list as CSV"
                >
                  <i className="bi bi-filetype-csv me-1"></i> CSV
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm rounded-3"
                  onClick={downloadManagersPDF}
                  disabled={filteredManagers.length === 0}
                  title="Download filtered manager list as PDF"
                >
                  <i className="bi bi-file-earmark-pdf me-1"></i> PDF
                </button>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table mm-table table-hover mb-0">
                <thead>
                  <tr>
                    <th>Manager</th>
                    <th>Manager ID</th>
                    <th>Email Address</th>
                    <th>Designation</th>
                    <th className="text-end">Team</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredManagers.length === 0 ? (
                    <tr>
                      <td colSpan="5">
                        <div className="mm-empty">
                          <i className="bi bi-person-badge fs-2 d-block mb-2"></i>
                          No managers found.
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredManagers.map(manager => (
                      <tr key={manager.managerId}>
                        <td>
                          <div className="d-flex align-items-center">
                            <span className="mm-avatar">
                              {(manager.managerName || 'M').charAt(0).toUpperCase()}
                            </span>
                            <span className="fw-semibold text-dark">
                              {manager.managerName}
                            </span>
                          </div>
                        </td>
                        <td>#{manager.managerId}</td>
                        <td>{manager.email}</td>
                        <td>{manager.designation}</td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="btn btn-outline-primary btn-sm rounded-3"
                            onClick={() => handleViewManagerEmployees(manager)}
                            title={`View employees assigned to ${manager.managerName || 'this manager'}`}
                          >
                            <i className="bi bi-people me-1"></i>
                            View Employees
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 border-top text-muted small">
              Showing {filteredManagers.length} of {managers.length} managers
            </div>
          </div>

          {/* MANAGER TEAM MODAL */}
          {selectedManager && (
            <div
              className="modal d-block"
              tabIndex="-1"
              role="dialog"
              aria-modal="true"
              style={{ background: 'rgba(15, 23, 42, 0.55)', zIndex: 1055 }}
              onClick={event => {
                if (event.target === event.currentTarget) {
                  setSelectedManager(null);
                }
              }}
            >
              <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
                <div className="modal-content border-0 rounded-4 shadow">
                  <div className="modal-header px-4 py-3">
                    <div>
                      <h5 className="modal-title fw-bold mb-1">
                        Employees Under {selectedManager.managerName}
                      </h5>
                      <div className="small text-muted">
                        Manager ID: #{selectedManager.managerId}
                        {selectedManager.designation ? ` • ${selectedManager.designation}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-close"
                      onClick={() => setSelectedManager(null)}
                      aria-label="Close"
                    />
                  </div>

                  <div className="modal-body p-4">
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                      <div className="small text-muted">
                        {managerEmployeesLoading
                          ? 'Loading team members...'
                          : `${managerEmployees.length} assigned employee${managerEmployees.length === 1 ? '' : 's'}`}
                      </div>
                      <div className="input-group mm-search">
                        <span className="input-group-text bg-white">
                          <i className="bi bi-search text-muted"></i>
                        </span>
                        <input
                          type="search"
                          className="form-control mm-input"
                          placeholder="Search team members..."
                          value={teamEmployeeSearch}
                          onChange={event => setTeamEmployeeSearch(event.target.value)}
                          disabled={managerEmployeesLoading}
                        />
                      </div>
                    </div>

                    {managerEmployeesLoading ? (
                      <div className="text-center py-5">
                        <div className="spinner-border text-primary mb-2" role="status"></div>
                        <div className="text-muted small">Loading assigned employees...</div>
                      </div>
                    ) : managerEmployeesError ? (
                      <div className="alert alert-danger rounded-3 mb-0">
                        <i className="bi bi-exclamation-triangle me-2"></i>
                        {managerEmployeesError}
                      </div>
                    ) : filteredManagerEmployees.length === 0 ? (
                      <div className="mm-empty border rounded-3">
                        <i className="bi bi-people fs-2 d-block mb-2"></i>
                        {managerEmployees.length === 0
                          ? 'No employees are currently assigned to this manager.'
                          : 'No employees match your search.'}
                      </div>
                    ) : (
                      <div className="table-responsive border rounded-3">
                        <table className="table mm-table table-hover mb-0">
                          <thead>
                            <tr>
                              <th>Employee</th>
                              <th>Employee ID</th>
                              <th>Email Address</th>
                              <th>Designation</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredManagerEmployees.map(employee => (
                              <tr key={employee.employeeId}>
                                <td>
                                  <div className="d-flex align-items-center">
                                    <span className="mm-avatar">
                                      {(employee.employeeName || 'E').charAt(0).toUpperCase()}
                                    </span>
                                    <span className="fw-semibold text-dark">
                                      {employee.employeeName || '—'}
                                    </span>
                                  </div>
                                </td>
                                <td>#{employee.employeeId ?? '—'}</td>
                                <td>{employee.email || '—'}</td>
                                <td>{employee.designation || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="modal-footer px-4 py-3">
                    <button
                      type="button"
                      className="btn btn-secondary rounded-3"
                      onClick={() => setSelectedManager(null)}
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* EMPLOYEE MAPPING TABLE */}
          <div className="mm-card overflow-hidden">
            <div className="p-4 d-flex justify-content-between align-items-center flex-wrap gap-3 mm-card-header">
              <div>
                <h5 className="mm-section-title mb-1">Employee Manager Mapping</h5>
                <p className="mm-subtitle mb-0">
                  Check which manager is assigned to each employee.
                </p>
              </div>

              <div className="d-flex flex-wrap gap-2 align-items-center">
                <select
                  className="form-select mm-input"
                  style={{ width: 'auto', minWidth: '190px' }}
                  value={managerFilter}
                  onChange={e => setManagerFilter(e.target.value)}
                  aria-label="Filter employees by manager"
                >
                  <option value="ALL">All Managers</option>
                  <option value="UNASSIGNED">No Manager</option>
                  {managers.map(manager => (
                    <option key={manager.managerId} value={manager.managerId}>
                      {manager.managerName}
                    </option>
                  ))}
                </select>

                <select
                  className="form-select mm-input"
                  style={{ width: 'auto' }}
                  value={assignmentFilter}
                  onChange={e => setAssignmentFilter(e.target.value)}
                >
                  <option value="ALL">All Employees</option>
                  <option value="ASSIGNED">Assigned</option>
                  <option value="UNASSIGNED">Unassigned</option>
                </select>

                <div className="input-group mm-search">
                  <span className="input-group-text bg-white">
                    <i className="bi bi-search text-muted"></i>
                  </span>
                  <input
                    type="search"
                    className="form-control mm-input"
                    placeholder="Search employees..."
                    value={employeeSearch}
                    onChange={e => setEmployeeSearch(e.target.value)}
                  />
                </div>

                <button
                  type="button"
                  className="btn btn-success btn-sm rounded-3"
                  onClick={downloadMappingCSV}
                  disabled={filteredEmployees.length === 0}
                  title="Download filtered employee-manager mapping as CSV"
                >
                  <i className="bi bi-filetype-csv me-1"></i> CSV
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm rounded-3"
                  onClick={downloadMappingPDF}
                  disabled={filteredEmployees.length === 0}
                  title="Download filtered employee-manager mapping as PDF"
                >
                  <i className="bi bi-file-earmark-pdf me-1"></i> PDF
                </button>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table mm-table table-hover mb-0">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Employee ID</th>
                    <th>Email Address</th>
                    <th>Assigned Manager</th>
                    <th>Assignment Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmployees.length === 0 ? (
                    <tr>
                      <td colSpan="5">
                        <div className="mm-empty">
                          <i className="bi bi-people fs-2 d-block mb-2"></i>
                          No employees found.
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredEmployees.map(employee => (
                      <tr key={employee.employeeId}>
                        <td>
                          <div className="d-flex align-items-center">
                            <span className="mm-avatar">
                              {(employee.employeeName || 'E').charAt(0).toUpperCase()}
                            </span>
                            <span className="fw-semibold text-dark">
                              {employee.employeeName}
                            </span>
                          </div>
                        </td>
                        <td>#{employee.employeeId}</td>
                        <td>{employee.email}</td>
                        <td>
                          {employee.managerId != null
                            ? getManagerName(employee.managerId)
                            : <span className="text-muted">—</span>}
                        </td>
                        <td>
                          {employee.managerId != null ? (
                            <span className="badge bg-success bg-opacity-10 text-success mm-badge">
                              <i className="bi bi-check-circle me-1"></i>
                              Assigned
                            </span>
                          ) : (
                            <span className="badge bg-warning bg-opacity-10 text-warning mm-badge">
                              <i className="bi bi-exclamation-circle me-1"></i>
                              Unassigned
                            </span>
                          )}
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

export default ManagerManagement;