
import React, { useState } from 'react';
import { employeeApi } from '../../services/api';
import { useNavigate } from 'react-router-dom';

export const ApplyLeave = () => {
  const [formData, setFormData] = useState({
    leaveType: 'CASUAL',
    startDate: '',
    endDate: '',
    reason: ''
  });

  const [status, setStatus] = useState({
    error: '',
    success: '',
    loading: false
  });

  const navigate = useNavigate();

  // Calculate total leave days (inclusive)
  const calculateLeaveDays = () => {
    if (!formData.startDate || !formData.endDate) return 0;

    const start = new Date(`${formData.startDate}T00:00:00`);
    const end = new Date(`${formData.endDate}T00:00:00`);

    if (end < start) return 0;

    const difference = end.getTime() - start.getTime();

    return Math.floor(difference / (1000 * 60 * 60 * 24)) + 1;
  };

  const totalDays = calculateLeaveDays();

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    setStatus({
      error: '',
      success: '',
      loading: false
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.startDate || !formData.endDate) {
      setStatus({
        error: 'Please select both start date and end date.',
        success: '',
        loading: false
      });
      return;
    }

    if (formData.endDate < formData.startDate) {
      setStatus({
        error: 'End date cannot be earlier than start date.',
        success: '',
        loading: false
      });
      return;
    }

    if (!formData.reason.trim()) {
      setStatus({
        error: 'Please enter a reason for leave.',
        success: '',
        loading: false
      });
      return;
    }

    setStatus({
      error: '',
      success: '',
      loading: true
    });

    try {
      await employeeApi.post('/api/employees/me/leaves', {
        ...formData,
        reason: formData.reason.trim()
      });

      setStatus({
        success: 'Your leave application has been submitted successfully!',
        error: '',
        loading: false
      });

      setTimeout(() => {
        navigate('/employee/history');
      }, 1200);

    } catch (err) {
      if (err.response?.status === 401) {
        setStatus({
          error: 'Your session is invalid or expired. Please log in again.',
          success: '',
          loading: false
        });
      } else if (err.response?.status === 403) {
        setStatus({
          error: 'You are not authorized to submit a leave request.',
          success: '',
          loading: false
        });
      } else {
        setStatus({
          error:
            err.response?.data?.message ||
            err.response?.data?.error ||
            'Failed to submit leave application. Please try again.',
          success: '',
          loading: false
        });
      }
    }
  };

  const leaveTypes = [
    { value: 'CASUAL', label: 'Casual Leave', icon: 'bi-calendar-event' },
    { value: 'SICK', label: 'Sick Leave', icon: 'bi-heart-pulse' },
    { value: 'EARNED', label: 'Earned Leave', icon: 'bi-calendar-check' },
    { value: 'UNPAID', label: 'Unpaid Leave', icon: 'bi-calendar-minus' }
  ];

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
          Apply for Leave
        </h3>

        <p className="text-muted mb-0">
          Submit a new leave request by completing the form below.
        </p>
      </div>

      <div className="row g-4">

        {/* Application Form */}
        <div className="col-lg-8">
          <div
            className="card border-0 shadow-sm"
            style={{ borderRadius: '14px' }}
          >
            <div className="card-body p-3 p-md-4">

              <div className="mb-4">
                <h5
                  className="fw-bold mb-1"
                  style={{ color: '#172554' }}
                >
                  Leave Application Form
                </h5>

                <p className="text-muted small mb-0">
                  Please provide accurate details for your leave request.
                </p>
              </div>

              {/* Error Message */}
              {status.error && (
                <div className="alert alert-danger d-flex align-items-start">
                  <i className="bi bi-exclamation-circle me-2 mt-1"></i>
                  <div>{status.error}</div>
                </div>
              )}

              {/* Success Message */}
              {status.success && (
                <div className="alert alert-success d-flex align-items-start">
                  <i className="bi bi-check-circle me-2 mt-1"></i>
                  <div>{status.success}</div>
                </div>
              )}

              <form onSubmit={handleSubmit}>

                {/* Leave Type */}
                <div className="mb-4">
                  <label className="form-label fw-semibold">
                    Leave Type <span className="text-danger">*</span>
                  </label>

                  <select
                    name="leaveType"
                    className="form-select py-2"
                    value={formData.leaveType}
                    onChange={handleChange}
                    required
                    disabled={status.loading}
                  >
                    {leaveTypes.map(type => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Date Selection */}
                <div className="mb-4">
                  <label className="form-label fw-semibold">
                    Leave Duration <span className="text-danger">*</span>
                  </label>

                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label small text-muted">
                        Start Date
                      </label>

                      <input
                        type="date"
                        name="startDate"
                        className="form-control py-2"
                        required
                        value={formData.startDate}
                        onChange={handleChange}
                        disabled={status.loading}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small text-muted">
                        End Date
                      </label>

                      <input
                        type="date"
                        name="endDate"
                        className="form-control py-2"
                        min={formData.startDate || undefined}
                        required
                        value={formData.endDate}
                        onChange={handleChange}
                        disabled={status.loading}
                      />
                    </div>
                  </div>
                </div>

                {/* Leave Days Summary */}
                {totalDays > 0 && (
                  <div
                    className="d-flex align-items-center gap-3 p-3 mb-4"
                    style={{
                      background: '#eff6ff',
                      borderRadius: '10px',
                      border: '1px solid #dbeafe'
                    }}
                  >
                    <div
                      className="rounded-3 d-flex align-items-center justify-content-center"
                      style={{
                        width: '44px',
                        height: '44px',
                        background: '#dbeafe',
                        color: '#2563eb'
                      }}
                    >
                      <i className="bi bi-calendar3 fs-5"></i>
                    </div>

                    <div>
                      <div className="fw-bold text-primary">
                        {totalDays} {totalDays === 1 ? 'Day' : 'Days'}
                      </div>
                      <small className="text-muted">
                        Total requested leave duration (inclusive)
                      </small>
                    </div>
                  </div>
                )}

                {/* Reason */}
                <div className="mb-4">
                  <div className="d-flex justify-content-between align-items-center">
                    <label className="form-label fw-semibold">
                      Reason for Leave <span className="text-danger">*</span>
                    </label>

                    <small className="text-muted">
                      {formData.reason.length}/500
                    </small>
                  </div>

                  <textarea
                    name="reason"
                    className="form-control"
                    rows="4"
                    maxLength={500}
                    required
                    placeholder="Please explain the reason for your leave..."
                    value={formData.reason}
                    onChange={handleChange}
                    disabled={status.loading}
                  />

                  <small className="text-muted">
                    Provide sufficient details to help your manager review the request.
                  </small>
                </div>

                {/* Submit */}
                <div className="d-flex flex-column flex-sm-row gap-2">
                  <button
                    type="submit"
                    className="btn btn-primary px-4 py-2 fw-semibold"
                    disabled={status.loading}
                  >
                    {status.loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Submitting...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-send me-2"></i>
                        Submit Leave Request
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="btn btn-outline-secondary px-4 py-2"
                    onClick={() => navigate('/employee/history')}
                    disabled={status.loading}
                  >
                    Cancel
                  </button>
                </div>

              </form>
            </div>
          </div>
        </div>

        {/* Information Panel */}
        <div className="col-lg-4">

          <div
            className="card border-0 shadow-sm mb-4"
            style={{ borderRadius: '14px' }}
          >
            <div className="card-body p-4">

              <div
                className="rounded-3 d-flex align-items-center justify-content-center mb-3"
                style={{
                  width: '48px',
                  height: '48px',
                  background: '#eff6ff',
                  color: '#2563eb'
                }}
              >
                <i className="bi bi-info-circle fs-4"></i>
              </div>

              <h6 className="fw-bold mb-3">
                Application Guidelines
              </h6>

              <ul className="list-unstyled mb-0">
                <li className="d-flex gap-2 mb-3">
                  <i className="bi bi-check-circle-fill text-success mt-1"></i>
                  <small className="text-muted">
                    Select the appropriate leave type.
                  </small>
                </li>

                <li className="d-flex gap-2 mb-3">
                  <i className="bi bi-check-circle-fill text-success mt-1"></i>
                  <small className="text-muted">
                    Make sure your start and end dates are correct.
                  </small>
                </li>

                <li className="d-flex gap-2 mb-3">
                  <i className="bi bi-check-circle-fill text-success mt-1"></i>
                  <small className="text-muted">
                    Provide a clear reason for your leave.
                  </small>
                </li>

                <li className="d-flex gap-2">
                  <i className="bi bi-check-circle-fill text-success mt-1"></i>
                  <small className="text-muted">
                    Track your application status from Leave History.
                  </small>
                </li>
              </ul>
            </div>
          </div>

          {/* Leave Status Information */}
          <div
            className="card border-0 shadow-sm"
            style={{ borderRadius: '14px' }}
          >
            <div className="card-body p-4">
              <h6 className="fw-bold mb-3">
                What happens next?
              </h6>

              <div className="d-flex gap-3 mb-3">
                <div className="text-primary">
                  <i className="bi bi-send fs-5"></i>
                </div>
                <div>
                  <div className="fw-semibold small">
                    1. Submit Request
                  </div>
                  <small className="text-muted">
                    Your application is submitted for review.
                  </small>
                </div>
              </div>

              <div className="d-flex gap-3 mb-3">
                <div className="text-warning">
                  <i className="bi bi-clock-history fs-5"></i>
                </div>
                <div>
                  <div className="fw-semibold small">
                    2. Manager Review
                  </div>
                  <small className="text-muted">
                    Your manager reviews your application.
                  </small>
                </div>
              </div>

              <div className="d-flex gap-3">
                <div className="text-success">
                  <i className="bi bi-check-circle fs-5"></i>
                </div>
                <div>
                  <div className="fw-semibold small">
                    3. Final Status
                  </div>
                  <small className="text-muted">
                    Check whether your request is approved or rejected.
                  </small>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
