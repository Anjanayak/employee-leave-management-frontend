
import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { managerApi, employeeApi } from '../../services/api';

export const ManagerDashboard = () => {
  const navigate = useNavigate();

  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [decisions, setDecisions] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [assignedEmployees, setAssignedEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [employeeError, setEmployeeError] = useState('');

  const getList = (response) => {
    const data = response?.data?.data ?? response?.data;
    return Array.isArray(data) ? data : [];
  };

  const getField = (item, fields) => {
    const sources = [
      item,
      item?.leaveApplication,
      item?.leaveRequest,
      item?.leave,
      item?.employee
    ];

    for (const source of sources) {
      if (!source) continue;

      for (const field of fields) {
        const value = source[field];

        if (value !== undefined && value !== null && value !== '') {
          return value;
        }
      }
    }

    return null;
  };

  const getRequestId = (item) =>
    getField(item, ['leaveRequestId', 'requestId', 'leaveId', 'id']);

  const getRequestStatus = (item) =>
    String(
      getField(item, ['status', 'decision', 'leaveStatus']) || 'PENDING'
    ).toUpperCase();

  const getEmployeeName = (item) => {
    const directName = getField(item, [
      'employeeName',
      'name',
      'fullName'
    ]);

    if (directName) return directName;

    const firstName = getField(item, ['firstName', 'first_name']);
    const lastName = getField(item, ['lastName', 'last_name']);

    return [firstName, lastName].filter(Boolean).join(' ') || 'N/A';
  };

  const getLeaveType = (item) =>
    getField(item, [
      'leaveType',
      'leaveTypeName',
      'leave_type',
      'type',
      'typeName'
    ]) || '-';

  const getStartDate = (item) =>
    getField(item, [
      'startDate',
      'fromDate',
      'leaveStartDate',
      'start_date',
      'from_date'
    ]) || '-';

  const getEndDate = (item) =>
    getField(item, [
      'endDate',
      'toDate',
      'leaveEndDate',
      'end_date',
      'to_date'
    ]) || '-';

  const getReason = (item) =>
    getField(item, [
      'reason',
      'leaveReason',
      'description',
      'remarks',
      'leave_reason'
    ]) || '-';

  const formatDate = (value) => {
    if (!value || value === '-') return '-';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return String(value);
    }

    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  // Fetch dashboard data
  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const results = await Promise.allSettled([
        managerApi.get('/api/manager/decisions/pending'),
        managerApi.get('/api/manager/decisions/history'),
        managerApi.get('/api/notifications/manager')
      ]);

      const [pendingResult, historyResult, notificationResult] = results;

      if (pendingResult.status === 'fulfilled') {
        setPendingLeaves(getList(pendingResult.value));
      } else {
        console.error('Pending leaves:', pendingResult.reason);
      }

      if (historyResult.status === 'fulfilled') {
        setDecisions(getList(historyResult.value));
      } else {
        console.error('Decision history:', historyResult.reason);
      }

      if (notificationResult.status === 'fulfilled') {
        setNotifications(getList(notificationResult.value));
      } else {
        console.error('Notifications:', notificationResult.reason);
      }

      if (results.every(result => result.status === 'rejected')) {
        setError('Unable to load dashboard data. Please try again.');
      }
    } catch (err) {
      console.error('Dashboard error:', err);
      setError('Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch assigned employees
  const fetchAssignedEmployees = useCallback(async () => {
    setEmployeesLoading(true);
    setEmployeeError('');

    try {
      const response = await employeeApi.get(
        '/api/manager/leaves/employees'
      );

      setAssignedEmployees(getList(response));
    } catch (err) {
      console.error('Assigned employees error:', err);

      setEmployeeError(
        err.response?.data?.message ||
        'Unable to load assigned employees.'
      );
    } finally {
      setEmployeesLoading(false);
    }
  }, []);

  const refreshAll = () => {
    fetchDashboard();
    fetchAssignedEmployees();
  };

  useEffect(() => {
    fetchDashboard();
    fetchAssignedEmployees();
  }, [fetchDashboard, fetchAssignedEmployees]);

  // Combine pending requests and decision history
  const allRequests = [...pendingLeaves, ...decisions].reduce(
    (uniqueRequests, item) => {
      const requestId = getRequestId(item);

      if (requestId == null) {
        uniqueRequests.push(item);
        return uniqueRequests;
      }

      const existingIndex = uniqueRequests.findIndex(
        request => getRequestId(request) === requestId
      );

      if (existingIndex === -1) {
        uniqueRequests.push(item);
      } else {
        uniqueRequests[existingIndex] = {
          ...uniqueRequests[existingIndex],
          ...item
        };
      }

      return uniqueRequests;
    },
    []
  );

  // Statistics
  const approvedCount = allRequests.filter(
    item => getRequestStatus(item) === 'APPROVED'
  ).length;

  const rejectedCount = allRequests.filter(
    item => getRequestStatus(item) === 'REJECTED'
  ).length;

  const pendingCount = allRequests.filter(
    item => getRequestStatus(item) === 'PENDING'
  ).length;

  const unreadNotificationCount = notifications.filter(
    notification => notification.isRead !== true
  ).length;

  const stats = [
    {
      title: 'Total Requests',
      value: allRequests.length,
      icon: 'bi-list-check',
      color: 'primary',
      description: 'All leave applications',
      filter: 'ALL'
    },
    {
      title: 'Pending',
      value: pendingCount,
      icon: 'bi-hourglass-split',
      color: 'warning',
      description: 'Awaiting your review',
      filter: 'PENDING'
    },
    {
      title: 'Approved',
      value: approvedCount,
      icon: 'bi-check-circle',
      color: 'success',
      description: 'Approved requests',
      filter: 'APPROVED'
    },
    {
      title: 'Rejected',
      value: rejectedCount,
      icon: 'bi-x-circle',
      color: 'danger',
      description: 'Rejected requests',
      filter: 'REJECTED'
    }
  ];

  const getStatusBadge = (status) => {
    switch ((status || '').toUpperCase()) {
      case 'APPROVED':
        return 'bg-success-subtle text-success';
      case 'REJECTED':
        return 'bg-danger-subtle text-danger';
      case 'PENDING':
        return 'bg-warning-subtle text-warning-emphasis';
      case 'CANCELLED':
        return 'bg-secondary-subtle text-secondary';
      default:
        return 'bg-secondary-subtle text-secondary';
    }
  };

  // Initial loader
  if (loading) {
    return (
      <div className="container-fluid px-3 px-lg-4 py-5">
        <div className="text-center">
          <div className="spinner-border text-primary" role="status" />
          <p className="text-muted mt-3 mb-0">
            Loading your manager dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="container-fluid px-3 px-md-4 py-4"
      style={{
        background: '#f8fafc',
        minHeight: '100vh'
      }}
    >
      {/* Dashboard Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <p className="text-primary fw-bold small mb-2">
            MANAGEMENT PORTAL
          </p>

          <h3
            className="fw-bold mb-1"
            style={{ color: '#172554' }}
          >
            Manager Dashboard
          </h3>

          <p className="text-muted mb-0">
            Monitor your team, review leave requests and manage employee activities.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary rounded-3 px-3 py-2 shadow-sm"
          onClick={refreshAll}
          disabled={loading || employeesLoading}
        >
          <i className="bi bi-arrow-clockwise me-2"></i>
          Refresh Dashboard
        </button>
      </div>

      {/* Dashboard Error */}
      {error && (
        <div className="alert alert-danger border-0 shadow-sm rounded-3">
          <i className="bi bi-exclamation-circle me-2"></i>
          {error}
        </div>
      )}

      {/* Statistics Cards */}
      <div className="row g-3 mb-4">
        {stats.map(stat => (
          <div className="col-6 col-xl-2" key={stat.title}>
            <button
              type="button"
              onClick={() =>
                navigate(`/manager/leave-requests?status=${stat.filter}`)
              }
              className="card border-0 shadow-sm h-100 w-100 text-start"
              style={{
                borderRadius: '14px',
                background: '#fff',
                cursor: 'pointer',
                transition: 'transform 0.2s ease'
              }}
            >
              <div className="card-body p-3">
                <div className="d-flex justify-content-between align-items-start mb-3">
                  <span
                    className={`rounded-3 bg-${stat.color}-subtle text-${stat.color} d-flex align-items-center justify-content-center`}
                    style={{ width: 44, height: 44 }}
                  >
                    <i className={`bi ${stat.icon} fs-5`}></i>
                  </span>

                  <i className="bi bi-arrow-up-right text-muted"></i>
                </div>

                <h3 className="fw-bold mb-1">{stat.value}</h3>
                <div className="fw-semibold small mb-1">{stat.title}</div>
                <p className="text-muted small mb-0">{stat.description}</p>
              </div>
            </button>
          </div>
        ))}

        {/* Total Assigned Employees */}
        <div className="col-6 col-xl-2">
          <button
            type="button"
            onClick={() => navigate('/manager/employees')}
            className="card border-0 shadow-sm h-100 w-100 text-start"
            style={{
              borderRadius: '14px',
              background: '#fff',
              cursor: 'pointer',
              transition: 'transform 0.2s ease'
            }}
          >
            <div className="card-body p-3">
              <div className="d-flex justify-content-between align-items-start mb-3">
                <span
                  className="rounded-3 bg-info-subtle text-info d-flex align-items-center justify-content-center"
                  style={{ width: 44, height: 44 }}
                >
                  <i className="bi bi-people-fill fs-5"></i>
                </span>
                <i className="bi bi-arrow-up-right text-muted"></i>
              </div>
              <h3 className="fw-bold mb-1">{assignedEmployees.length}</h3>
              <div className="fw-semibold small mb-1">Total Employees</div>
              <p className="text-muted small mb-0">View your assigned team</p>
            </div>
          </button>
        </div>

      </div>

      {/* Pending Requests Summary */}
      <div className="card border-0 shadow-sm mb-4"
        style={{ borderRadius: '14px' }}
      >
        <div className="card-body p-3 p-md-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div>
              <h5 className="fw-bold mb-1" style={{ color: '#172554' }}>
                Pending Leave Requests
              </h5>
              <p className="text-muted small mb-0">
                Applications awaiting your decision.
              </p>
            </div>

            <Link
              to="/manager/leave-requests?status=PENDING"
              className="btn btn-outline-primary btn-sm rounded-3"
            >
              View All <i className="bi bi-arrow-right ms-1"></i>
            </Link>
          </div>

          {pendingCount === 0 ? (
            <div className="text-center py-4">
              <i className="bi bi-check-circle text-success fs-1"></i>
              <h6 className="fw-bold mt-2">All caught up!</h6>
              <p className="text-muted small mb-0">
                There are no pending leave requests.
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="small text-muted">EMPLOYEE</th>
                    <th className="small text-muted">LEAVE TYPE</th>
                    <th className="small text-muted">START DATE</th>
                    <th className="small text-muted">END DATE</th>
                    <th className="small text-muted">STATUS</th>
                    <th className="small text-muted text-end">ACTION</th>
                  </tr>
                </thead>

                <tbody>
                  {pendingLeaves
                    .filter(item => getRequestStatus(item) === 'PENDING')
                    .slice(0, 5)
                    .map((item, index) => (
                      <tr key={getRequestId(item) ?? index}>
                        <td className="fw-semibold">
                          {getEmployeeName(item)}
                        </td>

                        <td>{getLeaveType(item)}</td>

                        <td className="small">
                          {formatDate(getStartDate(item))}
                        </td>

                        <td className="small">
                          {formatDate(getEndDate(item))}
                        </td>

                        <td>
                          <span className={`badge rounded-pill px-3 py-2 ${getStatusBadge(getRequestStatus(item))}`}>
                            Pending
                          </span>
                        </td>

                        <td className="text-end">
                          <button
                            className="btn btn-sm btn-outline-primary rounded-3"
                            onClick={() =>
                              navigate('/manager/leave-requests?status=PENDING')
                            }
                          >
                            Review
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Assigned Employees */}
      <div
        className="card border-0 shadow-sm mb-4"
        style={{ borderRadius: '14px' }}
      >
        <div className="card-header bg-white border-0 px-3 px-md-4 pt-4 pb-3">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <i className="bi bi-people-fill text-primary fs-5"></i>
                <h5 className="fw-bold mb-0">My Assigned Employees</h5>
              </div>

              <p className="text-muted small mb-0">
                View your team members and their leave history.
              </p>
            </div>

            <div className="d-flex align-items-center gap-2">
              <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2">
                {assignedEmployees.length} Employees
              </span>

              <button
                type="button"
                className="btn btn-sm btn-outline-primary rounded-3"
                onClick={fetchAssignedEmployees}
                disabled={employeesLoading}
              >
                <i className={`bi ${employeesLoading ? 'bi-arrow-repeat' : 'bi-arrow-clockwise'} me-1`}></i>
                {employeesLoading ? 'Loading' : 'Refresh'}
              </button>
            </div>
          </div>
        </div>

        <div className="card-body px-3 px-md-4 pb-4">
          {employeeError && (
            <div className="alert alert-danger border-0 rounded-3">
              <i className="bi bi-exclamation-circle me-2"></i>
              {employeeError}
            </div>
          )}

          {employeesLoading ? (
            <div className="text-center py-5">
              <div className="spinner-border spinner-border-sm text-primary"></div>
              <p className="text-muted small mt-2 mb-0">
                Loading your team...
              </p>
            </div>
          ) : assignedEmployees.length === 0 ? (
            <div className="text-center py-5">
              <div
                className="bg-light rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3"
                style={{ width: 72, height: 72 }}
              >
                <i className="bi bi-people fs-2 text-muted"></i>
              </div>

              <h6 className="fw-bold">No employees assigned</h6>

              <p className="text-muted small mb-0">
                Employees assigned to you will appear here.
              </p>
            </div>
          ) : (
            <div className="row g-3">
              {assignedEmployees.map((employee, index) => (
                <div
                  className="col-12 col-md-6 col-xl-4"
                  key={employee.employeeUserId ?? index}
                >
                  <div
                    className="card h-100 border-0 bg-light"
                    style={{ borderRadius: '12px' }}
                  >
                    <div className="card-body p-3">
                      <div className="d-flex align-items-center gap-3 mb-3">
                        <div
                          className="rounded-circle bg-primary-subtle text-primary fw-bold d-flex align-items-center justify-content-center flex-shrink-0"
                          style={{
                            width: 48,
                            height: 48,
                            fontSize: 18
                          }}
                        >
                          {(employee.employeeName || 'E')
                            .trim()
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div className="overflow-hidden">
                          <h6 className="fw-bold mb-1 text-truncate">
                            {employee.employeeName || 'Employee'}
                          </h6>

                          <span className="text-muted small">
                            {employee.designation || 'Employee'}
                          </span>
                        </div>
                      </div>

                      <div className="small text-muted mb-3 text-break">
                        <i className="bi bi-envelope me-2"></i>
                        {employee.email || 'Email not available'}
                      </div>

                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm rounded-3 w-100"
                        onClick={() =>
                          navigate(
                            `/manager/employees/${employee.employeeUserId}/leaves`,
                            { state: { employee } }
                          )
                        }
                      >
                        <i className="bi bi-person-lines-fill me-2"></i>
                        View Employee Details
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-muted small mt-4">
        <i className="bi bi-shield-check me-1"></i>
        Employee Leave Management System
      </div>
    </div>
  );
};
