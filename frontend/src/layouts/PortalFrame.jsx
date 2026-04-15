import { Link, Outlet } from 'react-router-dom';

export default function PortalFrame({ title }) {
  return (
    <div className="page">
      <header className="header">
        <h1>{title}</h1>
        <nav>
          <Link to="/consumer">Consumer</Link>
          <Link to="/reviewer">Reviewer</Link>
          <Link to="/admin">Admin</Link>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
