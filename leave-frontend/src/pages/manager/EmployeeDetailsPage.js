import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { employeeApi } from '../../services/api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const getList = response => {
  const data = response?.data?.data ?? response?.data;
  return Array.isArray(data) ? data : [];
};

const escapeCSV = value => {
  const text = value == null ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

const getEmployeeId = employee =>
  employee.employeeUserId ?? employee.employeeId ?? employee.userId ?? employee.id ?? '';

const getEmployeeName = employee =>
  employee.employeeName ?? employee.name ?? employee.fullName ?? '';

const getEmployeeEmail = employee =>
  employee.email ?? employee.emailAddress ?? '';

const getDesignation = employee =>
  employee.designation ?? employee.jobTitle ?? employee.role ?? '';

const EmployeeDetailsPage = () => {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [designationFilter, setDesignationFilter] = useState('ALL');

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await employeeApi.get('/api/manager/leaves/employees');
      setEmployees(getList(response));
    } catch (err) {
      console.error('Employee details fetch error:', err);
      setError(
        err.response?.data?.message ||
        'Unable to load your assigned employees. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const designations = useMemo(
    () => [...new Set(employees.map(getDesignation).filter(Boolean))].sort(),
    [employees]
  );

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();
    return employees.filter(employee => {
      const searchable = [
        getEmployeeId(employee),
        getEmployeeName(employee),
        getEmployeeEmail(employee),
        getDesignation(employee),
        employee.department,
        employee.phone,
        employee.managerId
      ].join(' ').toLowerCase();

      const matchesSearch = searchable.includes(query);
      const matchesDesignation =
        designationFilter === 'ALL' ||
        getDesignation(employee) === designationFilter;

      return matchesSearch && matchesDesignation;
    });
  }, [employees, search, designationFilter]);

  const downloadCSV = () => {
    const headers = [
      'Employee ID',
      'Employee Name',
      'Email Address',
      'Designation',
      'Department',
      'Phone',
      'Manager ID'
    ];
    const rows = filteredEmployees.map(employee => [
      getEmployeeId(employee),
      getEmployeeName(employee),
      getEmployeeEmail(employee),
      getDesignation(employee),
      employee.department ?? '',
      employee.phone ?? employee.phoneNumber ?? '',
      employee.managerId ?? ''
    ]);
    const csv = [headers, ...rows]
      .map(row => row.map(escapeCSV).join(','))
      .join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;'
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'my-assigned-employees.csv';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const downloadPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(16);
    doc.text('My Assigned Employees', 14, 16);
    doc.setFontSize(9);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 23);
    doc.text(`Records: ${filteredEmployees.length}`, 14, 29);

    autoTable(doc, {
      startY: 35,
      head: [[
        'Employee ID',
        'Employee Name',
        'Email Address',
        'Designation',
        'Department',
        'Phone',
        'Manager ID'
      ]],
      body: filteredEmployees.map(employee => [
        getEmployeeId(employee),
        getEmployeeName(employee),
        getEmployeeEmail(employee),
        getDesignation(employee),
        employee.department ?? '-',
        employee.phone ?? employee.phoneNumber ?? '-',
        employee.managerId ?? '-'
      ]),
      styles: { fontSize: 8, cellPadding: 3, overflow: 'linebreak' },
      headStyles: { fillColor: [49, 94, 219] },
      alternateRowStyles: { fillColor: [245, 247, 251] },
      margin: { left: 14, right: 14 }
    });

    doc.save('my-assigned-employees.pdf');
  };

  return (
    <div className="container-fluid px-3 px-md-4 py-4" style={{ background: '#f8fafc', minHeight: '100vh' }}>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <button
            type="button"
            className="btn btn-link text-decoration-none p-0 mb-2"
            onClick={() => navigate('/manager/dashboard')}
          >
            <i className="bi bi-arrow-left me-2"></i>Back to Dashboard
          </button>
          <h3 className="fw-bold mb-1" style={{ color: '#172554' }}>Employee Details</h3>
          <p className="text-muted mb-0">View and manage information for employees assigned to you.</p>
        </div>
        <button
          type="button"
          className="btn btn-outline-primary rounded-3"
          onClick={fetchEmployees}
          disabled={loading}
        >
          <i className={`bi ${loading ? 'bi-arrow-repeat' : 'bi-arrow-clockwise'} me-2`}></i>
          Refresh
        </button>
      </div>

      {error && (
        <div className="alert alert-danger border-0 rounded-3">
          <i className="bi bi-exclamation-circle me-2"></i>{error}
        </div>
      )}

      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-xl-4">
          <div className="card border-0 shadow-sm h-100" style={{ borderRadius: 14 }}>
            <div className="card-body p-4 d-flex justify-content-between align-items-center">
              <div>
                <div className="text-muted small">Total Assigned Employees</div>
                <h2 className="fw-bold mb-0 mt-2">{employees.length}</h2>
              </div>
              <div className="rounded-3 bg-primary-subtle text-primary d-flex align-items-center justify-content-center" style={{ width: 48, height: 48 }}>
                <i className="bi bi-people-fill fs-4"></i>
              </div>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-4">
          <div className="card border-0 shadow-sm h-100" style={{ borderRadius: 14 }}>
            <div className="card-body p-4 d-flex justify-content-between align-items-center">
              <div>
                <div className="text-muted small">Filtered Results</div>
                <h2 className="fw-bold mb-0 mt-2">{filteredEmployees.length}</h2>
              </div>
              <div className="rounded-3 bg-info-subtle text-info d-flex align-items-center justify-content-center" style={{ width: 48, height: 48 }}>
                <i className="bi bi-funnel fs-4"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm overflow-hidden" style={{ borderRadius: 14 }}>
        <div className="card-header bg-white border-0 p-3 p-md-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <h5 className="fw-bold mb-1">My Team Members</h5>
              <p className="text-muted small mb-0">Search, filter, and export your employee list.</p>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <button type="button" className="btn btn-outline-success btn-sm rounded-3" onClick={downloadCSV} disabled={!filteredEmployees.length}>
                <i className="bi bi-filetype-csv me-1"></i>Download CSV
              </button>
              <button type="button" className="btn btn-outline-danger btn-sm rounded-3" onClick={downloadPDF} disabled={!filteredEmployees.length}>
                <i className="bi bi-filetype-pdf me-1"></i>Download PDF
              </button>
            </div>
          </div>
          <div className="row g-2 mt-3">
            <div className="col-12 col-md-7">
              <div className="input-group">
                <span className="input-group-text bg-white"><i className="bi bi-search text-muted"></i></span>
                <input
                  type="search"
                  className="form-control"
                  placeholder="Search by ID, name, email, designation..."
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                />
              </div>
            </div>
            <div className="col-12 col-md-5">
              <select className="form-select" value={designationFilter} onChange={event => setDesignationFilter(event.target.value)}>
                <option value="ALL">All Designations</option>
                {designations.map(designation => (
                  <option key={designation} value={designation}>{designation}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th className="small text-muted">EMPLOYEE</th>
                <th className="small text-muted">EMPLOYEE ID</th>
                <th className="small text-muted">EMAIL</th>
                <th className="small text-muted">DESIGNATION</th>
                <th className="small text-muted">DEPARTMENT</th>
                <th className="small text-muted text-end">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="text-center py-5">
                  <span className="spinner-border spinner-border-sm text-primary me-2"></span>
                  Loading employees...
                </td></tr>
              ) : filteredEmployees.length === 0 ? (
                <tr><td colSpan="6" className="text-center text-muted py-5">
                  {employees.length ? 'No employees match your filters.' : 'No employees are assigned to you yet.'}
                </td></tr>
              ) : filteredEmployees.map((employee, index) => {
                const employeeId = getEmployeeId(employee);
                return (
                  <tr key={employeeId || index}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <span className="rounded-circle bg-primary-subtle text-primary fw-bold d-inline-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 38, height: 38 }}>
                          {(getEmployeeName(employee).trim().charAt(0) || 'E').toUpperCase()}
                        </span>
                        <span className="fw-semibold">{getEmployeeName(employee) || 'Employee'}</span>
                      </div>
                    </td>
                    <td>#{employeeId || '-'}</td>
                    <td>{getEmployeeEmail(employee) || '-'}</td>
                    <td>{getDesignation(employee) || '-'}</td>
                    <td>{employee.department || '-'}</td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary rounded-3"
                        onClick={() => navigate(`/manager/employees/${employeeId}/leaves`, { state: { employee } })}
                        disabled={!employeeId}
                      >
                        <i className="bi bi-person-lines-fill me-1"></i>Details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-3 px-md-4 py-3 border-top text-muted small">
          Showing {filteredEmployees.length} of {employees.length} assigned employees
        </div>
      </div>
    </div>
  );
};

export default EmployeeDetailsPage;
