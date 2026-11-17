
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { employeeApi, managerApi } from '../../services/api';

const EmployeeLeaveHistory = () => {
  const { employeeUserId } = useParams();
  const location = useLocation();

  const [employee, setEmployee] = useState(
    location.state?.employee || null
  );
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [processingId, setProcessingId] = useState(null);
  const [actionAlert, setActionAlert] = useState({ text: '', type: '' });

  useEffect(() => {
    let cancelled = false;

    const fetchHistory = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await employeeApi.get(
          `/api/manager/leaves/employees/${employeeUserId}/history`
        );

        const data = response?.data?.data ?? response?.data;

        if (!cancelled) {
          setLeaves(Array.isArray(data) ? data : []);
        }

      } catch (err) {
        console.error('Employee history error:', err);

        if (!cancelled) {
          setError(
            err.response?.data?.message ||
            'Unable to load employee leave history.'
          );
        }
      }

      // Restore employee details when the page is opened directly.
      if (!location.state?.employee) {
        try {
          const employeeResponse = await employeeApi.get(
            '/api/manager/leaves/employees'
          );

          const employeeData =
            employeeResponse?.data?.data ?? employeeResponse?.data;

          const employees = Array.isArray(employeeData)
            ? employeeData
            : [];

          const selected = employees.find(
            item =>
              String(item.employeeUserId) === String(employeeUserId)
          );

          if (!cancelled && selected) {
            setEmployee(selected);
          }
        } catch (err) {
          console.error('Failed to restore employee profile:', err);
        }
      }

      if (!cancelled) {
        setLoading(false);
      }
    };

    if (location.state?.employee) {
      setEmployee(location.state.employee);
    }

    fetchHistory();

    return () => {
      cancelled = true;
    };
  }, [employeeUserId, location.state?.employee]);

  const count = status =>
    leaves.filter(
      leave => (leave.status || '').toUpperCase() === status
    ).length;

  const pendingCount = count('PENDING');
  const approvedCount = count('APPROVED');
  const rejectedCount = count('REJECTED');
  const cancelledCount = count('CANCELLED');

  const filteredLeaves = useMemo(() => {
    return leaves.filter(leave => {
      const status = (leave.status || '').toUpperCase();

      const matchesFilter =
        activeFilter === 'ALL' || status === activeFilter;

      const search = searchTerm.toLowerCase();

      const matchesSearch = [
        leave.leaveRequestId,
        leave.leaveType,
        leave.reason,
        leave.status,
        leave.startDate,
        leave.endDate
      ].some(value =>
        String(value ?? '').toLowerCase().includes(search)
      );

      return matchesFilter && matchesSearch;
    });
  }, [leaves, activeFilter, searchTerm]);

  const formatDate = value => {
    if (!value) return '-';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const statusClass = status => {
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
        return 'bg-light text-dark';
    }
  };

  const statusIcon = status => {
    switch ((status || '').toUpperCase()) {
      case 'APPROVED':
        return 'bi-check-circle-fill';

      case 'REJECTED':
        return 'bi-x-circle-fill';

      case 'PENDING':
        return 'bi-clock-fill';

      case 'CANCELLED':
        return 'bi-dash-circle-fill';

      default:
        return 'bi-circle';
    }
  };

  // Approve or reject a pending request directly from this employee's page.
  const handleDecision = async (leaveRequestId, decision) => {
    let rejectionReason = null;

    if (decision === 'REJECTED') {
      rejectionReason = window.prompt(
        'Please enter the reason for rejecting this leave request:'
      );

      if (rejectionReason === null) return;

      rejectionReason = rejectionReason.trim();

      if (!rejectionReason) {
        setActionAlert({
          text: 'Rejection reason is required.',
          type: 'warning'
        });
        return;
      }

      if (rejectionReason.length > 500) {
        setActionAlert({
          text: 'Rejection reason cannot exceed 500 characters.',
          type: 'warning'
        });
        return;
      }
    }

    setProcessingId(leaveRequestId);
    setActionAlert({ text: '', type: '' });

    try {
      await managerApi.post('/api/manager/decisions', {
        leaveRequestId,
        decision,
        rejectionReason
      });

      setActionAlert({
        text: `Leave request #${leaveRequestId} successfully ${decision.toLowerCase()}.`,
        type: 'success'
      });

      // Reload this employee's history so the updated status is displayed.
      const response = await employeeApi.get(
        `/api/manager/leaves/employees/${employeeUserId}/history`
      );
      const data = response?.data?.data ?? response?.data;
      setLeaves(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Leave decision failed:', err);
      setActionAlert({
        text:
          err.response?.data?.message ||
          'Failed to submit leave decision. Please try again.',
        type: 'danger'
      });
    } finally {
      setProcessingId(null);
    }
  };

  const filterOptions = [
    { label: 'All', value: 'ALL', count: leaves.length },
    { label: 'Pending', value: 'PENDING', count: pendingCount },
    { label: 'Approved', value: 'APPROVED', count: approvedCount },
    { label: 'Rejected', value: 'REJECTED', count: rejectedCount },
    { label: 'Cancelled', value: 'CANCELLED', count: cancelledCount }
  ];

  if (loading) {
    return (
      <div className="container-fluid py-5 text-center">
        <div className="spinner-border text-primary" role="status" />
        <p className="text-muted mt-3 mb-0">
          Loading employee details and leave history...
        </p>
      </div>
    );
  }

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">

      {/* Page Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <Link
            to="/manager/dashboard"
            className="text-decoration-none small fw-semibold"
          >
            <i className="bi bi-arrow-left me-2" />
            Back to Dashboard
          </Link>

          <div className="d-flex align-items-center gap-2 mt-3">
            <span
              className="rounded-3 bg-primary-subtle text-primary d-flex align-items-center justify-content-center"
              style={{ width: 42, height: 42 }}
            >
              <i className="bi bi-person-vcard fs-5" />
            </span>
            <div>
              <h3 className="fw-bold mb-0">Employee Details</h3>
              <p className="text-muted small mb-0">
                Employee profile and complete leave history
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="alert alert-danger border-0 shadow-sm rounded-3">
          <i className="bi bi-exclamation-circle me-2" />
          {error}
        </div>
      )}

      {actionAlert.text && (
        <div className={`alert alert-${actionAlert.type} alert-dismissible fade show rounded-3`} role="alert">
          {actionAlert.text}
          <button
            type="button"
            className="btn-close"
            onClick={() => setActionAlert({ text: '', type: '' })}
            aria-label="Close"
          />
        </div>
      )}

      {/* Employee Profile */}
      {employee ? (
        <div className="card border-0 shadow-sm rounded-4 mb-4">
          <div className="card-body p-3 p-lg-4">

            <div className="d-flex flex-wrap align-items-center gap-3">
              <div
                className="rounded-circle bg-primary-subtle text-primary fw-bold d-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: 75, height: 75, fontSize: 28 }}
              >
                {(employee.employeeName || 'E')
                  .trim()
                  .charAt(0)
                  .toUpperCase()}
              </div>

              <div className="flex-grow-1">
                <h4 className="fw-bold mb-1">
                  {employee.employeeName || 'Employee'}
                </h4>

                <span className="badge bg-primary-subtle text-primary rounded-pill mb-2">
                  {employee.designation || 'Employee'}
                </span>

                <div className="text-muted small">
                  <i className="bi bi-envelope me-2" />
                  {employee.email || 'Email not available'}
                </div>
              </div>

              <div className="text-start text-lg-end">
                <span className="text-muted small d-block">
                  Employee Profile ID
                </span>
                <span className="fw-bold">
                  #{employee.employeeId ?? '-'}
                </span>
              </div>
            </div>

            <hr className="my-4" />

            <div className="row g-3">
              <div className="col-6 col-md-4">
                <div className="bg-light rounded-3 p-3 h-100">
                  <div className="text-muted small mb-1">
                    Employee User ID
                  </div>
                  <div className="fw-semibold">
                    #{employee.employeeUserId ?? employeeUserId}
                  </div>
                </div>
              </div>

              <div className="col-6 col-md-4">
                <div className="bg-light rounded-3 p-3 h-100">
                  <div className="text-muted small mb-1">
                    Total Leave Requests
                  </div>
                  <div className="fw-semibold">
                    {leaves.length}
                  </div>
                </div>
              </div>

              <div className="col-12 col-md-4">
                <div className="bg-light rounded-3 p-3 h-100">
                  <div className="text-muted small mb-1">
                    Email Address
                  </div>
                  <div className="fw-semibold text-break">
                    {employee.email || '-'}
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      ) : (
        <div className="alert alert-warning rounded-3 border-0">
          <i className="bi bi-person-exclamation me-2" />
          Employee profile details are unavailable. Employee User ID: {employeeUserId}
        </div>
      )}

      {/* Leave Statistics */}
      <div className="row g-3 mb-4">

        <div className="col-6 col-md-4 col-xl">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted small">Total Requests</span>
                <i className="bi bi-calendar3 text-primary fs-5" />
              </div>
              <h3 className="fw-bold mb-0">{leaves.length}</h3>
              <small className="text-muted">All leave applications</small>
            </div>
          </div>
        </div>

        <div className="col-6 col-md-4 col-xl">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted small">Pending</span>
                <i className="bi bi-clock text-warning fs-5" />
              </div>
              <h3 className="fw-bold text-warning mb-0">{pendingCount}</h3>
              <small className="text-muted">Awaiting decision</small>
            </div>
          </div>
        </div>

        <div className="col-6 col-md-4 col-xl">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted small">Approved</span>
                <i className="bi bi-check-circle text-success fs-5" />
              </div>
              <h3 className="fw-bold text-success mb-0">{approvedCount}</h3>
              <small className="text-muted">Accepted requests</small>
            </div>
          </div>
        </div>

        <div className="col-6 col-md-4 col-xl">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted small">Rejected</span>
                <i className="bi bi-x-circle text-danger fs-5" />
              </div>
              <h3 className="fw-bold text-danger mb-0">{rejectedCount}</h3>
              <small className="text-muted">Declined requests</small>
            </div>
          </div>
        </div>

        <div className="col-6 col-md-4 col-xl">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted small">Cancelled</span>
                <i className="bi bi-dash-circle text-secondary fs-5" />
              </div>
              <h3 className="fw-bold text-secondary mb-0">{cancelledCount}</h3>
              <small className="text-muted">Cancelled requests</small>
            </div>
          </div>
        </div>

      </div>

      {/* Leave History */}
      <div className="card border-0 shadow-sm rounded-4">

        <div className="card-header bg-white border-0 px-3 px-lg-4 pt-4 pb-3">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <h5 className="fw-bold mb-1">Complete Leave History</h5>
              <p className="text-muted small mb-0">
                View and search all leave applications submitted by this employee.
              </p>
            </div>

            <span className="badge bg-light text-dark border rounded-pill px-3 py-2">
              {filteredLeaves.length} records
            </span>
          </div>
        </div>

        <div className="card-body px-3 px-lg-4">

          {/* Search */}
          <div className="row mb-3">
            <div className="col-12 col-lg-6">
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0">
                  <i className="bi bi-search text-muted" />
                </span>

                <input
                  type="text"
                  className="form-control bg-light border-start-0"
                  placeholder="Search by request ID, leave type, reason..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />

                {searchTerm && (
                  <button
                    className="btn btn-light border"
                    onClick={() => setSearchTerm('')}
                    title="Clear search"
                  >
                    <i className="bi bi-x-lg" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Status Filters */}
          <div className="d-flex flex-wrap gap-2 mb-4">
            {filterOptions.map(filter => (
              <button
                key={filter.value}
                className={`btn btn-sm rounded-pill px-3 ${
                  activeFilter === filter.value
                    ? 'btn-primary'
                    : 'btn-outline-secondary'
                }`}
                onClick={() => setActiveFilter(filter.value)}
              >
                {filter.label}
                <span className="ms-2">{filter.count}</span>
              </button>
            ))}
          </div>

          {/* Empty State */}
          {filteredLeaves.length === 0 ? (
            <div className="text-center py-5">
              <div
                className="bg-light rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3"
                style={{ width: 75, height: 75 }}
              >
                <i className="bi bi-calendar-x fs-2 text-muted" />
              </div>

              <h6 className="fw-bold">No leave requests found</h6>

              <p className="text-muted small mb-3">
                {searchTerm
                  ? 'Try another search term or change the selected filter.'
                  : 'This employee has no leave applications in this category.'}
              </p>

              {(searchTerm || activeFilter !== 'ALL') && (
                <button
                  className="btn btn-sm btn-outline-primary rounded-pill px-3"
                  onClick={() => {
                    setSearchTerm('');
                    setActiveFilter('ALL');
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>

          ) : (
            /* Leave History Table */
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">

                <thead className="table-light">
                  <tr>
                    <th className="py-3">Request ID</th>
                    <th>Leave Type</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Reason</th>
                    <th>Applied At</th>
                    <th>Status</th>
                    <th className="text-end">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredLeaves.map((leave, index) => (
                    <tr key={leave.leaveRequestId ?? index}>

                      <td className="fw-semibold text-primary">
                        #{leave.leaveRequestId ?? '-'}
                      </td>

                      <td>
                        <span className="fw-semibold">
                          {leave.leaveType || '-'}
                        </span>
                      </td>

                      <td className="text-nowrap">
                        {formatDate(leave.startDate)}
                      </td>

                      <td className="text-nowrap">
                        {formatDate(leave.endDate)}
                      </td>

                      <td style={{ minWidth: 180, maxWidth: 280 }}>
                        <span
                          className="d-inline-block text-truncate"
                          style={{ maxWidth: 250 }}
                          title={leave.reason || ''}
                        >
                          {leave.reason || '-'}
                        </span>
                      </td>

                      <td className="text-nowrap">
                        <small>{formatDate(leave.appliedAt)}</small>
                      </td>

                      <td>
                        <span className={`badge rounded-pill px-3 py-2 ${statusClass(leave.status)}`}>
                          <i className={`bi ${statusIcon(leave.status)} me-1`} />
                          {leave.status || 'UNKNOWN'}
                        </span>
                      </td>

                      <td className="text-end">
                        {(leave.status || '').toUpperCase() === 'PENDING' ? (
                          <div className="d-flex justify-content-end flex-wrap gap-2">
                            <button
                              type="button"
                              className="btn btn-success btn-sm rounded-3"
                              disabled={processingId !== null}
                              onClick={() => handleDecision(leave.leaveRequestId, 'APPROVED')}
                            >
                              {processingId === leave.leaveRequestId ? (
                                <span className="spinner-border spinner-border-sm" role="status" />
                              ) : (
                                <>
                                  <i className="bi bi-check-lg me-1" />
                                  Approve
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm rounded-3"
                              disabled={processingId !== null}
                              onClick={() => handleDecision(leave.leaveRequestId, 'REJECTED')}
                            >
                              <i className="bi bi-x-lg me-1" />
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-muted small">No action</span>
                        )}
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}

          {/* Footer */}
          {filteredLeaves.length > 0 && (
            <div className="mt-3">
              <small className="text-muted">
                Showing {filteredLeaves.length} of {leaves.length} leave requests.
              </small>
            </div>
          )}

        </div>
      </div>

    </div>
  );
};

export default EmployeeLeaveHistory;