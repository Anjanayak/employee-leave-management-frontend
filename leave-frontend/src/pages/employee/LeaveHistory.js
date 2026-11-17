
import React, { useEffect, useMemo, useState } from 'react';
import { employeeApi } from '../../services/api';

export const LeaveHistory = () => {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [cancellingId, setCancellingId] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetchLeaveHistory = async () => {
      try {
        const response = await employeeApi.get(
          '/api/employees/me/leaves'
        );

        setLeaves(
          Array.isArray(response.data) ? response.data : []
        );
      } catch (err) {
        console.error('Leave history error:', err);

        setError(
          err.response?.data?.message ||
          'Unable to load leave history.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchLeaveHistory();
  }, []);

  // Status counts
  const getCount = (status) => {
    if (status === 'ALL') return leaves.length;

    return leaves.filter(
      item => (item.status || '').toUpperCase() === status
    ).length;
  };

  // Filter options
const filters = [
  { label: 'All Applications', value: 'ALL' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Approved', value: 'APPROVED' },
  { label: 'Rejected', value: 'REJECTED' },
  { label: 'Cancelled', value: 'CANCELLED' }
];

  // Filter leave applications
  const filteredLeaves = useMemo(() => {
    return leaves.filter(item => {
      if (statusFilter === 'ALL') return true;

      return (
        (item.status || '').toUpperCase() === statusFilter
      );
    });
  }, [leaves, statusFilter]);

  // Status badge styling
  const getStatusStyle = (status) => {
    switch ((status || '').toUpperCase()) {
      case 'APPROVED':
        return {
          background: '#dcfce7',
          color: '#15803d'
        };

      case 'REJECTED':
        return {
          background: '#fee2e2',
          color: '#b91c1c'
        };

      case 'PENDING':
        return {
          background: '#fef3c7',
          color: '#b45309'
        };

      case 'CANCELLED':
        return {
          background: '#f1f5f9',
          color: '#475569'
        };

      default:
        return {
          background: '#e2e8f0',
          color: '#475569'
        };
    }
  };

  const handleCancelLeave = async (leaveId) => {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this leave request?'
    );

    if (!confirmed) return;

    try {
      setCancelLoading(true);
      setCancellingId(leaveId);
      setError('');
      setSuccess('');

      await employeeApi.patch(
        `/api/employees/me/leaves/${leaveId}/cancel`
      );

      // Update the status locally
      setLeaves(prev =>
        prev.map(item =>
          item.leaveRequestId === leaveId
            ? { ...item, status: 'CANCELLED' }
            : item
        )
      );

      setSuccess(`Leave request #${leaveId} cancelled successfully.`);

    } catch (err) {
      console.error('Cancel leave error:', err);

      setError(
        err.response?.data?.message ||
        'Unable to cancel leave request.'
      );
    } finally {
      setCancelLoading(false);
      setCancellingId(null);
    }
  };
  if (loading) {
    return (
      <div className="container-fluid py-5 text-center">
        <div className="spinner-border text-primary" role="status" />
        <p className="text-muted mt-3">
          Loading your leave history...
        </p>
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

      {/* Page Header */}
      <div className="mb-4">
        <p className="text-primary fw-semibold small mb-1">
          EMPLOYEE PORTAL
        </p>

        <h3
          className="fw-bold mb-1"
          style={{ color: '#172554' }}
        >
          My Leave Applications
        </h3>

        <p className="text-muted mb-0">
          View and track the status of all your leave requests.
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="alert alert-danger">
          <i className="bi bi-exclamation-circle me-2"></i>
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success alert-dismissible fade show">
          <i className="bi bi-check-circle me-2"></i>
          {success}

          <button
            type="button"
            className="btn-close"
            onClick={() => setSuccess('')}
          />
        </div>
      )}

      {/* Statistics / Status Filters */}
      <div className="card border-0 shadow-sm mb-4"
        style={{ borderRadius: '14px' }}>

        <div className="card-body p-3 p-md-4">

          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
            <div>
              <h6 className="fw-bold mb-1">
                Filter Applications
              </h6>
              <p className="text-muted small mb-0">
                Select a status to view specific applications.
              </p>
            </div>

            <span className="text-muted small">
              {filteredLeaves.length} of {leaves.length} applications
            </span>
          </div>

          <div className="d-flex flex-wrap gap-2">
            {filters.map(filter => {
              const active = statusFilter === filter.value;

              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setStatusFilter(filter.value)}
                  className={`btn btn-sm px-3 py-2 ${
                    active
                      ? 'btn-primary shadow-sm'
                      : 'btn-outline-secondary'
                  }`}
                  style={{
                    borderRadius: '8px',
                    fontWeight: active ? '600' : '500'
                  }}
                >
                  {filter.label}

                  <span
                    className={`ms-2 badge rounded-pill ${
                      active
                        ? 'bg-white text-primary'
                        : 'bg-light text-dark'
                    }`}
                  >
                    {getCount(filter.value)}
                  </span>
                </button>
              );
            })}
          </div>

        </div>
      </div>

      {/* Leave History Table */}
      <div
        className="card border-0 shadow-sm overflow-hidden"
        style={{ borderRadius: '14px' }}
      >

        <div className="card-body p-4 border-bottom">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div>
              <h5
                className="fw-bold mb-1"
                style={{ color: '#172554' }}
              >
                {statusFilter === 'ALL'
                  ? 'All Leave Applications'
                  : `${filters.find(f => f.value === statusFilter)?.label} Applications`}
              </h5>

              <p className="text-muted small mb-0">
                {filteredLeaves.length} record(s) found
              </p>
            </div>

            {statusFilter !== 'ALL' && (
              <button
                className="btn btn-sm btn-outline-primary"
                onClick={() => setStatusFilter('ALL')}
              >
                <i className="bi bi-arrow-counterclockwise me-1"></i>
                Clear Filter
              </button>
            )}
          </div>
        </div>

        <div className="card-body p-0">

          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">

              <thead style={{ background: '#f8fafc' }}>
                <tr>
                  <th className="ps-4 py-3 text-muted small">
                    REQUEST ID
                  </th>

                  <th className="py-3 text-muted small">
                    LEAVE TYPE
                  </th>

                  <th className="py-3 text-muted small">
                    START DATE
                  </th>

                  <th className="py-3 text-muted small">
                    END DATE
                  </th>

                  <th className="py-3 text-muted small">
                    STATUS
                  </th>

                  <th className="py-3 text-muted small">
                    REASON
                  </th>

                  <th className="py-3 text-muted small text-center">
                    ACTION
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredLeaves.length === 0 ? (
                  <tr>
                    <td
                      colSpan="7"
                      className="text-center py-5"
                    >
                      <i
                        className="bi bi-calendar-x text-muted"
                        style={{ fontSize: '40px' }}
                      ></i>

                      <h6 className="fw-bold mt-3">
                        {leaves.length === 0
                          ? 'No leave applications yet'
                          : 'No applications found'}
                      </h6>

                      <p className="text-muted small mb-3">
                        {leaves.length === 0
                          ? "You haven't submitted any leave applications yet."
                          : `There are no ${statusFilter.toLowerCase()} leave applications.`}
                      </p>

                      {statusFilter !== 'ALL' && (
                        <button
                          className="btn btn-outline-primary btn-sm"
                          onClick={() => setStatusFilter('ALL')}
                        >
                          View All Applications
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredLeaves.map(item => (
                    <tr key={item.leaveRequestId}>

                      <td className="ps-4 fw-semibold">
                        #{item.leaveRequestId}
                      </td>

                      <td>
                        <span
                          className="badge rounded-pill px-3 py-2"
                          style={{
                            background: '#eaf2ff',
                            color: '#2563eb'
                          }}
                        >
                          {item.leaveType || '-'}
                        </span>
                      </td>

                      <td className="small">
                        {item.startDate || '-'}
                      </td>

                      <td className="small">
                        {item.endDate || '-'}
                      </td>

                      <td>
                        <span
                          className="badge rounded-pill px-3 py-2"
                          style={getStatusStyle(item.status)}
                        >
                          {item.status || 'UNKNOWN'}
                        </span>
                      </td>

                      <td
                        className="small text-muted"
                        style={{
                          minWidth: '150px',
                          maxWidth: '250px'
                        }}
                      >
                        {item.reason || '-'}
                      </td>

                      <td className="text-center">
                        {item.status?.toUpperCase() === 'PENDING' ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            disabled={cancelLoading}
                            onClick={() => handleCancelLeave(item.leaveRequestId)}
                          >
                            {cancellingId === item.leaveRequestId ? (
                              <>
                                <span className="spinner-border spinner-border-sm me-1" />
                                Cancelling...
                              </>
                            ) : (
                              <>
                                <i className="bi bi-x-circle me-1"></i>
                                Cancel
                              </>
                            )}
                          </button>
                        ) : (
                          <span className="text-muted small">-</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>

            </table>
          </div>

        </div>

        {/* Footer */}
        {filteredLeaves.length > 0 && (
          <div className="card-footer bg-white border-0 py-3 px-4">
            <span className="text-muted small">
              Showing {filteredLeaves.length} application(s)
            </span>
          </div>
        )}

      </div>
    </div>
  );
};
