export default function AdminHomePage() {
  const adminSummary = [
    { label: 'Active users', value: 18 },
    { label: 'Pending role approvals', value: 3 },
    { label: 'Reference updates this week', value: 6 }
  ];

  const recentEvents = [
    { activity: 'Reviewer role granted', actor: 'System Admin', when: '10m ago' },
    { activity: 'Reaction term list updated', actor: 'Safety Ops', when: '1h ago' },
    { activity: 'Portal access audit exported', actor: 'Compliance', when: '3h ago' }
  ];

  return (
    <div className="stack">
      <section className="card">
        <h2 className="section-title">Admin control center</h2>
        <p className="muted">
          Manage access, monitor governance activity, and maintain reference data.
        </p>
      </section>

      <section className="stats-grid">
        {adminSummary.map((item) => (
          <article key={item.label} className="card stat-card">
            <p className="muted">{item.label}</p>
            <p className="stat-value">{item.value}</p>
          </article>
        ))}
      </section>

      <section className="card">
        <h3 className="section-subtitle">Recent governance activity</h3>
        <ul className="activity-list">
          {recentEvents.map((event) => (
            <li key={event.activity} className="activity-item">
              <div>
                <p className="activity-title">{event.activity}</p>
                <p className="muted">{event.actor}</p>
              </div>
              <span className="activity-time">{event.when}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
