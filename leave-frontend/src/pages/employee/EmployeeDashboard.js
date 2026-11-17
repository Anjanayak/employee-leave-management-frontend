
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { employeeApi, managerApi } from '../../services/api';

export const EmployeeDashboard = () => {
  const [employee, setEmployee] = useState(null);
  const [leaves, setLeaves] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');

    const [profileResult, leavesResult, unreadResult] =
      await Promise.allSettled([
        employeeApi.get('/api/employees/me'),
        employeeApi.get('/api/employees/me/leaves'),
        managerApi.get('/api/notifications/unread-count')
      ]);

    if (profileResult.status === 'fulfilled') {
      setEmployee(profileResult.value.data);
    } else {
      console.error('Profile loading failed:', profileResult.reason);
    }

    if (leavesResult.status === 'fulfilled') {
      setLeaves(
        Array.isArray(leavesResult.value.data)
          ? leavesResult.value.data
          : []
      );
    } else {
      console.error('Leave history loading failed:', leavesResult.reason);
    }

    if (unreadResult.status === 'fulfilled') {
      const data = unreadResult.value.data;
      const count =
        typeof data === 'number'
          ? data
          : data?.unreadCount ?? data?.count ?? 0;

      setUnreadCount(Number(count) || 0);
    } else {
      console.error('Unread notification count failed:', unreadResult.reason);
      setUnreadCount(0);
    }

    if (
      profileResult.status === 'rejected' &&
      leavesResult.status === 'rejected'
    ) {
      setError('Unable to load dashboard. Please try again.');
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const getCount = (status) =>
    leaves.filter(
      item => (item.status || '').toUpperCase() === status
    ).length;

  const stats = [
    {
      title: 'Total Applications',
      value: leaves.length,
      icon: 'bi-calendar2-check',
      bg: '#eaf2ff',
      text: '#2563eb'
    },
    {
      title: 'Pending Requests',
      value: getCount('PENDING'),
      icon: 'bi-hourglass-split',
      bg: '#fff5df',
      text: '#d97706'
    },
    {
      title: 'Approved Leaves',
      value: getCount('APPROVED'),
      icon: 'bi-check-circle',
      bg: '#e7f8ef',
      text: '#16a34a'
    },
    {
      title: 'Rejected Requests',
      value: getCount('REJECTED'),
      icon: 'bi-x-circle',
      bg: '#ffeded',
      text: '#dc2626'
    },
    {
      title: 'Cancelled Requests',
      value: getCount('CANCELLED'),
      icon: 'bi-calendar-x',
      bg: '#f1f5f9',
      text: '#64748b'
    }
  ];

  const getStatusStyle = (status) => {
    switch ((status || '').toUpperCase()) {
      case 'APPROVED':
        return { background: '#dcfce7', color: '#15803d' };
      case 'REJECTED':
        return { background: '#fee2e2', color: '#b91c1c' };
      case 'PENDING':
        return { background: '#fef3c7', color: '#b45309' };
      case 'CANCELLED':
        return { background: '#f1f5f9', color: '#475569' };
      default:
        return { background: '#f1f5f9', color: '#475569' };
    }
  };

  const recentLeaves = [...leaves]
    .sort((a, b) => {
      const dateA = new Date(a.appliedAt || a.createdAt || 0);
      const dateB = new Date(b.appliedAt || b.createdAt || 0);
      return dateB - dateA;
    })
    .slice(0, 5);

  const formatDate = (date) => {
    if (!date) return '-';

    const parsedDate = new Date(date);
    return Number.isNaN(parsedDate.getTime())
      ? date
      : parsedDate.toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="container-fluid py-5 text-center">
        <div className="spinner-border text-primary" role="status" />
        <p className="text-muted mt-3">Preparing your dashboard...</p>
      </div>
    );
  }

  return (
    <div
      className="container-fluid px-3 px-md-4 py-4"
      style={{ background: '#f8fafc', minHeight: '100vh' }}
    >
      {/* Dashboard Header */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
        <div>
          <p className="text-primary fw-semibold small mb-1">
            EMPLOYEE PORTAL
          </p>
          <h3 className="fw-bold mb-1" style={{ color: '#172554' }}>
            Welcome back, {employee?.firstName || 'Employee'}!
          </h3>
          <p className="text-muted mb-0">
            Here's an overview of your leave activities.
          </p>
        </div>

        <div className="d-flex gap-2">
          <Link
            to="/employee/notifications"
            className="btn btn-light border shadow-sm position-relative px-3"
          >
            <i className="bi bi-bell me-2" />
            Notifications
            {unreadCount > 0 && (
              <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Link>

          <button
            className="btn border shadow-sm px-3"
            onClick={fetchDashboard}
            disabled={loading}
            style={{ background: '#fff', borderRadius: '10px' }}
          >
            <i className="bi bi-arrow-clockwise me-2" />
            Refresh
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center">
          <span>
            <i className="bi bi-exclamation-circle me-2" />
            {error}
          </span>
          <button
            className="btn btn-sm btn-outline-danger"
            onClick={fetchDashboard}
          >
            Retry
          </button>
        </div>
      )}

      {/* Notification Summary */}
      <div
        className="card border-0 shadow-sm mb-4"
        style={{ borderRadius: '14px' }}
      >
        <div className="card-body p-3 p-md-4 d-flex align-items-center justify-content-between flex-wrap gap-3">
          <div className="d-flex align-items-center gap-3">
            <div
              className="rounded-3 d-flex align-items-center justify-content-center"
              style={{
                width: 50,
                height: 50,
                background: '#eff6ff',
                color: '#2563eb',
                fontSize: 22
              }}
            >
              <i className="bi bi-bell" />
            </div>
            <div>
              <h6 className="fw-bold mb-1">Your Notifications</h6>
              <p className="text-muted small mb-0">
                {unreadCount > 0
                  ? `You have ${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}.`
                  : 'You are all caught up.'}
              </p>
            </div>
          </div>

          <Link
            to="/employee/notifications"
            className="btn btn-outline-primary btn-sm px-3"
          >
            View Notifications
            <i className="bi bi-arrow-right ms-2" />
          </Link>
        </div>
      </div>

      {/* Employee Profile */}
      {employee && (
        <div
          className="card border-0 shadow-sm mb-4 overflow-hidden"
          style={{ borderRadius: '16px' }}
        >
          <div
            style={{
              height: '6px',
              background: 'linear-gradient(90deg, #2563eb, #60a5fa)'
            }}
          />

          <div className="card-body p-4">
            <div className="d-flex align-items-center flex-wrap gap-3">
              <div
                className="rounded-circle d-flex align-items-center justify-content-center"
                style={{
                  width: '68px',
                  height: '68px',
                  background: '#eaf2ff',
                  color: '#2563eb',
                  fontSize: '28px',
                  fontWeight: '700'
                }}
              >
                {employee.firstName?.charAt(0)?.toUpperCase() || 'E'}
              </div>

              <div className="flex-grow-1">
                <h5 className="fw-bold mb-1">
                  {employee.firstName} {employee.lastName}
                </h5>
                <p className="text-muted mb-1 small">
                  <i className="bi bi-envelope me-2" />
                  {employee.email}
                </p>
                <span className="text-muted small">
                  <i className="bi bi-person-badge me-1" />
                  Employee ID: {employee.employeeCode || 'N/A'}
                </span>
              </div>

              <div className="text-md-end">
                <span
                  className="badge rounded-pill px-3 py-2"
                  style={{ background: '#eaf2ff', color: '#2563eb' }}
                >
                  <i className="bi bi-briefcase me-1" />
                  {employee.designation || 'Employee'}
                </span>
                <p className="text-muted small mb-0 mt-2">
                  <i className="bi bi-building me-1" />
                  {employee.department || 'Department not assigned'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Statistics */}
      <div className="row g-3 mb-4">
        {stats.map((stat) => (
          <div className="col-12 col-sm-6 col-xl-4 col-xxl-3" key={stat.title}>
            <div
              className="card border-0 shadow-sm h-100"
              style={{ borderRadius: '14px' }}
            >
              <div className="card-body p-4">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <p className="text-muted small fw-medium mb-2">
                      {stat.title}
                    </p>
                    <h2 className="fw-bold mb-0" style={{ color: '#172554' }}>
                      {stat.value}
                    </h2>
                  </div>
                  <div
                    className="rounded-3 d-flex align-items-center justify-content-center"
                    style={{
                      width: '52px',
                      height: '52px',
                      background: stat.bg,
                      color: stat.text,
                      fontSize: '23px'
                    }}
                  >
                    <i className={`bi ${stat.icon}`} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="row g-3 mb-4">
        <div className="col-md-6">
          <Link
            to="/employee/apply-leave"
            className="card border-0 shadow-sm text-decoration-none h-100"
            style={{ borderRadius: '14px' }}
          >
            <div className="card-body p-4 d-flex align-items-center gap-3">
              <div className="rounded-3 p-3 bg-primary bg-opacity-10 text-primary">
                <i className="bi bi-plus-circle fs-4" />
              </div>
              <div>
                <h6 className="fw-bold text-dark mb-1">Apply for Leave</h6>
                <p className="text-muted small mb-0">
                  Submit a new leave application.
                </p>
              </div>
              <i className="bi bi-arrow-right ms-auto text-primary" />
            </div>
          </Link>
        </div>

        <div className="col-md-6">
          <Link
            to="/employee/history"
            className="card border-0 shadow-sm text-decoration-none h-100"
            style={{ borderRadius: '14px' }}
          >
            <div className="card-body p-4 d-flex align-items-center gap-3">
              <div className="rounded-3 p-3 bg-success bg-opacity-10 text-success">
                <i className="bi bi-clock-history fs-4" />
              </div>
              <div>
                <h6 className="fw-bold text-dark mb-1">Leave History</h6>
                <p className="text-muted small mb-0">
                  Review all your leave applications.
                </p>
              </div>
              <i className="bi bi-arrow-right ms-auto text-success" />
            </div>
          </Link>
        </div>
      </div>

      {/* Recent Leave Applications */}
      <div
        className="card border-0 shadow-sm overflow-hidden"
        style={{ borderRadius: '14px' }}
      >
        <div className="card-body p-4 border-bottom">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div>
              <h5 className="fw-bold mb-1" style={{ color: '#172554' }}>
                Recent Leave Applications
              </h5>
              <p className="text-muted small mb-0">
                Your latest five leave requests.
              </p>
            </div>
            <Link
              to="/employee/history"
              className="btn btn-outline-primary btn-sm px-3"
            >
              View All
              <i className="bi bi-arrow-right ms-1" />
            </Link>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead style={{ background: '#f8fafc' }}>
              <tr>
                <th className="ps-4 py-3 text-muted small">REQUEST ID</th>
                <th className="py-3 text-muted small">LEAVE TYPE</th>
                <th className="py-3 text-muted small">START DATE</th>
                <th className="py-3 text-muted small">END DATE</th>
                <th className="py-3 text-muted small">STATUS</th>
                <th className="py-3 text-muted small">REASON</th>
              </tr>
            </thead>
            <tbody>
              {recentLeaves.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-5">
                    <i
                      className="bi bi-calendar-x text-muted"
                      style={{ fontSize: '36px' }}
                    />
                    <h6 className="fw-bold mt-3">
                      No leave applications yet
                    </h6>
                    <p className="text-muted small mb-0">
                      You haven't submitted any leave applications yet.
                    </p>
                  </td>
                </tr>
              ) : (
                recentLeaves.map((item) => (
                  <tr key={item.id}>
                    <td className="ps-4 fw-semibold">#{item.id}</td>
                    <td>
                      <span
                        className="badge rounded-pill px-3 py-2"
                        style={{ background: '#eaf2ff', color: '#2563eb' }}
                      >
                        {item.leaveType || '-'}
                      </span>
                    </td>
                    <td className="small">{formatDate(item.startDate)}</td>
                    <td className="small">{formatDate(item.endDate)}</td>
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
                      style={{ minWidth: '150px', maxWidth: '250px' }}
                    >
                      {item.reason || '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {recentLeaves.length > 0 && (
          <div className="card-footer bg-white border-0 py-3 px-4">
            <span className="text-muted small">
              Showing {recentLeaves.length} of {leaves.length} applications
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

