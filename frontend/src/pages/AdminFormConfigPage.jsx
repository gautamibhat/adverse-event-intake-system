import { useEffect, useMemo, useState } from 'react';
import { getFormConfiguration, updateFormFieldConfiguration } from '../api/adminApi.js';
import TablePagination from '../components/TablePagination.jsx';

const PAGE_SIZE = 12;

export default function AdminFormConfigPage() {
  const [config, setConfig] = useState(null);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ search: '', section: '', repeatable: '' });
  const [notice, setNotice] = useState('');
  const [page, setPage] = useState(1);
  const [pendingChange, setPendingChange] = useState(null);
  const [pendingFieldPath, setPendingFieldPath] = useState('');

  const rows = useMemo(
    () =>
      (config?.sections ?? []).flatMap((section) =>
        section.fields.map((field) => ({
          sectionId: section.id,
          sectionLabel: section.label,
          modelPath: section.modelPath,
          repeatable: section.repeatable,
          ...field
        }))
      ),
    [config]
  );

  const filteredRows = useMemo(() => {
    const search = filters.search.trim().toLowerCase();

    return rows.filter((row) => {
      const matchesSearch = !search ||
        row.sectionLabel?.toLowerCase().includes(search) ||
        row.label?.toLowerCase().includes(search) ||
        row.path?.toLowerCase().includes(search);
      const matchesSection = !filters.section || row.sectionId === filters.section;
      const matchesRepeatable = !filters.repeatable ||
        String(Boolean(row.repeatable)) === filters.repeatable;

      return matchesSearch && matchesSection && matchesRepeatable;
    });
  }, [filters, rows]);

  const pagedRows = filteredRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    loadConfig();
  }, []);

  async function loadConfig() {
    try {
      setConfig(await getFormConfiguration());
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load form configuration.');
    }
  }

  function updateFilter(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
    setPage(1);
  }

  function formatRequiredValue(value) {
    return value ? 'Required' : 'Optional';
  }

  function formatEnabledValue(value) {
    return value ? 'Enabled' : 'Disabled';
  }

  function getChangeImpact(changeType, currentValue, nextValue) {
    if (changeType === 'required') {
      return nextValue
        ? 'This field will become mandatory for final submission.'
        : 'This field will no longer be mandatory for final submission.';
    }

    return nextValue
      ? 'This field will appear again on the consumer form.'
      : 'This field will be hidden from the consumer form and ignored during final submission validation. Existing draft/case data will be preserved.';
  }

  function requestFieldToggle(field, changes) {
    const changeType = Object.prototype.hasOwnProperty.call(changes, 'enabled')
      ? 'enabled'
      : 'required';
    const currentValue = changeType === 'enabled'
      ? field.enabled !== false
      : Boolean(field.required);
    const nextValue = changeType === 'enabled'
      ? Boolean(changes.enabled)
      : Boolean(changes.required);

    if (currentValue === nextValue) {
      return;
    }

    setError('');
    setNotice('');
    setPendingChange({
      changes,
      currentLabel: changeType === 'enabled'
        ? formatEnabledValue(currentValue)
        : formatRequiredValue(currentValue),
      field,
      impact: getChangeImpact(changeType, currentValue, nextValue),
      nextLabel: changeType === 'enabled'
        ? formatEnabledValue(nextValue)
        : formatRequiredValue(nextValue)
    });
  }

  function closePendingChange() {
    setPendingChange(null);
  }

  async function saveFieldToggle(field, changes) {
    setPendingFieldPath(field.path);
    setError('');
    setNotice('');

    try {
      const nextEnabled = changes.enabled ?? field.enabled;
      const nextRequired = nextEnabled ? changes.required ?? field.required : false;
      const nextConfig = await updateFormFieldConfiguration({
        sectionId: field.sectionId,
        fieldPath: field.path,
        enabled: nextEnabled,
        required: nextRequired
      });

      setConfig(nextConfig);
      setNotice(`${field.label} updated.`);
      return true;
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update field configuration.');
      return false;
    } finally {
      setPendingFieldPath('');
    }
  }

  async function confirmPendingChange() {
    if (!pendingChange) {
      return;
    }

    const saved = await saveFieldToggle(pendingChange.field, pendingChange.changes);

    if (saved) {
      setPendingChange(null);
    }
  }

  return (
    <div className="stack admin-page-fill">
      <section className="card stack">
        <h2>Form configuration</h2>
        <p className="helper">
          {config ? `${config.formId} v${config.version}` : 'Loading configuration...'}
        </p>
        {error ? <p className="error">{error}</p> : null}
        {notice ? <p className="success">{notice}</p> : null}
      </section>

      <section className="card stack table-card">
        <div className="section-heading">
          <h3>Configured fields</h3>
          <span className="status-pill">{filteredRows.length} fields</span>
        </div>

        <div className="filter-row">
          <label className="field">
            Search
            <input
              name="search"
              onChange={updateFilter}
              placeholder="Section, field, path"
              value={filters.search}
            />
          </label>
          <label className="field">
            Section
            <select name="section" onChange={updateFilter} value={filters.section}>
              <option value="">All sections</option>
              {(config?.sections ?? []).map((section) => (
                <option key={section.id} value={section.id}>
                  {section.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Repeatable
            <select name="repeatable" onChange={updateFilter} value={filters.repeatable}>
              <option value="">All</option>
              <option value="true">Repeatable</option>
              <option value="false">Single</option>
            </select>
          </label>
        </div>

        <div className="table-wrap scroll-table">
          <table>
            <thead>
              <tr>
                <th>Section</th>
                <th>Repeatable</th>
                <th>Field</th>
                <th>Type</th>
                <th>Path</th>
                <th>Required</th>
                <th>Enabled</th>
              </tr>
            </thead>
            <tbody>
              {pagedRows.map((field) => (
                <tr key={field.path}>
                  <td>{field.sectionLabel}</td>
                  <td>{field.repeatable ? 'Yes' : 'No'}</td>
                  <td>{field.label}</td>
                  <td>{field.type || field.dataType}</td>
                  <td>{field.path}</td>
                  <td>
                    <label className="checkbox-field">
                      <input
                        checked={Boolean(field.required)}
                        disabled={pendingFieldPath === field.path || field.enabled === false}
                        onChange={(event) =>
                          requestFieldToggle(field, { required: event.target.checked })
                        }
                        type="checkbox"
                      />
                      {field.required ? 'Required' : 'Optional'}
                    </label>
                  </td>
                  <td>
                    <label className="checkbox-field">
                      <input
                        checked={field.enabled !== false}
                        disabled={pendingFieldPath === field.path}
                        onChange={(event) =>
                          requestFieldToggle(field, { enabled: event.target.checked })
                        }
                        type="checkbox"
                      />
                      {field.enabled !== false ? 'Enabled' : 'Disabled'}
                    </label>
                  </td>
                </tr>
              ))}
              {pagedRows.length ? null : (
                <tr>
                  <td colSpan="7">No fields found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <TablePagination
          onPageChange={setPage}
          page={page}
          pageSize={PAGE_SIZE}
          totalItems={filteredRows.length}
        />
      </section>

      {pendingChange ? (
        <div className="modal-backdrop" role="presentation">
          <section
            aria-labelledby="form-config-confirm-title"
            aria-modal="true"
            className="card modal-card"
            role="dialog"
          >
            <div className="stack">
              <div>
                <h2 id="form-config-confirm-title">Confirm configuration change</h2>
                <p className="helper">
                  Review this change before it is saved to the consumer form configuration.
                </p>
              </div>

              <dl className="detail-grid">
                <div>
                  <dt>Field</dt>
                  <dd>{pendingChange.field.label}</dd>
                </div>
                <div>
                  <dt>Section</dt>
                  <dd>{pendingChange.field.sectionLabel}</dd>
                </div>
                <div>
                  <dt>Field path</dt>
                  <dd>{pendingChange.field.path}</dd>
                </div>
                <div>
                  <dt>Model path</dt>
                  <dd>{pendingChange.field.modelPath || 'Not specified'}</dd>
                </div>
                <div>
                  <dt>Current value</dt>
                  <dd>{pendingChange.currentLabel}</dd>
                </div>
                <div>
                  <dt>New value</dt>
                  <dd>{pendingChange.nextLabel}</dd>
                </div>
              </dl>

              <p className="helper">{pendingChange.impact}</p>
              {error ? <p className="error">{error}</p> : null}

              <div className="actions">
                <button
                  disabled={pendingFieldPath === pendingChange.field.path}
                  onClick={closePendingChange}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  disabled={pendingFieldPath === pendingChange.field.path}
                  onClick={confirmPendingChange}
                  type="button"
                >
                  {pendingFieldPath === pendingChange.field.path ? 'Saving...' : 'Confirm'}
                </button>
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
