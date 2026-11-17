import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { adminApi } from '../../services/api';

const INITIAL_STATS = {
  totalEmployees: 0,
  totalManagers: 0,
  totalLeaveRequests: 0,
  approvedLeaves: 0,
  pendingLeaves: 0,
  rejectedLeaves: 0,
  cancelledLeaves: 0
};

const LEAVE_CARDS = {
  ALL: {
    title: 'Total Leave Requests',
    description: 'All leave applications',
    color: 'info',
    icon: 'bi-calendar2-week'
  },
  PENDING: {
    title: 'Pending Decisions',
    description: 'Awaiting approval',
    color: 'warning',
    icon: 'bi-hourglass-split'
  },
  APPROVED: {
    title: 'Approved Leaves',
    description: 'Approved applications',
    color: 'success',
    icon: 'bi-check-circle'
  },
  REJECTED: {
    title: 'Rejected Leaves',
    description: 'Rejected applications',
    color: 'danger',
    icon: 'bi-x-circle'
  },
  CANCELLED: {
    title: 'Cancelled Leaves',
    description: 'Cancelled applications',
    color: 'secondary',
    icon: 'bi-calendar-x'
  }
};


export const AdminDashboard = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [stats, setStats] = useState(INITIAL_STATS);
  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');

  const [leaves, setLeaves] = useState([]);
  const [leavesLoading, setLeavesLoading] = useState(false);
  const [leavesError, setLeavesError] = useState('');
  const [search, setSearch] = useState('');

  const isLeavePage = searchParams.get('view') === 'leaves';
  const requestedStatus = (searchParams.get('status') || 'ALL').toUpperCase();
  const selectedStatus = LEAVE_CARDS[requestedStatus] ? requestedStatus : 'ALL';
  const selectedLeaveCard = LEAVE_CARDS[selectedStatus];
  const [leaveStatusFilter, setLeaveStatusFilter] = useState(selectedStatus);

  const fetchDashboardStats = useCallback(async () => {
    setLoading(true);
    setDashboardError('');

    try {
      const response = await adminApi.get('/api/admin/dashboard');
      setStats({
        ...INITIAL_STATS,
        ...(response.data || {})
      });
    } catch (error) {
      console.error('Dashboard stats error:', error);
      setDashboardError(
        error.response?.data?.message ||
        'Unable to load dashboard statistics.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardStats();
  }, [fetchDashboardStats]);

  const fetchLeaveRecords = useCallback(async () => {
    if (!isLeavePage) return;

    setLeavesLoading(true);
    setLeavesError('');

    try {
      // Load all leave records; status filtering is handled on this page.
      const response = await adminApi.get('/api/admin/leaves');

      const data = response.data;
      const records = Array.isArray(data)
        ? data
        : Array.isArray(data?.content)
          ? data.content
          : Array.isArray(data?.data)
            ? data.data
            : [];

      setLeaves(records);
    } catch (error) {
      console.error('Leave records error:', error.response?.data || error);
      setLeavesError(
        error.response?.data?.message ||
        'Unable to load leave records. Please try again.'
      );
      setLeaves([]);
    } finally {
      setLeavesLoading(false);
    }
  }, [isLeavePage, selectedStatus]);

  useEffect(() => {
    fetchLeaveRecords();
  }, [fetchLeaveRecords]);

  useEffect(() => {
    setSearch('');
    setLeaveStatusFilter(selectedStatus);
  }, [selectedStatus, isLeavePage]);

  const openLeavePage = status => {
    setSearchParams({ view: 'leaves', status });
  };

  const goBackToDashboard = () => {
    setSearchParams({});
    setSearch('');
  };

  const cards = [
    {
      key: 'employees',
      title: 'Total Employees',
      value: stats.totalEmployees,
      icon: 'bi-people',
      color: 'primary',
      description: 'Registered employees'
    },
    {
      key: 'managers',
      title: 'Active Managers',
      value: stats.totalManagers,
      icon: 'bi-person-badge',
      color: 'success',
      description: 'Registered managers'
    },
    {
      key: 'ALL',
      title: LEAVE_CARDS.ALL.title,
      value: stats.totalLeaveRequests,
      icon: LEAVE_CARDS.ALL.icon,
      color: LEAVE_CARDS.ALL.color,
      description: LEAVE_CARDS.ALL.description
    },
    {
      key: 'PENDING',
      title: LEAVE_CARDS.PENDING.title,
      value: stats.pendingLeaves,
      icon: LEAVE_CARDS.PENDING.icon,
      color: LEAVE_CARDS.PENDING.color,
      description: LEAVE_CARDS.PENDING.description
    },
    {
      key: 'APPROVED',
      title: LEAVE_CARDS.APPROVED.title,
      value: stats.approvedLeaves,
      icon: LEAVE_CARDS.APPROVED.icon,
      color: LEAVE_CARDS.APPROVED.color,
      description: LEAVE_CARDS.APPROVED.description
    },
    {
      key: 'REJECTED',
      title: LEAVE_CARDS.REJECTED.title,
      value: stats.rejectedLeaves,
      icon: LEAVE_CARDS.REJECTED.icon,
      color: LEAVE_CARDS.REJECTED.color,
      description: LEAVE_CARDS.REJECTED.description
    },
    {
      key: 'CANCELLED',
      title: LEAVE_CARDS.CANCELLED.title,
      value: stats.cancelledLeaves,
      icon: LEAVE_CARDS.CANCELLED.icon,
      color: LEAVE_CARDS.CANCELLED.color,
      description: LEAVE_CARDS.CANCELLED.description
    }
  ];

  const handleCardClick = card => {
    if (card.key === 'employees') {
      navigate('/admin/employees');
      return;
    }

    if (card.key === 'managers') {
      navigate('/admin/managers');
      return;
    }

    openLeavePage(card.key);
  };

  const statusCounts = useMemo(() => ({
    ALL: leaves.length,
    PENDING: leaves.filter(
      leave => String(leave.status || '').toUpperCase() === 'PENDING'
    ).length,
    APPROVED: leaves.filter(
      leave => String(leave.status || '').toUpperCase() === 'APPROVED'
    ).length,
    REJECTED: leaves.filter(
      leave => String(leave.status || '').toUpperCase() === 'REJECTED'
    ).length
  }), [leaves]);

  const filteredLeaves = useMemo(() => {
    const query = search.trim().toLowerCase();

    return leaves.filter(leave => {
      const matchesStatus =
        leaveStatusFilter === 'ALL' ||
        String(leave.status || '').toUpperCase() === leaveStatusFilter;

      const matchesSearch = !query || [
        leave.leaveId,
        leave.id,
        leave.employeeId,
        leave.employeeName,
        leave.leaveType,
        leave.startDate,
        leave.endDate,
        leave.reason,
        leave.status
      ]
        .map(value => String(value ?? '').toLowerCase())
        .some(value => value.includes(query));

      return matchesStatus && matchesSearch;
    });
  }, [leaves, search, leaveStatusFilter]);

  const getStatusClass = status => {
    switch (String(status || '').toUpperCase()) {
      case 'APPROVED':
        return 'bg-success bg-opacity-10 text-success';
      case 'REJECTED':
        return 'bg-danger bg-opacity-10 text-danger';
      case 'PENDING':
        return 'bg-warning bg-opacity-10 text-warning';
      case 'CANCELLED':
        return 'bg-secondary bg-opacity-10 text-secondary';
      default:
        return 'bg-light text-dark';
    }
  };

  const getRowKey = (item, index) =>
    item.leaveId ?? item.id ?? `${item.employeeId ?? 'leave'}-${index}`;

  return (
    <div className="container-fluid admin-dashboard-page py-3">
      <style>{`
        .admin-dashboard-page { color: #263449; }
        .ad-heading { font-weight: 750; letter-spacing: -0.5px; }
        .ad-subtitle { color: #78869a; font-size: 14px; }
        .ad-card {
          background: #fff;
          border: 1px solid #e9edf3;
          border-radius: 15px;
          box-shadow: 0 4px 16px rgba(25, 42, 70, .045);
        }
        .ad-filter-card {
          width: 100%;
          height: 100%;
          background: #fff;
          border: 1px solid #e9edf3;
          border-radius: 15px;
          padding: 18px;
          text-align: left;
          transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease;
          box-shadow: 0 4px 16px rgba(25, 42, 70, .045);
        }
        .ad-filter-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 20px rgba(25, 42, 70, .09);
        }
        .ad-filter-card.active {
          border: 2px solid #3b82f6;
          background: #f0f6ff;
        }
        .ad-filter-count {
          font-size: 28px;
          font-weight: 750;
          margin: 12px 0 3px;
          line-height: 1.2;
        }
        .ad-filter-label {
          font-size: 13px;
          font-weight: 650;
        }
        .ad-filter-icon { font-size: 23px; }
        .ad-stat-card {
          height: 100%;
          cursor: pointer;
          transition: transform .2s ease, box-shadow .2s ease;
        }
        .ad-stat-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 9px 22px rgba(25, 42, 70, .09);
        }
        .ad-stat-icon {
          width: 48px;
          height: 48px;
          border-radius: 13px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 22px;
        }
        .ad-stat-number {
          font-size: 30px;
          font-weight: 750;
          line-height: 1.2;
          margin: 18px 0 5px;
        }
        .ad-stat-description { color: #8793a5; font-size: 12px; }
        .ad-section-title { font-size: 17px; font-weight: 700; }
        .ad-table th {
          background: #f7f9fc;
          color: #718096;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: .4px;
          white-space: nowrap;
          padding: 14px 15px;
        }
        .ad-table td {
          padding: 14px 15px;
          font-size: 13px;
          color: #435168;
          vertical-align: middle;
        }
        .ad-search { max-width: 320px; }
        .ad-input {
          min-height: 40px;
          border-radius: 9px;
          border-color: #dfe5ed;
          font-size: 13px;
        }
        .ad-badge {
          padding: 6px 10px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 700;
          white-space: nowrap;
        }
        .ad-empty { padding: 40px 15px; text-align: center; color: #8793a5; }
        @media (max-width: 767px) {
          .ad-search { width: 100%; max-width: 100%; }
          .ad-details-header { align-items: stretch !important; flex-direction: column; }
        }
      `}</style>

      {!isLeavePage ? (
        <>
          {/* DASHBOARD HEADER */}
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
            <div>
              <h3 className="ad-heading mb-1">System Overview</h3>
              <p className="ad-subtitle mb-0">
                Monitor employees, managers and leave activities across the system.
              </p>
            </div>

            <div className="d-flex align-items-center gap-2">
              <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-3 py-2">
                <i className="bi bi-shield-check me-1"></i>
                Admin Portal
              </span>

              <button
                type="button"
                className="btn btn-outline-primary rounded-3"
                onClick={fetchDashboardStats}
                disabled={loading}
              >
                <i className="bi bi-arrow-clockwise me-1"></i>
                Refresh
              </button>
            </div>
          </div>

          {dashboardError && (
            <div className="alert alert-danger rounded-3">
              {dashboardError}
              <button
                type="button"
                className="btn btn-sm btn-outline-danger ms-3"
                onClick={fetchDashboardStats}
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="ad-card text-center py-5">
              <div className="spinner-border text-primary mb-3"></div>
              <p className="text-muted mb-0">Loading dashboard statistics...</p>
            </div>
          ) : (
            <div className="row g-3">
              {cards.map(card => (
                <div className="col-sm-6 col-xl-4" key={card.key}>
                  <div
                    className="ad-card ad-stat-card p-4"
                    onClick={() => handleCardClick(card)}
                    onKeyDown={event => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        handleCardClick(card);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Open ${card.title}`}
                  >
                    <div className="d-flex justify-content-between align-items-center">
                      <div className={`ad-stat-icon text-${card.color} bg-${card.color} bg-opacity-10`}>
                        <i className={`bi ${card.icon}`}></i>
                      </div>
                      <i className="bi bi-arrow-up-right text-muted"></i>
                    </div>

                    <div className={`ad-stat-number text-${card.color}`}>
                      {card.value ?? 0}
                    </div>

                    <div className="fw-bold">{card.title}</div>
                    <div className="ad-stat-description mt-1">
                      {card.description}
                    </div>

                    <div className="small text-primary mt-3">
                      <i className="bi bi-box-arrow-up-right me-1"></i>
                      {card.key === 'employees' || card.key === 'managers'
                        ? 'Open management page'
                        : 'Click to view records'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          {/* SEPARATE LEAVE RECORDS VIEW */}
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
            <div>
              <button
                type="button"
                className="btn btn-link text-decoration-none p-0 mb-2"
                onClick={goBackToDashboard}
              >
                <i className="bi bi-arrow-left me-2"></i>
                Back to Dashboard
              </button>
              <h3 className="ad-heading mb-1">{selectedLeaveCard.title}</h3>
              <p className="ad-subtitle mb-0">{selectedLeaveCard.description}</p>
            </div>

            <button
              type="button"
              className="btn btn-outline-primary rounded-3"
              onClick={fetchLeaveRecords}
              disabled={leavesLoading}
            >
              <i className="bi bi-arrow-clockwise me-1"></i>
              Refresh
            </button>
          </div>

          {/* LEAVE STATUS FILTER CARDS */}
          <div className="row g-3 mb-4">
            {[
              {
                key: 'ALL',
                title: 'Total Requests',
                icon: 'bi-clipboard-data',
                color: 'primary',
                description: 'All leave applications'
              },
              {
                key: 'PENDING',
                title: 'Pending',
                icon: 'bi-hourglass-split',
                color: 'warning',
                description: 'Awaiting decisions'
              },
              {
                key: 'APPROVED',
                title: 'Approved',
                icon: 'bi-check-circle',
                color: 'success',
                description: 'Approved applications'
              },
              {
                key: 'REJECTED',
                title: 'Rejected',
                icon: 'bi-x-circle',
                color: 'danger',
                description: 'Rejected applications'
              }
            ].map(item => (
              <div className="col-6 col-lg-3" key={item.key}>
                <button
                  type="button"
                  className={`ad-filter-card ${
                    leaveStatusFilter === item.key ? 'active' : ''
                  }`}
                  onClick={() => setLeaveStatusFilter(item.key)}
                  aria-pressed={leaveStatusFilter === item.key}
                >
                  <div className="d-flex justify-content-between align-items-center">
                    <span className={`ad-filter-label text-${item.color}`}>
                      {item.title}
                    </span>
                    <i className={`bi ${item.icon} ad-filter-icon text-${item.color}`}></i>
                  </div>

                  <div className={`ad-filter-count text-${item.color}`}>
                    {statusCounts[item.key]}
                  </div>

                  <div className="small text-muted">
                    {item.description}
                  </div>
                </button>
              </div>
            ))}
          </div>

          <div className="ad-card overflow-hidden">
            <div className="p-4 border-bottom d-flex justify-content-between align-items-center flex-wrap gap-3">
              <div className="fw-semibold">
                {leaveStatusFilter === 'ALL'
                  ? 'All Leave Records'
                  : `${leaveStatusFilter.charAt(0)}${leaveStatusFilter.slice(1).toLowerCase()} Leave Records`}
                <span className="badge bg-primary ms-2">{filteredLeaves.length}</span>
              </div>

              <div className="input-group ad-search">
                <span className="input-group-text bg-white">
                  <i className="bi bi-search text-muted"></i>
                </span>
                <input
                  type="search"
                  className="form-control ad-input"
                  placeholder="Search leave records..."
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                />
              </div>
            </div>

            <div className="p-4">
              {leavesLoading ? (
                <div className="text-center py-5">
                  <div className="spinner-border text-primary mb-3"></div>
                  <p className="text-muted mb-0">Loading leave records...</p>
                </div>
              ) : leavesError ? (
                <div className="alert alert-danger rounded-3">
                  <i className="bi bi-exclamation-circle me-2"></i>
                  {leavesError}
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger ms-3"
                    onClick={fetchLeaveRecords}
                  >
                    Retry
                  </button>
                </div>
              ) : filteredLeaves.length === 0 ? (
                <div className="ad-empty">
                  <i className="bi bi-inbox fs-1 d-block mb-2"></i>
                  {leaves.length === 0
                    ? 'No leave records found.'
                    : 'No records match your selected filter or search.'}
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover ad-table mb-0">
                    <thead>
                      <tr>
                        <th>Leave ID</th>
                        <th>Employee ID</th>
                        <th>Employee Name</th>
                        <th>Leave Type</th>
                        <th>Start Date</th>
                        <th>End Date</th>
                        <th>Reason</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLeaves.map((leave, index) => (
                        <tr key={getRowKey(leave, index)}>
                          <td>{leave.leaveId ?? leave.id ?? '-'}</td>
                          <td>{leave.employeeId ?? '-'}</td>
                          <td>{leave.employeeName ?? '-'}</td>
                          <td>{leave.leaveType ?? '-'}</td>
                          <td>{leave.startDate ?? '-'}</td>
                          <td>{leave.endDate ?? '-'}</td>
                          <td>{leave.reason ?? '-'}</td>
                          <td>
                            <span className={`badge ad-badge ${getStatusClass(leave.status)}`}>
                              {leave.status ?? '-'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {!leavesLoading && !leavesError && (
                <div className="text-muted small mt-3">
                  Showing {filteredLeaves.length} of {leaves.length} records
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
