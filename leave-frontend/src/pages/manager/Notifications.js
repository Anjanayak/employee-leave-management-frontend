
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { managerApi } from '../../services/api';

export const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState('ALL');

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await managerApi.get('/api/notifications/manager');

      setNotifications(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
      setError(
        err.response?.data?.message ||
        'Unable to load notifications. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const markAsRead = async (notificationId) => {
    setUpdatingId(notificationId);
    setError('');

    try {
      await managerApi.patch(
        `/api/notifications/manager/${notificationId}/read`
      );

      setNotifications(previous =>
        previous.map(notification =>
          notification.id === notificationId
            ? { ...notification, isRead: true }
            : notification
        )
      );
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
      setError(
        err.response?.data?.message ||
        'Unable to mark notification as read.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // Supports eventType when supplied by the API.
  // Otherwise, identifies the event from the notification message.
  const getEventType = (notification) => {
    const event = String(notification.eventType || '').toUpperCase();
    const message = String(notification.message || '').toLowerCase();

    if (
      event === 'LEAVE_APPLIED' ||
      message.includes('applied for leave') ||
      message.includes('leave application')
    ) {
      return 'LEAVE_APPLIED';
    }

    if (
      event === 'LEAVE_CANCELLED' ||
      message.includes('cancelled') ||
      message.includes('canceled')
    ) {
      return 'LEAVE_CANCELLED';
    }

    return event || 'LEAVE_UPDATE';
  };

  const unreadCount = notifications.filter(
    notification => notification.isRead !== true
  ).length;

  const appliedCount = notifications.filter(
    notification => getEventType(notification) === 'LEAVE_APPLIED'
  ).length;

  const cancelledCount = notifications.filter(
    notification => getEventType(notification) === 'LEAVE_CANCELLED'
  ).length;

  const filteredNotifications = useMemo(() => {
    return notifications.filter(notification => {
      const eventType = getEventType(notification);

      const matchesFilter =
        activeFilter === 'ALL' ||
        (activeFilter === 'UNREAD' && notification.isRead !== true) ||
        (activeFilter === 'READ' && notification.isRead === true) ||
        eventType === activeFilter;

      const search = searchTerm.trim().toLowerCase();

      const matchesSearch = [
        notification.id,
        notification.leaveRequestId,
        notification.employeeId,
        notification.message,
        notification.notificationType,
        notification.notificationStatus,
        notification.eventType
      ].some(value =>
        String(value ?? '').toLowerCase().includes(search)
      );

      return matchesFilter && matchesSearch;
    });
  }, [notifications, activeFilter, searchTerm]);

  const formatDate = (date) => {
    if (!date) return '-';

    const parsedDate = new Date(date);

    return Number.isNaN(parsedDate.getTime())
      ? '-'
      : parsedDate.toLocaleString();
  };

  const getEventBadge = (eventType) => {
    switch (eventType) {
      case 'LEAVE_APPLIED':
        return (
          <span className="badge bg-primary-subtle text-primary rounded-pill">
            <i className="bi bi-calendar-plus me-1"></i>
            Leave Applied
          </span>
        );

      case 'LEAVE_CANCELLED':
        return (
          <span className="badge bg-danger-subtle text-danger rounded-pill">
            <i className="bi bi-calendar-x me-1"></i>
            Leave Cancelled
          </span>
        );

      default:
        return (
          <span className="badge bg-secondary-subtle text-secondary rounded-pill">
            <i className="bi bi-bell me-1"></i>
            Leave Update
          </span>
        );
    }
  };

  const filters = [
    { label: 'All', value: 'ALL', count: notifications.length },
    { label: 'Unread', value: 'UNREAD', count: unreadCount },
    {
      label: 'Read',
      value: 'READ',
      count: notifications.length - unreadCount
    },
    { label: 'Leave Applied', value: 'LEAVE_APPLIED', count: appliedCount },
    {
      label: 'Leave Cancelled',
      value: 'LEAVE_CANCELLED',
      count: cancelledCount
    }
  ];

  return (
    <div className="container-fluid py-4 px-3 px-lg-4">

      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <span
              className="rounded-3 bg-primary-subtle text-primary d-flex align-items-center justify-content-center"
              style={{ width: 42, height: 42 }}
            >
              <i className="bi bi-bell fs-5"></i>
            </span>

            <h3 className="fw-bold mb-0">Notifications</h3>
          </div>

          <p className="text-muted mb-0 small">
            Stay updated about leave applications and cancellations
            from your assigned employees.
          </p>
        </div>

        <button
          className="btn btn-outline-primary rounded-3"
          onClick={fetchNotifications}
          disabled={loading}
        >
          <i className={`bi ${loading ? 'bi-arrow-repeat' : 'bi-arrow-clockwise'} me-2`}></i>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center">
          <span>
            <i className="bi bi-exclamation-circle me-2"></i>
            {error}
          </span>

          <button
            className="btn btn-sm btn-outline-danger"
            onClick={() => setError('')}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="row g-3 mb-4">

        <div className="col-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-3 p-lg-4">
              <p className="text-muted small mb-2">Total Notifications</p>
              <h3 className="fw-bold mb-0">{notifications.length}</h3>
              <small className="text-muted">All leave updates</small>
            </div>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-3 p-lg-4">
              <p className="text-muted small mb-2">Unread</p>
              <h3 className="fw-bold text-primary mb-0">{unreadCount}</h3>
              <small className="text-muted">Require your attention</small>
            </div>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-3 p-lg-4">
              <p className="text-muted small mb-2">Leave Applied</p>
              <h3 className="fw-bold text-success mb-0">{appliedCount}</h3>
              <small className="text-muted">New leave requests</small>
            </div>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-3 p-lg-4">
              <p className="text-muted small mb-2">Leave Cancelled</p>
              <h3 className="fw-bold text-danger mb-0">{cancelledCount}</h3>
              <small className="text-muted">Cancelled requests</small>
            </div>
          </div>
        </div>

      </div>

      {/* Notification History */}
      <div className="card border-0 shadow-sm rounded-4">

        <div className="card-header bg-white border-0 px-3 px-lg-4 pt-4">
          <h5 className="fw-bold mb-1">Leave Notification History</h5>
          <p className="text-muted small mb-0">
            Notifications received from your assigned employees.
          </p>
        </div>

        <div className="card-body px-3 px-lg-4">

          {/* Search */}
          <div className="input-group mb-3">
            <span className="input-group-text bg-light border-end-0">
              <i className="bi bi-search text-muted"></i>
            </span>

            <input
              type="text"
              className="form-control bg-light border-start-0"
              placeholder="Search employee ID, leave request ID or message..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />

            {searchTerm && (
              <button
                className="btn btn-light border"
                onClick={() => setSearchTerm('')}
              >
                <i className="bi bi-x-lg"></i>
              </button>
            )}
          </div>

          {/* Filters */}
          <div className="d-flex flex-wrap gap-2 mb-4">
            {filters.map(filter => (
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

          {/* Loading */}
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary"></div>
              <p className="text-muted mt-3">
                Loading notifications...
              </p>
            </div>

          ) : filteredNotifications.length === 0 ? (

            /* Empty State */
            <div className="text-center py-5">
              <i className="bi bi-bell-slash text-muted display-4"></i>

              <h6 className="fw-bold mt-3">No notifications found</h6>

              <p className="text-muted small">
                {searchTerm
                  ? 'Try another search keyword.'
                  : 'There are no notifications in this category.'}
              </p>

              {(searchTerm || activeFilter !== 'ALL') && (
                <button
                  className="btn btn-sm btn-outline-primary rounded-pill"
                  onClick={() => {
                    setSearchTerm('');
                    setActiveFilter('ALL');
                  }}
                >
                  Clear Filters
                </button>
              )}
            </div>

          ) : (

            /* Notification Cards */
            <div className="d-flex flex-column gap-3">
              {filteredNotifications.map(notification => {
                const eventType = getEventType(notification);
                const isRead = notification.isRead === true;

                return (
                  <div
                    key={notification.id}
                    className={`card rounded-4 ${
                      isRead
                        ? 'border'
                        : 'border-primary bg-primary-subtle'
                    }`}
                  >
                    <div className="card-body p-3 p-lg-4">

                      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">

                        <div className="d-flex gap-3 flex-grow-1">

                          <div
                            className={`rounded-circle d-flex align-items-center justify-content-center flex-shrink-0 ${
                              eventType === 'LEAVE_CANCELLED'
                                ? 'bg-danger-subtle text-danger'
                                : 'bg-primary-subtle text-primary'
                            }`}
                            style={{ width: 45, height: 45 }}
                          >
                            <i className={`bi ${
                              eventType === 'LEAVE_CANCELLED'
                                ? 'bi-calendar-x fs-5'
                                : 'bi-calendar-plus fs-5'
                            }`}></i>
                          </div>

                          <div className="flex-grow-1">

                            <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                              {getEventBadge(eventType)}

                              {!isRead && (
                                <span className="badge bg-primary rounded-pill">
                                  New
                                </span>
                              )}
                            </div>

                            <h6 className="fw-bold mb-2">
                              {eventType === 'LEAVE_APPLIED'
                                ? 'New Leave Application'
                                : eventType === 'LEAVE_CANCELLED'
                                  ? 'Leave Application Cancelled'
                                  : 'Leave Notification'}
                            </h6>

                            <p className="mb-3 text-dark">
                              {notification.message || 'A leave request has been updated.'}
                            </p>

                            <div className="d-flex flex-wrap gap-3 text-muted small">
                              <span>
                                <i className="bi bi-person me-1"></i>
                                Employee #{notification.employeeId ?? '-'}
                              </span>

                              <span>
                                <i className="bi bi-file-text me-1"></i>
                                Leave Request #{notification.leaveRequestId ?? '-'}
                              </span>

                              <span>
                                <i className="bi bi-clock me-1"></i>
                                {formatDate(notification.createdAt)}
                              </span>
                            </div>

                          </div>
                        </div>

                        <div className="d-flex align-items-center gap-2">

                          {isRead ? (
                            <span className="text-success small fw-semibold">
                              <i className="bi bi-check-circle-fill me-1"></i>
                              Read
                            </span>
                          ) : (
                            <button
                              className="btn btn-sm btn-primary rounded-pill text-nowrap"
                              onClick={() => markAsRead(notification.id)}
                              disabled={updatingId === notification.id}
                            >
                              {updatingId === notification.id ? (
                                <>
                                  <span className="spinner-border spinner-border-sm me-1"></span>
                                  Updating
                                </>
                              ) : (
                                <>
                                  <i className="bi bi-check2 me-1"></i>
                                  Mark as read
                                </>
                              )}
                            </button>
                          )}

                        </div>
                      </div>

                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!loading && filteredNotifications.length > 0 && (
            <div className="mt-3">
              <small className="text-muted">
                Showing {filteredNotifications.length} of {notifications.length} notifications.
              </small>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default Notifications;
