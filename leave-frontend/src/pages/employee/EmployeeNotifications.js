
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState
} from 'react';

import { Link } from 'react-router-dom';
import { managerApi } from '../../services/api';

const EmployeeNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  // Fetch employee notifications from Manager Service
const fetchNotifications = useCallback(async () => {
  setLoading(true);
  setError('');

  try {
    const response = await managerApi.get('/api/notifications');

    const data = response.data;

    const list = Array.isArray(data)
      ? data
      : Array.isArray(data?.content)
        ? data.content
        : [];

    // Normalize isRead to a proper boolean
    const normalizedList = list.map((item) => ({
      ...item,
      isRead:
        item.isRead === true ||
        item.isRead === 'true' ||
        item.isRead === 1
    }));

    setNotifications(normalizedList);

    // Calculate unread count from notification records
    const count = normalizedList.filter(
      (item) => !item.isRead
    ).length;

    setUnreadCount(count);

  } catch (err) {
    console.error('Notifications loading failed:', err);
    setError('Unable to load notifications. Please try again.');
  } finally {
    setLoading(false);
  }
}, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Mark one notification as read
  const markAsRead = async (notificationId) => {
    try {
      setUpdatingId(notificationId);

      await managerApi.patch(
        `/api/notifications/${notificationId}/read`
      );

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notificationId
            ? { ...item, isRead: true }
            : item
        )
      );

      setUnreadCount((previous) =>
        Math.max(0, previous - 1)
      );
    } catch (err) {
      console.error('Mark as read failed:', err);

      alert(
        err.response?.data?.message ||
        'Unable to mark notification as read.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    const unreadNotifications = notifications.filter(
      (item) => !item.isRead
    );

    if (unreadNotifications.length === 0) return;

    try {
      setUpdatingId('ALL');

      await Promise.all(
        unreadNotifications.map((item) =>
          managerApi.patch(
            `/api/notifications/${item.id}/read`
          )
        )
      );

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          isRead: true
        }))
      );

      setUnreadCount(0);
    } catch (err) {
      console.error('Mark all as read failed:', err);

      alert(
        err.response?.data?.message ||
        'Some notifications could not be marked as read. Please refresh.'
      );

      await fetchNotifications();
    } finally {
      setUpdatingId(null);
    }
  };

  // Search and filter notifications
  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      const matchesFilter =
        filter === 'ALL' ||
        (filter === 'UNREAD' && !item.isRead) ||
        (filter === 'READ' && item.isRead);

      const searchText = search.toLowerCase();

      const matchesSearch =
        !searchText ||
        [
          item.message,
          item.id,
          item.leaveRequestId,
          item.notificationType,
          item.notificationStatus
        ]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(searchText)
          );

      return matchesFilter && matchesSearch;
    });
  }, [notifications, filter, search]);

  // Format notification date
  const formatDate = (date) => {
    if (!date) return 'Date unavailable';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return date;
    }

    return parsedDate.toLocaleString(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Notification title
  const getNotificationTitle = (message = '') => {
    const value = message.toLowerCase();

    if (value.includes('approved')) {
      return 'Leave Request Approved';
    }

    if (value.includes('rejected')) {
      return 'Leave Request Rejected';
    }

    if (
      value.includes('cancelled') ||
      value.includes('canceled')
    ) {
      return 'Leave Request Cancelled';
    }

    return 'Leave Request Update';
  };

  // Notification styling
  const getNotificationStyle = (message = '') => {
    const value = message.toLowerCase();

    if (value.includes('approved')) {
      return {
        icon: 'bi-check-circle-fill',
        background: '#dcfce7',
        color: '#15803d'
      };
    }

    if (value.includes('rejected')) {
      return {
        icon: 'bi-x-circle-fill',
        background: '#fee2e2',
        color: '#dc2626'
      };
    }

    if (
      value.includes('cancelled') ||
      value.includes('canceled')
    ) {
      return {
        icon: 'bi-calendar-x-fill',
        background: '#f1f5f9',
        color: '#475569'
      };
    }

    return {
      icon: 'bi-bell-fill',
      background: '#dbeafe',
      color: '#2563eb'
    };
  };

  const unreadNotifications = notifications.filter(
    (item) => !item.isRead
  ).length;

  if (loading) {
    return (
      <div className="container-fluid py-5 text-center">
        <div
          className="spinner-border text-primary"
          role="status"
        />
        <p className="text-muted mt-3">
          Loading your notifications...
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
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
        <div>
          <Link
            to="/employee/dashboard"
            className="text-decoration-none small text-muted mb-2 d-inline-block"
          >
            <i className="bi bi-arrow-left me-2" />
            Back to Dashboard
          </Link>

          <h3
            className="fw-bold mb-1"
            style={{ color: '#172554' }}
          >
            Notifications
          </h3>

          <p className="text-muted mb-0">
            Stay updated about your leave requests and decisions.
          </p>
        </div>

        <div className="d-flex gap-2">
          <button
            className="btn btn-outline-primary"
            onClick={fetchNotifications}
            disabled={loading || updatingId !== null}
          >
            <i className="bi bi-arrow-clockwise me-2" />
            Refresh
          </button>

          <button
            className="btn btn-primary"
            onClick={markAllAsRead}
            disabled={
              unreadNotifications === 0 ||
              updatingId !== null
            }
          >
            {updatingId === 'ALL' ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" />
                Updating...
              </>
            ) : (
              <>
                <i className="bi bi-check2-all me-2" />
                Mark All Read
              </>
            )}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center">
          <span>
            <i className="bi bi-exclamation-circle me-2" />
            {error}
          </span>

          <button
            className="btn btn-sm btn-outline-danger"
            onClick={fetchNotifications}
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-md-6">
          <div
            className="card border-0 shadow-sm h-100"
            style={{ borderRadius: '14px' }}
          >
            <div className="card-body p-4 d-flex align-items-center gap-3">
              <div
                className="rounded-3 d-flex align-items-center justify-content-center"
                style={{
                  width: 52,
                  height: 52,
                  background: '#eaf2ff',
                  color: '#2563eb',
                  fontSize: 23
                }}
              >
                <i className="bi bi-bell-fill" />
              </div>

              <div>
                <p className="text-muted small mb-1">
                  Total Notifications
                </p>

                <h3 className="fw-bold mb-0">
                  {notifications.length}
                </h3>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-md-6">
          <div
            className="card border-0 shadow-sm h-100"
            style={{ borderRadius: '14px' }}
          >
            <div className="card-body p-4 d-flex align-items-center gap-3">
              <div
                className="rounded-3 d-flex align-items-center justify-content-center"
                style={{
                  width: 52,
                  height: 52,
                  background: '#fff5df',
                  color: '#d97706',
                  fontSize: 23
                }}
              >
                <i className="bi bi-envelope-exclamation-fill" />
              </div>

              <div>
                <p className="text-muted small mb-1">
                  Unread Notifications
                </p>

                <h3 className="fw-bold mb-0">
                  {unreadCount}
                </h3>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div
        className="card border-0 shadow-sm mb-4"
        style={{ borderRadius: '14px' }}
      >
        <div className="card-body p-3">
          <div className="row g-3 align-items-center">
            <div className="col-12 col-lg-7">
              <div className="btn-group flex-wrap" role="group">
                {[
                  { value: 'ALL', label: 'All' },
                  { value: 'UNREAD', label: 'Unread' },
                  { value: 'READ', label: 'Read' }
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`btn ${
                      filter === option.value
                        ? 'btn-primary'
                        : 'btn-outline-primary'
                    }`}
                    onClick={() => setFilter(option.value)}
                  >
                    {option.label}

                    {option.value === 'UNREAD' &&
                      unreadCount > 0 && (
                        <span className="badge bg-light text-primary ms-2">
                          {unreadCount}
                        </span>
                      )}
                  </button>
                ))}
              </div>
            </div>

            <div className="col-12 col-lg-5">
              <div className="input-group">
                <span className="input-group-text bg-white">
                  <i className="bi bi-search" />
                </span>

                <input
                  type="text"
                  className="form-control"
                  placeholder="Search notifications..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                {search && (
                  <button
                    className="btn btn-outline-secondary"
                    onClick={() => setSearch('')}
                    type="button"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Notification List */}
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
                Your Activity
              </h5>

              <p className="text-muted small mb-0">
                {filteredNotifications.length} notification(s) found
              </p>
            </div>

            <span className="badge rounded-pill bg-primary bg-opacity-10 text-primary px-3 py-2">
              {unreadNotifications} unread
            </span>
          </div>
        </div>

        <div className="card-body p-3 p-md-4">
          {filteredNotifications.length === 0 ? (
            <div className="text-center py-5">
              <i
                className="bi bi-bell-slash text-muted"
                style={{ fontSize: 48 }}
              />

              <h5 className="fw-bold mt-3">
                {notifications.length === 0
                  ? 'No notifications yet'
                  : 'No matching notifications'}
              </h5>

              <p className="text-muted mb-0">
                {notifications.length === 0
                  ? 'You will see updates here when your leave requests are reviewed.'
                  : 'Try changing the filter or search term.'}
              </p>
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {filteredNotifications.map((item) => {
                const style = getNotificationStyle(item.message);
                const title = getNotificationTitle(item.message);

                return (
                  <div
                    key={item.id}
                    className="p-3 p-md-4 border rounded-3"
                    style={{
                      background: item.isRead
                        ? '#fff'
                        : '#f8fbff',
                      borderColor: item.isRead
                        ? '#e5e7eb'
                        : '#bfdbfe'
                    }}
                  >
                    <div className="d-flex gap-3">
                      <div
                        className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{
                          width: 46,
                          height: 46,
                          background: style.background,
                          color: style.color,
                          fontSize: 19
                        }}
                      >
                        <i className={`bi ${style.icon}`} />
                      </div>

                      <div className="flex-grow-1 min-width-0">
                        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
                          <div>
                            <h6 className="fw-bold mb-1">
                              {title}

                              {!item.isRead && (
                                <span
                                  className="d-inline-block rounded-circle bg-primary ms-2"
                                  style={{
                                    width: 8,
                                    height: 8,
                                    verticalAlign: 'middle'
                                  }}
                                />
                              )}
                            </h6>

                            <p className="text-muted small mb-2">
                              <i className="bi bi-clock me-1" />
                              {formatDate(item.createdAt)}
                            </p>
                          </div>

                          <span
                            className={`badge rounded-pill ${
                              item.isRead
                                ? 'bg-light text-secondary'
                                : 'bg-primary'
                            }`}
                          >
                            {item.isRead ? 'Read' : 'Unread'}
                          </span>
                        </div>

                        <p className="text-dark mb-2">
                          {item.message ||
                            'You have a leave request update.'}
                        </p>

                        {item.leaveRequestId && (
                          <p className="text-muted small mb-2">
                            <i className="bi bi-file-earmark-text me-1" />
                            Leave Request ID: #{item.leaveRequestId}
                          </p>
                        )}

                        {!item.isRead && (
                          <button
                            className="btn btn-sm btn-outline-primary mt-1"
                            onClick={() => markAsRead(item.id)}
                            disabled={updatingId !== null}
                          >
                            {updatingId === item.id ? (
                              <>
                                <span className="spinner-border spinner-border-sm me-2" />
                                Updating...
                              </>
                            ) : (
                              <>
                                <i className="bi bi-check2 me-1" />
                                Mark as Read
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmployeeNotifications;
