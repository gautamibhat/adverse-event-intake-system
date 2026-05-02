import { Link } from 'react-router-dom';

export default function UnauthorizedPage() {
  return (
    <main className="page">
      <section className="card stack">
        <h1>Unauthorized</h1>
        <p>You do not have access to that area.</p>
        <Link to="/consumer">Go to public report</Link>
      </section>
    </main>
  );
}
