
import React, { useCallback, useContext, useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { managerApi } from '../services/api';

export const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  const isEmployee = user?.role === 'EMPLOYEE';
  const isManager = user?.role === 'MANAGER';

  const fetchUnreadCount = useCallback(async () => {
    if (!isEmployee && !isManager) {
      setUnreadCount(0);
      return;
    }

    try {
      const endpoint = isEmployee
        ? '/api/notifications'
        : '/api/notifications/manager';

      const response = await managerApi.get(endpoint);
      const data = response.data;

      const notifications = Array.isArray(data)
        ? data
        : Array.isArray(data?.content)
          ? data.content
          : [];

      const count = notifications.filter(
        (item) =>
          item.isRead !== true &&
          item.isRead !== 'true' &&
          item.isRead !== 1
      ).length;

      setUnreadCount(count);
    } catch (error) {
      console.error('Unable to fetch unread notifications:', error);
    }
  }, [isEmployee, isManager]);

  useEffect(() => {
    fetchUnreadCount();

    const interval = setInterval(fetchUnreadCount, 30000);

    return () => clearInterval(interval);
  }, [fetchUnreadCount, location.pathname]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  if (!user) return null;

  const navLinkClass = ({ isActive }) =>
    `nav-link d-flex align-items-center gap-2 px-3 py-2 rounded-3 ${
      isActive ? 'active-nav-link' : 'text-white-50'
    }`;

  const getInitials = (name) => {
    if (!name) return 'U';

    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  };

  const notificationLink = isEmployee
    ? '/employee/notifications'
    : '/manager/notifications';

  return (
    <>
      <style>
        {`
          .app-navbar {
            background: linear-gradient(110deg, #172554, #1e3a8a);
            border-bottom: 1px solid rgba(255,255,255,0.12);
          }

          .app-navbar .navbar-brand {
            letter-spacing: 0.3px;
          }

          .app-navbar .nav-link {
            transition: all 0.2s ease;
            font-size: 0.92rem;
            font-weight: 500;
          }

          .app-navbar .nav-link:hover {
            background: rgba(255,255,255,0.10);
            color: #fff !important;
          }

          .app-navbar .active-nav-link {
            background: rgba(255,255,255,0.16);
            color: #fff !important;
          }

          .notification-badge {
            min-width: 19px;
            height: 19px;
            padding: 0 5px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            border-radius: 20px;
            background: #ef4444;
            color: white;
            font-size: 10px;
            font-weight: 700;
          }

          .user-avatar {
            width: 37px;
            height: 37px;
            border-radius: 50%;
            background: #dbeafe;
            color: #1e40af;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 700;
          }

          @media (max-width: 991px) {
            .app-navbar .navbar-collapse {
              padding: 15px 0;
            }

            .app-navbar .nav-link {
              margin-bottom: 4px;
            }

            .navbar-user-section {
              border-top: 1px solid rgba(255,255,255,0.15);
              margin-top: 12px;
              padding-top: 15px;
            }
          }
        `}
      </style>

      <nav className="navbar navbar-expand-lg navbar-dark app-navbar px-3 px-lg-4 py-3 shadow-sm mb-4">
        <div className="container-fluid">

          {/* Brand */}
          <Link
            className="navbar-brand fw-bold d-flex align-items-center gap-2"
            to="/"
          >
            <span
              className="rounded-3 bg-white text-primary d-flex align-items-center justify-content-center"
              style={{ width: 36, height: 36 }}
            >
              <i className="bi bi-calendar2-check-fill fs-5" />
            </span>
            <span className="fs-5">LeaveMS</span>
          </Link>

          {/* Mobile toggle */}
          <button
            className="navbar-toggler border-0 shadow-none"
            type="button"
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((previous) => !previous)}
          >
            <span className="navbar-toggler-icon" />
          </button>

          <div
            className={`collapse navbar-collapse ${menuOpen ? 'show' : ''}`}
          >
            {/* Navigation */}
            <ul className="navbar-nav me-auto gap-lg-1 mt-3 mt-lg-0">

              {user.role === 'ADMIN' && (
                <>
                  <li className="nav-item">
                    <NavLink to="/admin/dashboard" className={navLinkClass}>
                      <i className="bi bi-speedometer2" /> Dashboard
                    </NavLink>
                  </li>

                  <li className="nav-item">
                    <NavLink to="/admin/employees" className={navLinkClass}>
                      <i className="bi bi-people" /> Employees
                    </NavLink>
                  </li>

                  <li className="nav-item">
                    <NavLink to="/admin/managers" className={navLinkClass}>
                      <i className="bi bi-person-badge" /> Managers
                    </NavLink>
                  </li>

                  <li className="nav-item">
                    <NavLink to="/admin/holidays" className={navLinkClass}>
                      <i className="bi bi-calendar-event" /> Holidays
                    </NavLink>
                  </li>

                  <li className="nav-item">
                    <NavLink to="/admin/audit-logs" className={navLinkClass}>
                      <i className="bi bi-journal-text" /> Audit Logs
                    </NavLink>
                  </li>
                </>
              )}

              {isManager && (
                <>
                  <li className="nav-item">
                    <NavLink to="/manager/decisions" className={navLinkClass}>
                      <i className="bi bi-check2-circle" /> Pending Decisions
                    </NavLink>
                  </li>

                  <li className="nav-item">
                    <NavLink to="/manager/notifications" className={navLinkClass}>
                      <i className="bi bi-bell" /> Notifications
                      {unreadCount > 0 && (
                        <span className="notification-badge">
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                      )}
                    </NavLink>
                  </li>
                </>
              )}

              {isEmployee && (
                <>
                  <li className="nav-item">
                    <NavLink to="/employee/apply" className={navLinkClass}>
                      <i className="bi bi-file-earmark-plus" /> Apply Leave
                    </NavLink>
                  </li>

                  <li className="nav-item">
                    <NavLink to="/employee/history" className={navLinkClass}>
                      <i className="bi bi-clock-history" /> My Leaves
                    </NavLink>
                  </li>

                  <li className="nav-item">
                    <NavLink to="/employee/notifications" className={navLinkClass}>
                      <i className="bi bi-bell" /> Notifications
                      {unreadCount > 0 && (
                        <span className="notification-badge">
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                      )}
                    </NavLink>
                  </li>
                </>
              )}
            </ul>

            {/* User profile and logout */}
            <div className="navbar-user-section d-flex align-items-center gap-3 mt-3 mt-lg-0">

              <div className="d-flex align-items-center gap-2">
                <div className="user-avatar">
                  {getInitials(user.name || user.username)}
                </div>

                <div className="text-white">
                  <div className="fw-semibold small">
                    {user.name || user.username}
                  </div>
                  <div className="text-white-50" style={{ fontSize: 11 }}>
                    {user.role}
                  </div>
                </div>
              </div>

              <button
                className="btn btn-outline-light btn-sm rounded-3 px-3"
                onClick={logout}
              >
                <i className="bi bi-box-arrow-right me-2" />
                Logout
              </button>

            </div>
          </div>
        </div>
      </nav>
    </>
  );
};
