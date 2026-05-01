export default function ReviewerHomePage() {
  const queueSummary = [
    { label: 'New cases', value: 12 },
    { label: 'Needs follow-up', value: 5 },
    { label: 'Ready for assessment', value: 8 }
  ];

  const queuedCases = [
    { caseNumber: 'AE-2026-0014', priority: 'High', status: 'Needs follow-up' },
    { caseNumber: 'AE-2026-0012', priority: 'Medium', status: 'Ready for review' },
    { caseNumber: 'AE-2026-0009', priority: 'Low', status: 'New submission' }
  ];

  return (
    <div className="stack">
      <section className="card">
        <h2 className="section-title">Reviewer workspace</h2>
        <p className="muted">
          Review incoming cases, prioritize by seriousness, and manage follow-up.
        </p>
      </section>

      <section className="stats-grid">
        {queueSummary.map((item) => (
          <article key={item.label} className="card stat-card">
            <p className="muted">{item.label}</p>
            <p className="stat-value">{item.value}</p>
          </article>
        ))}
      </section>

      <section className="card">
        <h3 className="section-subtitle">Priority queue</h3>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Case number</th>
                <th>Priority</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {queuedCases.map((row) => (
                <tr key={row.caseNumber}>
                  <td>{row.caseNumber}</td>
                  <td>{row.priority}</td>
                  <td>{row.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
