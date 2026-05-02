import { useEffect, useMemo, useState } from 'react';
import { getFormConfiguration } from '../api/adminApi.js';
import TablePagination from '../components/TablePagination.jsx';

const PAGE_SIZE = 12;

export default function AdminFormConfigPage() {
  const [config, setConfig] = useState(null);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ search: '', section: '', repeatable: '' });
  const [page, setPage] = useState(1);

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
    getFormConfiguration()
      .then(setConfig)
      .catch((err) => setError(err.response?.data?.message || 'Unable to load form configuration.'));
  }, []);

  function updateFilter(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
    setPage(1);
  }

  return (
    <div className="stack admin-page-fill">
      <section className="card stack">
        <h2>Form configuration</h2>
        <p className="helper">
          {config ? `${config.formId} v${config.version}` : 'Loading configuration...'}
        </p>
        {error ? <p className="error">{error}</p> : null}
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
                  <td>{field.required ? 'Required' : 'Optional'}</td>
                  <td>{field.enabled ? 'Enabled' : 'Disabled'}</td>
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
    </div>
  );
}
