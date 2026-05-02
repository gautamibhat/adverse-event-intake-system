import { useEffect, useState } from 'react';
import { createUser, listUsers } from '../api/adminApi.js';

const INITIAL_FORM = {
  name: '',
  email: '',
  role: 'reviewer',
  password: ''
};

export default function AdminHomePage() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function loadUsers() {
    setPending(true);
    setError('');

    try {
      setUsers(await listUsers());
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load users.');
    } finally {
      setPending(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleCreateUser(event) {
    event.preventDefault();
    setPending(true);
    setError('');

    try {
      await createUser(form);
      setForm(INITIAL_FORM);
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to create user.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="stack">
      <section className="card stack">
        <h2>User management</h2>

        {error ? <p className="error">{error}</p> : null}

        <form className="admin-form" onSubmit={handleCreateUser}>
          <label className="field">
            Name
            <input name="name" onChange={updateField} required value={form.name} />
          </label>

          <label className="field">
            Email
            <input
              autoComplete="email"
              name="email"
              onChange={updateField}
              required
              type="email"
              value={form.email}
            />
          </label>

          <label className="field">
            Role
            <select name="role" onChange={updateField} required value={form.role}>
              <option value="reviewer">Reviewer</option>
              <option value="admin">Admin</option>
            </select>
          </label>

          <label className="field">
            Temporary password
            <input
              autoComplete="new-password"
              name="password"
              onChange={updateField}
              required
              type="password"
              value={form.password}
            />
          </label>

          <div className="actions">
            <button disabled={pending} type="submit">
              {pending ? 'Saving...' : 'Create user'}
            </button>
          </div>
        </form>
      </section>

      <section className="card stack">
        <h2>Internal users</h2>

        {pending && users.length === 0 ? <p>Loading users...</p> : null}

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>{user.role}</td>
                  <td>{user.active ? 'Active' : 'Inactive'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
