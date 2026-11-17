import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi } from '../../services/api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [entityFilter, setEntityFilter] = useState('ALL');
  const [adminFilter, setAdminFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const fetchAuditLogs = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError('');

    try {
      const response = await adminApi.get('/api/admin/audit-logs');

      const data = response.data;
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.content)
          ? data.content
          : [];

      setLogs(list);
    } catch (err) {
      console.error('Audit logs error:', err.response?.data || err);
      setError(
        err.response?.data?.message || 'Unable to load audit logs.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  const formatDate = (date) => {
    if (!date) return '-';

    const parsedDate = new Date(date);

    return Number.isNaN(parsedDate.getTime())
      ? date
      : parsedDate.toLocaleString(undefined, {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
  };

  const getActionStyle = (action) => {
    switch (action?.toUpperCase()) {
      case 'CREATE':
        return {
          className: 'action-create',
          icon: 'bi-plus-circle-fill',
          label: 'Create'
        };
      case 'UPDATE':
        return {
          className: 'action-update',
          icon: 'bi-pencil-square',
          label: 'Update'
        };
      case 'DELETE':
        return {
          className: 'action-delete',
          icon: 'bi-trash-fill',
          label: 'Delete'
        };
      default:
        return {
          className: 'action-default',
          icon: 'bi-activity',
          label: action || 'Other'
        };
    }
  };

  const getEntityReferenceLabel = (entityType) => {
    const type = String(entityType || '').toUpperCase();

    if (type.includes('EMPLOYEE')) return 'Employee ID';
    if (type.includes('MANAGER')) return 'Manager ID';
    if (type.includes('LEAVE')) return 'Leave ID';

    return 'Entity Record ID';
  };

  const isManagerReassignment = (log) =>
    String(log.reason || '').toLowerCase().includes('manager reassigned');

  const getDetails = (log) => {
    const details = [];
    const managerReassignment = isManagerReassignment(log);


    if (log.reason) {
      details.push(`Reason: ${log.reason}`);
    }

    if (log.oldValue !== null && log.oldValue !== undefined && log.oldValue !== '') {
      details.push(
        `${managerReassignment ? 'Previous Manager ID' : 'Previous Value'}: ${log.oldValue}`
      );
    }

    if (log.newValue !== null && log.newValue !== undefined && log.newValue !== '') {
      details.push(
        `${managerReassignment ? 'New Manager ID' : 'New Value'}: ${log.newValue}`
      );
    }

    return details;
  };

  const entityTypes = useMemo(
    () => [...new Set(logs.map(log => log.entityType).filter(Boolean))]
      .sort((a, b) => String(a).localeCompare(String(b))),
    [logs]
  );

  const adminIds = useMemo(
    () => [...new Set(logs.map(log => log.adminUserId).filter(id => id !== null && id !== undefined))]
      .sort((a, b) => String(a).localeCompare(String(b))),
    [logs]
  );

  const filteredLogs = useMemo(() => {
    const query = search.trim().toLowerCase();

    return logs.filter(log => {
      const matchesAction =
        actionFilter === 'ALL' ||
        log.action?.toUpperCase() === actionFilter;

      const matchesEntity =
        entityFilter === 'ALL' ||
        String(log.entityType || '') === entityFilter;

      const matchesAdmin =
        adminFilter === 'ALL' ||
        String(log.adminUserId ?? '') === adminFilter;

      const logDate = log.createdAt ? new Date(log.createdAt) : null;
      const validLogDate = logDate && !Number.isNaN(logDate.getTime());
      const matchesDateFrom =
        !dateFrom || (validLogDate && logDate >= new Date(`${dateFrom}T00:00:00`));
      const matchesDateTo =
        !dateTo || (validLogDate && logDate <= new Date(`${dateTo}T23:59:59.999`));

      const searchableText = [
        log.action,
        log.entityType,
        log.entityReference,
        log.adminUserId,
        log.reason,
        log.oldValue,
        log.newValue
      ]
        .filter(value => value !== null && value !== undefined)
        .join(' ')
        .toLowerCase();

      return (
        matchesAction &&
        matchesEntity &&
        matchesAdmin &&
        matchesDateFrom &&
        matchesDateTo &&
        (!query || searchableText.includes(query))
      );
    });
  }, [logs, search, actionFilter, entityFilter, adminFilter, dateFrom, dateTo]);

  const resetFilters = () => {
    setSearch('');
    setActionFilter('ALL');
    setEntityFilter('ALL');
    setAdminFilter('ALL');
    setDateFrom('');
    setDateTo('');
  };

  const createCount = logs.filter(
    log => log.action?.toUpperCase() === 'CREATE'
  ).length;

  const updateCount = logs.filter(
    log => log.action?.toUpperCase() === 'UPDATE'
  ).length;

  const deleteCount = logs.filter(
    log => log.action?.toUpperCase() === 'DELETE'
  ).length;

  // Escape values safely for CSV format.
  const escapeCSV = (value) => {
    const text = String(value ?? '').replace(/"/g, '""');
    return `"${text}"`;
  };

  // Download the currently filtered audit logs as CSV.
  const downloadCSV = () => {
    if (!filteredLogs.length) {
      window.alert('No audit logs available to export.');
      return;
    }

    const headers = [
      'Timestamp',
      'Action',
      'Entity Type',
      'Entity Record ID',
      'Administrator User ID',
      'Reason',
      'Previous Value',
      'New Value'
    ];

    const rows = filteredLogs.map(log => [
      formatDate(log.createdAt),
      log.action,
      log.entityType,
      log.entityReference,
      log.adminUserId,
      log.reason,
      log.oldValue,
      log.newValue
    ]);

    const csvContent = [
      headers.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(','))
    ].join('\r\n');

    const blob = new Blob(
      ['\uFEFF' + csvContent],
      { type: 'text/csv;charset=utf-8;' }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'audit-logs.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  // Download the currently filtered audit logs as a PDF report.
  const downloadPDF = () => {
    if (!filteredLogs.length) {
      window.alert('No audit logs available to export.');
      return;
    }

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    doc.setFontSize(18);
    doc.setTextColor(30, 64, 175);
    doc.text('Audit Logs Report', 14, 18);

    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 25);
    doc.text(`Total Records: ${filteredLogs.length}`, 14, 31);

    autoTable(doc, {
      startY: 37,
      head: [[
        'Timestamp',
        'Action',
        'Entity',
        'Entity Record ID',
        'Administrator ID',
        'Reason',
        'Previous Value',
        'New Value'
      ]],
      body: filteredLogs.map(log => [
        formatDate(log.createdAt),
        log.action || '-',
        log.entityType || '-',
        log.entityReference ?? '-',
        log.adminUserId ?? '-',
        log.reason || '-',
        log.oldValue || '-',
        log.newValue || '-'
      ]),
      theme: 'grid',
      styles: {
        fontSize: 7,
        cellPadding: 2.5,
        overflow: 'linebreak',
        valign: 'middle'
      },
      headStyles: {
        fillColor: [30, 64, 175],
        textColor: 255,
        fontStyle: 'bold'
      },
      alternateRowStyles: {
        fillColor: [245, 247, 250]
      },
      margin: {
        left: 14,
        right: 14
      },
      didDrawPage: () => {
        const pageCount = doc.internal.getNumberOfPages();
        doc.setFontSize(8);
        doc.setTextColor(120);
        doc.text(
          `Page ${doc.internal.getCurrentPageInfo().pageNumber} of ${pageCount}`,
          doc.internal.pageSize.getWidth() - 14,
          doc.internal.pageSize.getHeight() - 7,
          { align: 'right' }
        );
      }
    });

    doc.save('audit-logs.pdf');
  };

  return (
    <div className="container-fluid px-3 px-md-4 py-4 audit-page">
      <style>
        {`
          .audit-page {
            background: #f8fafc;
            min-height: 100vh;
          }

          .audit-header {
            background: linear-gradient(120deg, #172554, #1e40af);
            color: white;
            border-radius: 16px;
            padding: 26px;
          }

          .audit-stat-card {
            border: 0;
            border-radius: 14px;
            transition: transform .2s ease, box-shadow .2s ease;
          }

          .audit-stat-card:hover {
            transform: translateY(-3px);
            box-shadow: 0 8px 22px rgba(15, 23, 42, .09) !important;
          }

          .audit-stat-icon {
            width: 48px;
            height: 48px;
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 21px;
          }

          .audit-table thead th {
            background: #f1f5f9;
            color: #475569;
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: .5px;
            white-space: nowrap;
            padding: 15px;
            border-bottom: 1px solid #e2e8f0;
          }

          .audit-table tbody td {
            padding: 15px;
            vertical-align: middle;
            border-color: #f1f5f9;
          }

          .audit-table tbody tr:hover {
            background: #f8fbff;
          }

          .action-badge {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 6px 11px;
            border-radius: 20px;
            font-size: 11px;
            font-weight: 700;
            white-space: nowrap;
          }

          .action-create {
            background: #dcfce7;
            color: #15803d;
          }

          .action-update {
            background: #dbeafe;
            color: #1d4ed8;
          }

          .action-delete {
            background: #fee2e2;
            color: #b91c1c;
          }

          .action-default {
            background: #e2e8f0;
            color: #475569;
          }

          .audit-detail {
            max-width: 320px;
            white-space: normal;
            overflow-wrap: anywhere;
            font-size: 12px;
            color: #64748b;
          }

          .audit-filter {
            border-radius: 9px;
            min-height: 42px;
          }

          .audit-safety-note {
            border: 1px solid #bfdbfe;
            background: #eff6ff;
            color: #1e3a8a;
            border-radius: 12px;
          }

          .audit-filter-label {
            display: block;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: .35px;
            text-transform: uppercase;
            color: #64748b;
            margin-bottom: 6px;
          }

          .audit-empty {
            padding: 55px 15px;
          }

          .audit-export-btn {
            white-space: nowrap;
          }

          @media (max-width: 575.98px) {
            .audit-header {
              padding: 20px;
            }

            .audit-export-actions {
              width: 100%;
            }

            .audit-export-actions button {
              flex: 1;
            }
          }
        `}
      </style>

      {/* Header */}
      <div className="audit-header mb-4">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
          <div>
            <div className="small text-white-50 mb-2">
              ADMINISTRATION / SYSTEM ACTIVITY
            </div>

            <h3 className="fw-bold mb-2">
              <i className="bi bi-shield-check me-2" />
              Audit Logs
            </h3>

            <p className="mb-0 text-white-50">
              Monitor administrative activities and track system changes.
            </p>
          </div>

          <div className="d-flex gap-2 flex-wrap audit-export-actions">
            <button
              type="button"
              className="btn btn-success rounded-3 px-3 audit-export-btn"
              onClick={downloadCSV}
              disabled={loading || filteredLogs.length === 0}
              title="Download filtered audit logs as CSV"
            >
              <i className="bi bi-filetype-csv me-2" />
              Download CSV
            </button>

            <button
              type="button"
              className="btn btn-danger rounded-3 px-3 audit-export-btn"
              onClick={downloadPDF}
              disabled={loading || filteredLogs.length === 0}
              title="Download filtered audit logs as PDF"
            >
              <i className="bi bi-file-earmark-pdf me-2" />
              Download PDF
            </button>

            <button
              type="button"
              className="btn btn-light rounded-3 px-3 audit-export-btn"
              onClick={() => fetchAuditLogs(true)}
              disabled={loading || refreshing}
            >
              <i className={`bi ${refreshing ? 'bi-arrow-repeat' : 'bi-arrow-clockwise'} me-2`} />
              {refreshing ? 'Refreshing...' : 'Refresh Logs'}
            </button>
          </div>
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
            type="button"
            className="btn btn-sm btn-outline-danger"
            onClick={() => fetchAuditLogs()}
          >
            Retry
          </button>
        </div>
      )}

      {/* Audit safety: this screen is intentionally read-only. */}
      <div className="audit-safety-note p-3 mb-4">
        <div className="d-flex align-items-start gap-3">
          <i className="bi bi-shield-lock-fill fs-4 mt-1" />
          <div>
            <div className="fw-bold">Audit trail is read-only</div>
            <div className="small">
              Each record displays the administrator ID and timestamp for traceability.
              This screen does not provide edit or delete actions, helping preserve the activity history.
              Access control and immutable audit storage must also be enforced by the backend.
            </div>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card audit-stat-card shadow-sm h-100">
            <div className="card-body d-flex align-items-center gap-3">
              <div className="audit-stat-icon bg-primary bg-opacity-10 text-primary">
                <i className="bi bi-journal-text" />
              </div>
              <div>
                <p className="text-muted small mb-1">Total Activities</p>
                <h3 className="fw-bold mb-0">{logs.length}</h3>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card audit-stat-card shadow-sm h-100">
            <div className="card-body d-flex align-items-center gap-3">
              <div className="audit-stat-icon bg-success bg-opacity-10 text-success">
                <i className="bi bi-plus-circle" />
              </div>
              <div>
                <p className="text-muted small mb-1">Created</p>
                <h3 className="fw-bold mb-0">{createCount}</h3>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card audit-stat-card shadow-sm h-100">
            <div className="card-body d-flex align-items-center gap-3">
              <div className="audit-stat-icon bg-info bg-opacity-10 text-info">
                <i className="bi bi-pencil-square" />
              </div>
              <div>
                <p className="text-muted small mb-1">Updated</p>
                <h3 className="fw-bold mb-0">{updateCount}</h3>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card audit-stat-card shadow-sm h-100">
            <div className="card-body d-flex align-items-center gap-3">
              <div className="audit-stat-icon bg-danger bg-opacity-10 text-danger">
                <i className="bi bi-trash" />
              </div>
              <div>
                <p className="text-muted small mb-1">Deleted</p>
                <h3 className="fw-bold mb-0">{deleteCount}</h3>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card border-0 shadow-sm rounded-4 mb-4">
        <div className="card-body p-3 p-md-4">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
            <div>
              <h6 className="fw-bold mb-1">
                <i className="bi bi-funnel text-primary me-2" />
                Filter Activity
              </h6>
              <p className="text-muted small mb-0">
                Filter by action, affected entity, administrator, date or keyword.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary rounded-3"
              onClick={resetFilters}
              disabled={!search && actionFilter === 'ALL' && entityFilter === 'ALL' &&
                adminFilter === 'ALL' && !dateFrom && !dateTo}
            >
              <i className="bi bi-arrow-counterclockwise me-1" />
              Clear filters
            </button>
          </div>

          <div className="row g-3">
            <div className="col-12 col-lg-4">
              <label className="audit-filter-label">Search</label>
              <div className="input-group">
                <span className="input-group-text bg-white">
                  <i className="bi bi-search text-muted" />
                </span>
                <input
                  type="search"
                  className="form-control audit-filter"
                  placeholder="Search details, reference, reason..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="col-6 col-lg-2">
              <label className="audit-filter-label">Action</label>
              <select
                className="form-select audit-filter"
                value={actionFilter}
                onChange={e => setActionFilter(e.target.value)}
              >
                <option value="ALL">All Actions</option>
                <option value="CREATE">Create</option>
                <option value="UPDATE">Update</option>
                <option value="DELETE">Delete</option>
              </select>
            </div>

            <div className="col-6 col-lg-2">
              <label className="audit-filter-label">Entity Type</label>
              <select
                className="form-select audit-filter"
                value={entityFilter}
                onChange={e => setEntityFilter(e.target.value)}
              >
                <option value="ALL">All Entities</option>
                {entityTypes.map(entity => (
                  <option key={entity} value={entity}>{entity}</option>
                ))}
              </select>
            </div>

            <div className="col-6 col-lg-2">
              <label className="audit-filter-label">Performed By</label>
              <select
                className="form-select audit-filter"
                value={adminFilter}
                onChange={e => setAdminFilter(e.target.value)}
              >
                <option value="ALL">All Admins</option>
                {adminIds.map(id => (
                  <option key={id} value={String(id)}>Admin #{id}</option>
                ))}
              </select>
            </div>

            <div className="col-6 col-lg-2">
              <label className="audit-filter-label">From Date</label>
              <input
                type="date"
                className="form-control audit-filter"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={e => setDateFrom(e.target.value)}
              />
            </div>

            <div className="col-6 col-lg-2">
              <label className="audit-filter-label">To Date</label>
              <input
                type="date"
                className="form-control audit-filter"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={e => setDateTo(e.target.value)}
              />
            </div>

            <div className="col-12 col-lg-10 d-flex align-items-end">
              <span className="text-muted small">
                Showing <strong>{filteredLogs.length}</strong> of{' '}
                <strong>{logs.length}</strong> records
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Audit table */}
      <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
        <div className="card-header bg-white border-0 px-4 py-3">
          <h5 className="fw-bold mb-1">
            <i className="bi bi-list-check text-primary me-2" />
            Activity History
          </h5>
          <p className="text-muted small mb-0">
            Recorded administrative operations
          </p>
        </div>

        <div className="table-responsive">
          <table className="table audit-table mb-0">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Performed By</th>
                <th>Change Details</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="text-center py-5">
                    <div className="spinner-border spinner-border-sm text-primary me-2" />
                    Loading audit logs...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="5">
                    <div className="audit-empty text-center">
                      <i className="bi bi-journal-x text-secondary display-4" />
                      <h5 className="fw-bold mt-3">
                        {logs.length === 0
                          ? 'No audit logs available'
                          : 'No matching records'}
                      </h5>
                      <p className="text-muted mb-0">
                        {logs.length === 0
                          ? 'Administrative activities will appear here when recorded.'
                          : 'Try changing your search or action filter.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log, index) => {
                  const actionStyle = getActionStyle(log.action);
                  const details = getDetails(log);

                  return (
                    <tr key={log.id ?? `${log.createdAt}-${index}`}>
                      <td>
                        <div className="fw-semibold small text-dark">
                          {formatDate(log.createdAt)}
                        </div>
                        <small className="text-muted">
                          {log.id != null ? `Audit Log ID: #${log.id}` : 'Recorded activity'}
                        </small>
                      </td>

                      <td>
                        <span className={`action-badge ${actionStyle.className}`}>
                          <i className={`bi ${actionStyle.icon}`} />
                          {actionStyle.label}
                        </span>
                      </td>

                      <td>
                        <div className="fw-semibold text-dark">
                          {log.entityType || '-'}
                        </div>
                        <small className="text-muted">
                          {getEntityReferenceLabel(log.entityType)}: #{log.entityReference ?? '-'}
                        </small>
                      </td>

                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <span
                            className="rounded-circle bg-light text-primary d-flex align-items-center justify-content-center fw-bold"
                            style={{ width: 32, height: 32, fontSize: 11 }}
                          >
                            A
                          </span>
                          <span className="small fw-semibold">
                            Administrator ID: #{log.adminUserId ?? '-'}
                          </span>
                        </div>
                      </td>

                      <td>
                        {details.length ? (
                          <div className="audit-detail">
                            {details.map((detail, detailIndex) => (
                              <div key={detailIndex} className="mb-1">
                                {detail}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-muted small">No additional details</span>
                        )}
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
              <i className="bi bi-shield-lock me-1" />
              Read-only activity history · backend authorization and retention policies should protect these records
            </span>
            <span className="text-muted small">
              {filteredLogs.length} record(s)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
