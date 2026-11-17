
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi } from '../../services/api';

export const Holidays = () => {
  const [holidays, setHolidays] = useState([]);
  const [form, setForm] = useState({
    holidayName: '',
    holidayDate: ''
  });

  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');

  const today = new Date();
  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0')
  ].join('-');

  const fetchHolidays = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError('');

    try {
      const response = await adminApi.get('/api/admin/holidays');
      const data = response.data;

      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.content)
          ? data.content
          : [];

      setHolidays(list);
    } catch (err) {
      console.error('Failed to fetch holidays:', err);
      setError(
        err.response?.data?.message ||
        'Unable to load holidays. Please try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchHolidays();
  }, [fetchHolidays]);

  const handleAdd = async (e) => {
    e.preventDefault();

    setError('');
    setSuccess('');

    const holidayName = form.holidayName.trim();
    const holidayDate = form.holidayDate;

    if (!holidayName || !holidayDate) {
      setError('Please enter both holiday name and date.');
      return;
    }

    const duplicate = holidays.some(
      (holiday) =>
        holiday.holidayDate === holidayDate &&
        holiday.holidayName?.toLowerCase() === holidayName.toLowerCase()
    );

    if (duplicate) {
      setError('This holiday already exists.');
      return;
    }

    setAdding(true);

    try {
      await adminApi.post('/api/admin/holidays', {
        holidayName,
        holidayDate
      });

      setSuccess(`${holidayName} has been added successfully!`);

      setForm({
        holidayName: '',
        holidayDate: ''
      });

      await fetchHolidays(true);
    } catch (err) {
      console.error('Add holiday error:', err);

      setError(
        err.response?.data?.message ||
        err.response?.data?.detail ||
        'Error adding holiday. Please try again.'
      );
    } finally {
      setAdding(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return '-';

    // Handle date-only strings without UTC timezone shifting.
    const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? new Date(`${date}T00:00:00`)
      : new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return date;

    return parsedDate.toLocaleDateString(undefined, {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const getHolidayStatus = (date) => {
    if (!date) return 'UNKNOWN';
    if (date < todayString) return 'PAST';
    if (date === todayString) return 'TODAY';
    return 'UPCOMING';
  };

  const sortedHolidays = useMemo(() => {
    return [...holidays].sort((a, b) =>
      (a.holidayDate || '').localeCompare(b.holidayDate || '')
    );
  }, [holidays]);

  const upcomingCount = holidays.filter(
    holiday => getHolidayStatus(holiday.holidayDate) === 'UPCOMING'
  ).length;

  const pastCount = holidays.filter(
    holiday => getHolidayStatus(holiday.holidayDate) === 'PAST'
  ).length;

  const filteredHolidays = sortedHolidays.filter((holiday) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      !query ||
      holiday.holidayName?.toLowerCase().includes(query) ||
      holiday.holidayDate?.includes(query);

    const status = getHolidayStatus(holiday.holidayDate);

    const matchesFilter =
      filter === 'ALL' ||
      (filter === 'UPCOMING' && status === 'UPCOMING') ||
      (filter === 'PAST' && status === 'PAST') ||
      (filter === 'TODAY' && status === 'TODAY');

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="container-fluid px-3 px-md-4 py-4 holiday-page">
      <style>
        {`
          .holiday-page {
            min-height: 100vh;
            background: #f8fafc;
          }

          .holiday-header {
            background: linear-gradient(120deg, #172554, #1e40af);
            color: white;
            border-radius: 16px;
            padding: 26px;
          }

          .holiday-stat-card {
            border: 0;
            border-radius: 14px;
            transition: transform .2s ease, box-shadow .2s ease;
          }

          .holiday-stat-card:hover {
            transform: translateY(-3px);
            box-shadow: 0 8px 22px rgba(15, 23, 42, .09) !important;
          }

          .holiday-stat-icon {
            width: 48px;
            height: 48px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 12px;
            font-size: 21px;
          }

          .holiday-table thead th {
            background: #f1f5f9;
            color: #475569;
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: .5px;
            white-space: nowrap;
            padding: 15px;
            border-bottom: 1px solid #e2e8f0;
          }

          .holiday-table tbody td {
            padding: 15px;
            vertical-align: middle;
            border-color: #f1f5f9;
          }

          .holiday-table tbody tr:hover {
            background: #f8fbff;
          }

          .holiday-status {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            padding: 6px 10px;
            border-radius: 20px;
            font-size: 11px;
            font-weight: 700;
            white-space: nowrap;
          }

          .status-upcoming {
            background: #dcfce7;
            color: #15803d;
          }

          .status-past {
            background: #e2e8f0;
            color: #475569;
          }

          .status-today {
            background: #dbeafe;
            color: #1d4ed8;
          }

          .holiday-form-control {
            min-height: 45px;
            border-radius: 9px;
          }

          .holiday-empty {
            padding: 55px 15px;
          }
        `}
      </style>

      {/* Header */}
      <div className="holiday-header mb-4">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
          <div>
            <div className="small text-white-50 mb-2">
              ADMINISTRATION / CALENDAR MANAGEMENT
            </div>

            <h3 className="fw-bold mb-2">
              <i className="bi bi-calendar2-check me-2" />
              Holiday Calendar
            </h3>

            <p className="mb-0 text-white-50">
              Manage public holidays and maintain the organization's holiday schedule.
            </p>
          </div>

          <button
            className="btn btn-light rounded-3 px-3"
            onClick={() => fetchHolidays(true)}
            disabled={loading || refreshing}
          >
            <i className={`bi ${refreshing ? 'bi-arrow-repeat' : 'bi-arrow-clockwise'} me-2`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="alert alert-danger d-flex align-items-center gap-2">
          <i className="bi bi-exclamation-circle-fill" />
          <span>{error}</span>
          <button
            className="btn-close ms-auto"
            onClick={() => setError('')}
            aria-label="Close"
          />
        </div>
      )}

      {success && (
        <div className="alert alert-success d-flex align-items-center gap-2">
          <i className="bi bi-check-circle-fill" />
          <span>{success}</span>
          <button
            className="btn-close ms-auto"
            onClick={() => setSuccess('')}
            aria-label="Close"
          />
        </div>
      )}

      {/* Statistics */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-4">
          <div className="card holiday-stat-card shadow-sm h-100">
            <div className="card-body d-flex align-items-center gap-3">
              <div className="holiday-stat-icon bg-primary bg-opacity-10 text-primary">
                <i className="bi bi-calendar3" />
              </div>
              <div>
                <p className="text-muted small mb-1">Total Holidays</p>
                <h3 className="fw-bold mb-0">{holidays.length}</h3>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-4">
          <div className="card holiday-stat-card shadow-sm h-100">
            <div className="card-body d-flex align-items-center gap-3">
              <div className="holiday-stat-icon bg-success bg-opacity-10 text-success">
                <i className="bi bi-calendar-check" />
              </div>
              <div>
                <p className="text-muted small mb-1">Upcoming Holidays</p>
                <h3 className="fw-bold mb-0">{upcomingCount}</h3>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-4">
          <div className="card holiday-stat-card shadow-sm h-100">
            <div className="card-body d-flex align-items-center gap-3">
              <div className="holiday-stat-icon bg-secondary bg-opacity-10 text-secondary">
                <i className="bi bi-calendar-minus" />
              </div>
              <div>
                <p className="text-muted small mb-1">Past Holidays</p>
                <h3 className="fw-bold mb-0">{pastCount}</h3>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Holiday Form */}
      <div className="card border-0 shadow-sm rounded-4 mb-4">
        <div className="card-header bg-white border-0 px-4 pt-4">
          <h5 className="fw-bold mb-1">
            <i className="bi bi-plus-circle-fill text-primary me-2" />
            Schedule a Holiday
          </h5>
          <p className="text-muted small mb-0">
            Add a new public holiday to the organization calendar.
          </p>
        </div>

        <div className="card-body p-4">
          <form onSubmit={handleAdd}>
            <div className="row g-3 align-items-end">
              <div className="col-12 col-lg-5">
                <label className="form-label fw-semibold small">
                  Holiday Name
                </label>
                <div className="input-group">
                  <span className="input-group-text bg-white">
                    <i className="bi bi-calendar-event text-muted" />
                  </span>
                  <input
                    type="text"
                    className="form-control holiday-form-control"
                    placeholder="e.g. Independence Day"
                    value={form.holidayName}
                    onChange={(e) =>
                      setForm(previous => ({
                        ...previous,
                        holidayName: e.target.value
                      }))
                    }
                    maxLength={100}
                    required
                  />
                </div>
              </div>

              <div className="col-12 col-lg-4">
                <label className="form-label fw-semibold small">
                  Holiday Date
                </label>
                <div className="input-group">
                  <span className="input-group-text bg-white">
                    <i className="bi bi-calendar-date text-muted" />
                  </span>
                  <input
                    type="date"
                    className="form-control holiday-form-control"
                    value={form.holidayDate}
                    onChange={(e) =>
                      setForm(previous => ({
                        ...previous,
                        holidayDate: e.target.value
                      }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="col-12 col-lg-3">
                <button
                  className="btn btn-primary w-100 holiday-form-control"
                  type="submit"
                  disabled={adding}
                >
                  {adding ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-plus-lg me-2" />
                      Add Holiday
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Holiday List */}
      <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
        <div className="card-header bg-white border-0 px-4 py-3">
          <h5 className="fw-bold mb-1">
            <i className="bi bi-list-ul text-primary me-2" />
            Scheduled Holidays
          </h5>
          <p className="text-muted small mb-0">
            View and search all organization holidays.
          </p>
        </div>

        {/* Search and filter */}
        <div className="card-body px-4 py-3 border-top border-bottom">
          <div className="row g-3 align-items-center">
            <div className="col-12 col-lg-6">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <i className="bi bi-search text-muted" />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder="Search holiday name or date..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
                {search && (
                  <button
                    className="btn btn-outline-secondary"
                    type="button"
                    onClick={() => setSearch('')}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="col-12 col-lg-3">
              <select
                className="form-select"
                value={filter}
                onChange={e => setFilter(e.target.value)}
              >
                <option value="ALL">All Holidays</option>
                <option value="UPCOMING">Upcoming</option>
                <option value="TODAY">Today</option>
                <option value="PAST">Past</option>
              </select>
            </div>

            <div className="col-12 col-lg-3 text-lg-end">
              <span className="text-muted small">
                Showing <strong>{filteredHolidays.length}</strong> of{' '}
                <strong>{holidays.length}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="table-responsive">
          <table className="table holiday-table mb-0">
            <thead>
              <tr>
                <th>Holiday ID</th>
                <th>Holiday Date</th>
                <th>Holiday Name</th>
                <th>Day</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="text-center py-5">
                    <span className="spinner-border spinner-border-sm text-primary me-2" />
                    Loading holidays...
                  </td>
                </tr>
              ) : filteredHolidays.length === 0 ? (
                <tr>
                  <td colSpan="5">
                    <div className="holiday-empty text-center">
                      <i className="bi bi-calendar-x text-secondary display-4" />
                      <h5 className="fw-bold mt-3">
                        {holidays.length === 0
                          ? 'No holidays scheduled'
                          : 'No matching holidays found'}
                      </h5>
                      <p className="text-muted mb-0">
                        {holidays.length === 0
                          ? 'Add your first public holiday using the form above.'
                          : 'Try another search term or filter.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredHolidays.map((holiday, index) => {
                  const status = getHolidayStatus(holiday.holidayDate);

                  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(holiday.holidayDate || '')
                    ? new Date(`${holiday.holidayDate}T00:00:00`)
                    : new Date(holiday.holidayDate);

                  const day = Number.isNaN(parsedDate.getTime())
                    ? '-'
                    : parsedDate.toLocaleDateString(undefined, {
                        weekday: 'long'
                      });

                  return (
                    <tr key={holiday.holidayId ?? `${holiday.holidayDate}-${index}`}>
                      <td className="text-muted small">
                        #{holiday.holidayId ?? '-'}
                      </td>

                      <td>
                        <div className="fw-semibold text-dark">
                          {formatDate(holiday.holidayDate)}
                        </div>
                      </td>

                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <span
                            className="rounded-3 bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center"
                            style={{ width: 36, height: 36 }}
                          >
                            <i className="bi bi-calendar-event" />
                          </span>
                          <span className="fw-semibold">
                            {holiday.holidayName}
                          </span>
                        </div>
                      </td>

                      <td className="text-muted small">{day}</td>

                      <td>
                        <span
                          className={`holiday-status ${
                            status === 'UPCOMING'
                              ? 'status-upcoming'
                              : status === 'TODAY'
                                ? 'status-today'
                                : 'status-past'
                          }`}
                        >
                          <i className={`bi ${
                            status === 'UPCOMING'
                              ? 'bi-clock'
                              : status === 'TODAY'
                                ? 'bi-star-fill'
                                : 'bi-check-circle'
                          }`} />
                          {status === 'TODAY'
                            ? 'Today'
                            : status === 'UPCOMING'
                              ? 'Upcoming'
                              : status === 'PAST'
                                ? 'Past'
                                : 'Unknown'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="card-footer bg-white border-top px-4 py-3">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span className="text-muted small">
              <i className="bi bi-info-circle me-1" />
              Holiday calendar management
            </span>
            <span className="text-muted small">
              {holidays.length} total holiday(s)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
