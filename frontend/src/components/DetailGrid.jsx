function formatValue(value) {
  if (value === true) return 'Yes';
  if (value === false) return 'No';
  if (value === null || value === undefined || value === '') return '-';
  if (Array.isArray(value)) return value.length ? value.join(', ') : '-';

  return String(value);
}

export default function DetailGrid({ items }) {
  return (
    <dl className="detail-grid">
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd>{formatValue(item.value)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DetailSection({ title, children }) {
  return (
    <section className="card stack">
      <h3>{title}</h3>
      {children}
    </section>
  );
}