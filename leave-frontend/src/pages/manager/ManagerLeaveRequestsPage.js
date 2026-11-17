import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { managerApi } from '../../services/api';

const getRequestStatus = request =>
  String(request?.status || request?.decision || 'PENDING').toUpperCase();

const getRequestId = request =>
  request?.leaveRequestId ?? request?.requestId ?? request?.id;

const extractList = response => {
  const data = response?.data?.data ?? response?.data;
  return Array.isArray(data) ? data : [];
};

const ManagerLeaveRequestsPage = () => {
  const [searchParams] = useSearchParams();

  const requestedStatus = String(searchParams.get('status') || 'ALL').toUpperCase();
  const validStatuses = ['ALL', 'PENDING', 'APPROVED', 'REJECTED'];
  const statusFilter = validStatuses.includes(requestedStatus)
    ? requestedStatus
    : 'ALL';

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState(statusFilter);
  const [processingId, setProcessingId] = useState(null);
  const [alertMsg, setAlertMsg] = useState({ text: '', type: '' });

  useEffect(() => {
    setActiveFilter(statusFilter);
  }, [statusFilter]);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError('');

      const [pendingResponse, historyResponse] = await Promise.all([
        managerApi.get('/api/manager/decisions/pending'),
        managerApi.get('/api/manager/decisions/history')
      ]);

      const combined = [
        ...extractList(pendingResponse),
        ...extractList(historyResponse)
      ];

      // Keep one record per leave request and exclude employee-cancelled requests
      // from this manager decision page.
      const uniqueById = new Map();
      const recordsWithoutId = [];

      combined.forEach(item => {
        const status = getRequestStatus(item);
        if (status === 'CANCELLED') return;

        const id = getRequestId(item);
        if (id === null || id === undefined) {
          recordsWithoutId.push(item);
          return;
        }

        const key = String(id);
        const existing = uniqueById.get(key);
        uniqueById.set(key, existing ? { ...existing, ...item } : item);
      });

      setRequests([...uniqueById.values(), ...recordsWithoutId]);
    } catch (err) {
      console.error('Leave requests error:', err);
      setError(
        err.response?.data?.message ||
          'Unable to load leave requests. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
    // Fetch once when the page mounts.
    }, []);

  const pendingCount = requests.filter(
    item => getRequestStatus(item) === 'PENDING'
  ).length;

  const approvedCount = requests.filter(
    item => getRequestStatus(item) === 'APPROVED'
  ).length;

  const rejectedCount = requests.filter(
    item => getRequestStatus(item) === 'REJECTED'
  ).length;

  const handleDecision = async (leaveRequestId, decision) => {
    let rejectionReason = null;

    if (decision === 'REJECTED') {
      const enteredReason = window.prompt(
        'Please enter the reason for rejecting this leave request:'
      );

      if (enteredReason === null) return;

      rejectionReason = enteredReason.trim();

      if (!rejectionReason) {
        setAlertMsg({
          text: 'Rejection reason is required.',
          type: 'warning'
        });
        return;
      }

      if (rejectionReason.length > 500) {
        setAlertMsg({
          text: 'Rejection reason cannot exceed 500 characters.',
          type: 'warning'
        });
        return;
      }
    }

    try {
      setProcessingId(leaveRequestId);
      setAlertMsg({ text: '', type: '' });
      setError('');

      await managerApi.post('/api/manager/decisions', {
        leaveRequestId,
        decision,
        rejectionReason
      });

      setRequests(previousRequests =>
        previousRequests.map(item => {
          const itemId = getRequestId(item);

          return String(itemId) === String(leaveRequestId)
            ? { ...item, status: decision, decision }
            : item;
        })
      );

      setAlertMsg({
        text: `Leave request #${leaveRequestId} successfully ${decision.toLowerCase()}.`,
        type: 'success'
      });
    } catch (err) {
      console.error('Decision submission failed:', err);
      setAlertMsg({
        text:
          err.response?.data?.message ||
          'Failed to submit leave decision.',
        type: 'danger'
      });
    } finally {
      setProcessingId(null);
    }
  };

  const filteredRequests = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return requests.filter(request => {
      const status = getRequestStatus(request);
      const matchesFilter =
        activeFilter === 'ALL' || status === activeFilter;

      const matchesSearch = [
        getRequestId(request),
        request.employeeName,
        request.employeeEmail,
        request.employeeId,
        request.leaveType,
        request.reason,
        status
      ].some(value => String(value ?? '').toLowerCase().includes(search));

      return matchesFilter && matchesSearch;
    });
  }, [requests, activeFilter, searchTerm]);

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
    switch (String(status || '').toUpperCase()) {
      case 'APPROVED':
        return 'bg-success-subtle text-success';
      case 'REJECTED':
        return 'bg-danger-subtle text-danger';
      case 'PENDING':
        return 'bg-warning-subtle text-warning-emphasis';
      default:
        return 'bg-light text-dark';
    }
  };

  const statusIcon = status => {
    switch (String(status || '').toUpperCase()) {
      case 'APPROVED':
        return 'bi-check-circle-fill';
      case 'REJECTED':
        return 'bi-x-circle-fill';
      case 'PENDING':
        return 'bi-clock-fill';
      default:
        return 'bi-circle';
    }
  };

  const filterOptions = [
    { label: 'All', value: 'ALL', count: requests.length },
    { label: 'Pending', value: 'PENDING', count: pendingCount },
    { label: 'Approved', value: 'APPROVED', count: approvedCount },
    { label: 'Rejected', value: 'REJECTED', count: rejectedCount }
  ];

  const titleMap = {
    ALL: 'All Leave Requests',
    PENDING: 'Pending Leave Requests',
    APPROVED: 'Approved Leave Requests',
    REJECTED: 'Rejected Leave Requests'
  };

  const title = titleMap[activeFilter] || 'Leave Requests';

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
              <i className="bi bi-calendar-check fs-5" />
            </span>

            <div>
              <h3 className="fw-bold mb-0">{title}</h3>
              <p className="text-muted small mb-0">
                Review leave applications submitted by your assigned employees.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-outline-primary rounded-3"
          onClick={fetchRequests}
          disabled={loading}
        >
          <i className="bi bi-arrow-clockwise me-2" />
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="alert alert-danger border-0 shadow-sm rounded-3">
          <i className="bi bi-exclamation-circle me-2" />
          {error}
          <button
            type="button"
            className="btn btn-sm btn-outline-danger ms-3"
            onClick={() => setError('')}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Decision feedback */}
      {alertMsg.text && (
        <div
          className={`alert alert-${alertMsg.type} alert-dismissible fade show`}
          role="alert"
        >
          {alertMsg.text}
          <button
            type="button"
            className="btn-close"
            onClick={() => setAlertMsg({ text: '', type: '' })}
            aria-label="Close"
          />
        </div>
      )}

      {/* Summary Cards */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-3 p-lg-4">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted small">Total Requests</span>
                <i className="bi bi-calendar3 text-primary fs-5" />
              </div>
              <h3 className="fw-bold mb-1">{requests.length}</h3>
              <small className="text-muted">All leave applications</small>
            </div>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-3 p-lg-4">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted small">Pending</span>
                <i className="bi bi-clock text-warning fs-5" />
              </div>
              <h3 className="fw-bold text-warning mb-1">{pendingCount}</h3>
              <small className="text-muted">Awaiting your decision</small>
            </div>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-3 p-lg-4">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted small">Approved</span>
                <i className="bi bi-check-circle text-success fs-5" />
              </div>
              <h3 className="fw-bold text-success mb-1">{approvedCount}</h3>
              <small className="text-muted">Accepted requests</small>
            </div>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-3 p-lg-4">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted small">Rejected</span>
                <i className="bi bi-x-circle text-danger fs-5" />
              </div>
              <h3 className="fw-bold text-danger mb-1">{rejectedCount}</h3>
              <small className="text-muted">Declined requests</small>
            </div>
          </div>
        </div>
      </div>

      {/* Leave Request History */}
      <div className="card border-0 shadow-sm rounded-4">
        <div className="card-header bg-white border-0 px-3 px-lg-4 pt-4 pb-3">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <h5 className="fw-bold mb-1">Leave Request History</h5>
              <p className="text-muted small mb-0">
                Search and filter requests by employee, leave type or status.
              </p>
            </div>

            <span className="badge bg-light text-dark border rounded-pill px-3 py-2">
              {filteredRequests.length} records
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
                  placeholder="Search employee, request ID, leave type..."
                  value={searchTerm}
                  onChange={event => setSearchTerm(event.target.value)}
                />

                {searchTerm && (
                  <button
                    type="button"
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
                type="button"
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

          {/* Loading */}
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status" />
              <p className="text-muted mt-3 mb-0">
                Loading leave requests...
              </p>
            </div>
          ) : filteredRequests.length === 0 ? (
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
                  ? 'Try another search keyword or change the selected filter.'
                  : 'There are no leave requests in this category.'}
              </p>

              {(searchTerm || activeFilter !== 'ALL') && (
                <button
                  type="button"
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
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="py-3">Request ID</th>
                    <th>Employee</th>
                    <th>Leave Type</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRequests.map((item, index) => {
                    const status = getRequestStatus(item);
                    const requestId = getRequestId(item);

                    return (
                      <tr key={requestId ?? `request-${index}`}>
                        <td className="fw-semibold text-primary">
                          #{requestId ?? '-'}
                        </td>

                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <div
                              className="rounded-circle bg-primary-subtle text-primary fw-bold d-flex align-items-center justify-content-center flex-shrink-0"
                              style={{ width: 36, height: 36 }}
                            >
                              {(item.employeeName || 'E')
                                .trim()
                                .charAt(0)
                                .toUpperCase()}
                            </div>

                            <div>
                              <div className="fw-semibold">
                                {item.employeeName || 'Employee'}
                              </div>
                              {item.employeeEmail && (
                                <small className="text-muted">
                                  {item.employeeEmail}
                                </small>
                              )}
                            </div>
                          </div>
                        </td>

                        <td>
                          <span className="fw-semibold">
                            {item.leaveType || '-'}
                          </span>
                        </td>

                        <td className="text-nowrap">
                          {formatDate(item.startDate)}
                        </td>

                        <td className="text-nowrap">
                          {formatDate(item.endDate)}
                        </td>

                        <td style={{ minWidth: 180, maxWidth: 280 }}>
                          <span
                            className="d-inline-block text-truncate"
                            style={{ maxWidth: 250 }}
                            title={item.reason || ''}
                          >
                            {item.reason || '-'}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`badge rounded-pill px-3 py-2 ${statusClass(status)}`}
                          >
                            <i className={`bi ${statusIcon(status)} me-1`} />
                            {status}
                          </span>
                        </td>

                        <td>
                          {status === 'PENDING' ? (
                            <div className="d-flex gap-2">
                              <button
                                type="button"
                                className="btn btn-success btn-sm"
                                disabled={processingId !== null}
                                onClick={() =>
                                  handleDecision(requestId, 'APPROVED')
                                }
                              >
                                {processingId === requestId ? (
                                  <span
                                    className="spinner-border spinner-border-sm"
                                    role="status"
                                    aria-label="Processing"
                                  />
                                ) : (
                                  <>
                                    <i className="bi bi-check-lg me-1" />
                                    Approve
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm"
                                disabled={processingId !== null}
                                onClick={() =>
                                  handleDecision(requestId, 'REJECTED')
                                }
                              >
                                <i className="bi bi-x-lg me-1" />
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-muted small">No actions</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!loading && filteredRequests.length > 0 && (
            <div className="mt-3">
              <small className="text-muted">
                Showing {filteredRequests.length} of {requests.length} leave
                requests.
              </small>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManagerLeaveRequestsPage;