
import React, { useEffect, useState, useCallback } from 'react';
import { managerApi } from '../../services/api';

export const ManagerDecisions = () => {

  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(false);
  const [processingId, setProcessingId] = useState(null);

  const [alertMsg, setAlertMsg] = useState({
    text: '',
    type: ''
  });

  // Fetch pending leave requests
  const fetchPending = useCallback(async () => {
    setLoading(true);

    try {
      const response = await managerApi.get(
        '/api/manager/decisions/pending'
      );

      // Backend returns ApiResponse<List<PendingLeaveResponse>>
      const data = response.data?.data;

      setLeaves(Array.isArray(data) ? data : []);

    } catch (error) {
      console.error('Failed to fetch pending leaves:', error);

      setAlertMsg({
        text: error.response?.data?.message ||
          'Unable to load pending leave requests.',
        type: 'danger'
      });

    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  // Approve or reject leave request
  const handleDecision = async (leaveRequestId, decision) => {

    let rejectionReason = null;

    if (decision === 'REJECTED') {
      rejectionReason = window.prompt(
        'Please enter the reason for rejecting this leave request:'
      );

      if (rejectionReason === null) {
        return;
      }

      rejectionReason = rejectionReason.trim();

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

    const payload = {
      leaveRequestId: leaveRequestId,
      decision: decision,
      rejectionReason: rejectionReason
    };

    setProcessingId(leaveRequestId);
    setAlertMsg({ text: '', type: '' });

    try {
      await managerApi.post(
        '/api/manager/decisions',
        payload
      );

      setAlertMsg({
        text: `Leave request #${leaveRequestId} successfully ${decision.toLowerCase()}.`,
        type: 'success'
      });

      await fetchPending();

    } catch (error) {
      console.error('Decision submission failed:', error);

      setAlertMsg({
        text: error.response?.data?.message ||
          'Failed to submit leave decision.',
        type: 'danger'
      });

    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="container-fluid py-3">

      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">

        <div>
          <h3 className="fw-bold mb-1">
            Pending Leave Approvals
          </h3>

          <p className="text-muted small mb-0">
            Review and manage employee leave requests.
          </p>
        </div>

        <button
          className="btn btn-outline-secondary btn-sm"
          onClick={fetchPending}
          disabled={loading}
        >
          <i className="bi bi-arrow-clockwise me-1"></i>
          Refresh
        </button>

      </div>

      {/* Alert */}
      {alertMsg.text && (
        <div
          className={`alert alert-${alertMsg.type} alert-dismissible fade show py-2`}
          role="alert"
        >
          {alertMsg.text}

          <button
            type="button"
            className="btn-close"
            onClick={() => setAlertMsg({ text: '', type: '' })}
          ></button>
        </div>
      )}

      {/* Summary */}
      <div className="row mb-3">
        <div className="col-md-4">
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <div className="text-muted small">
                Pending Requests
              </div>

              <h3 className="fw-bold mb-0">
                {leaves.length}
              </h3>
            </div>
          </div>
        </div>
      </div>

      {/* Leave Requests Table */}
      <div className="card border-0 shadow-sm">

        <div className="card-header bg-white py-3">
          <h6 className="fw-bold mb-0">
            Employee Leave Requests
          </h6>
        </div>

        <div className="card-body p-0">

          {loading ? (

            <div className="text-center py-5">
              <div
                className="spinner-border text-primary"
                role="status"
              ></div>

              <p className="text-muted mt-2 mb-0">
                Loading leave requests...
              </p>
            </div>

          ) : (

            <div className="table-responsive">

              <table className="table table-hover align-middle mb-0">

                <thead className="table-light">
                  <tr>
                    <th>Request ID</th>
                    <th>Employee</th>
                    <th>Emp ID</th>
                    <th>Leave Type</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>

                  {leaves.length === 0 ? (

                    <tr>
                      <td
                        colSpan="9"
                        className="text-center py-5 text-muted"
                      >
                        <i className="bi bi-calendar-check fs-2 d-block mb-2"></i>

                        No pending leave approvals remaining.
                      </td>
                    </tr>

                  ) : (

                    leaves.map((item) => (

                      <tr key={item.leaveRequestId}>

                        <td className="fw-bold text-secondary">
                          #{item.leaveRequestId}
                        </td>

                        <td>
                          <div className="fw-semibold">
                            {item.employeeName || 'N/A'}
                          </div>

                          <small className="text-muted">
                            {item.employeeEmail || ''}
                          </small>
                        </td>

                        <td>{item.employeeId}</td>

                        <td>
                          <span className="badge bg-info text-dark">
                            {item.leaveType}
                          </span>
                        </td>

                        <td>{item.startDate || '-'}</td>

                        <td>{item.endDate || '-'}</td>

                        <td>{item.reason || '-'}</td>

                        <td>
                          <span className="badge bg-warning text-dark">
                            {item.status || 'PENDING'}
                          </span>
                        </td>

                        <td>
                          <div className="d-flex gap-2">

                            <button
                              className="btn btn-success btn-sm"
                              disabled={processingId !== null}
                              onClick={() => handleDecision(
                                item.leaveRequestId,
                                'APPROVED'
                              )}
                            >
                              {processingId === item.leaveRequestId ? (
                                <span className="spinner-border spinner-border-sm"></span>
                              ) : (
                                <>
                                  <i className="bi bi-check-lg me-1"></i>
                                  Approve
                                </>
                              )}
                            </button>

                            <button
                              className="btn btn-outline-danger btn-sm"
                              disabled={processingId !== null}
                              onClick={() => handleDecision(
                                item.leaveRequestId,
                                'REJECTED'
                              )}
                            >
                              <i className="bi bi-x-lg me-1"></i>
                              Reject
                            </button>

                          </div>
                        </td>

                      </tr>

                    ))

                  )}

                </tbody>

              </table>

            </div>

          )}

        </div>
      </div>

    </div>
  );
};
