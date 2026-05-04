import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { createUser, listUsers, updateUser } from '../api/adminApi.js';
import { useAuth } from '../auth/AuthContext.jsx';
import TablePagination from '../components/TablePagination.jsx';
import { ADMIN_PAGE_TEXT } from '../constants/pageText.js';
import { ADMIN_USER_TABLE_COLUMNS } from '../constants/tableColumns.js';
import { BUTTON_LABELS, COMMON_LABELS, EMPTY_STATE_TEXT, FILTER_LABELS, PLACEHOLDER_TEXT } from '../constants/uiLabels.js';
import { queryKeys } from '../query/queryKeys.js';
import { formatDate } from '../utils/formatters.js';

const INITIAL_FORM = {
  name: '',
  email: '',
  role: 'reviewer',
  password: ''
};

const PAGE_SIZE = 10;
const INITIAL_RESET_FORM = {
  password: '',
  confirmPassword: '',
  mustChangePassword: true
};

function validatePassword(password) {
  if (password.length < 10) {
    return 'Password must be at least 10 characters long.';
  }

  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include uppercase, lowercase, and number characters.';
  }

  return '';
}

function getFiltersFromSearchParams(searchParams) {
  const status = searchParams.get('status');
  const role = searchParams.get('role');

  return {
    search: searchParams.get('search') || '',
    role: ['admin', 'reviewer'].includes(role) ? role : '',
    status: ['active', 'inactive'].includes(status) ? status : ''
  };
}

function buildSearchParamsFromFilters(filters) {
  const params = new URLSearchParams();

  if (filters.search) {
    params.set('search', filters.search);
  }

  if (filters.role) {
    params.set('role', filters.role);
  }

  if (filters.status) {
    params.set('status', filters.status);
  }

  return params;
}

function filtersAreEqual(first, second) {
  return first.search === second.search &&
    first.role === second.role &&
    first.status === second.status;
}

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [form, setForm] = useState(INITIAL_FORM);
  const [localError, setLocalError] = useState('');
  const [filters, setFilters] = useState(() => getFiltersFromSearchParams(searchParams));
  const [notice, setNotice] = useState('');
  const [page, setPage] = useState(1);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetForm, setResetForm] = useState(INITIAL_RESET_FORM);
  const [confirmAction, setConfirmAction] = useState(null);
  const {
    data: users = [],
    error: usersError,
    isFetching: usersFetching
  } = useQuery({
    queryKey: queryKeys.admin.users(),
    queryFn: listUsers
  });
  const invalidateUsers = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.users() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard() })
    ]);
  };
  const createUserMutation = useMutation({
    mutationFn: createUser,
    onSuccess: async () => {
      setForm(INITIAL_FORM);
      setNotice('User created. They must change their password on first login.');
      await invalidateUsers();
    },
    onError: (err) => {
      setLocalError(err.response?.data?.message || 'Unable to create user.');
    }
  });
  const updateUserMutation = useMutation({
    mutationFn: ({ userId, payload }) => updateUser(userId, payload),
    onSuccess: invalidateUsers
  });
  const pending = usersFetching || createUserMutation.isPending || updateUserMutation.isPending;
  const error = localError ||
    usersError?.response?.data?.message ||
    (usersError ? 'Unable to load users.' : '');

  const filteredUsers = useMemo(() => {
    const search = filters.search.trim().toLowerCase();

    return users.filter((user) => {
      if (currentUser?.id === user.id || currentUser?.email === user.email) {
        return false;
      }

      const matchesSearch = !search ||
        user.name?.toLowerCase().includes(search) ||
        user.email?.toLowerCase().includes(search);
      const matchesRole = !filters.role || user.role === filters.role;
      const matchesStatus = !filters.status ||
        (filters.status === 'active' ? user.active : !user.active);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [currentUser, filters, users]);

  const pagedUsers = filteredUsers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    const nextFilters = getFiltersFromSearchParams(searchParams);

    setFilters((current) => {
      if (filtersAreEqual(current, nextFilters)) {
        return current;
      }

      setPage(1);
      return nextFilters;
    });
  }, [searchParams]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function updateFilter(event) {
    const { name, value } = event.target;
    const nextFilters = { ...filters, [name]: value };

    setFilters(nextFilters);
    setPage(1);
    setSearchParams(buildSearchParamsFromFilters(nextFilters));
  }

  async function handleCreateUser(event) {
    event.preventDefault();
    setLocalError('');
    setNotice('');
    createUserMutation.mutate({ ...form });
  }

  async function handleUpdateUser(userId, payload, successMessage = 'User updated.') {
    setLocalError('');
    setNotice('');

    try {
      await updateUserMutation.mutateAsync({ userId, payload });
      setNotice(successMessage);
      return true;
    } catch (err) {
      setLocalError(err.response?.data?.message || 'Unable to update user.');
      return false;
    }
  }

  function openResetPassword(user) {
    setResetTarget(user);
    setResetForm(INITIAL_RESET_FORM);
    setLocalError('');
    setNotice('');
  }

  function closeResetPassword() {
    setResetTarget(null);
    setResetForm(INITIAL_RESET_FORM);
  }

  function updateResetField(event) {
    const { checked, name, type, value } = event.target;
    setResetForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value
    }));
  }

  async function handleResetPassword(event) {
    event.preventDefault();

    if (!resetTarget) {
      return;
    }

    const passwordError = validatePassword(resetForm.password);

    if (passwordError) {
      setLocalError(passwordError);
      return;
    }

    if (resetForm.password !== resetForm.confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }

    const saved = await handleUpdateUser(resetTarget.id, {
      password: resetForm.password,
      mustChangePassword: resetForm.mustChangePassword
    }, 'Password reset. User must change password on next login.');

    if (saved) {
      closeResetPassword();
    }
  }

  function openConfirmAction({ user, payload, title, message, successMessage }) {
    setConfirmAction({ user, payload, title, message, successMessage });
    setLocalError('');
    setNotice('');
  }

  function closeConfirmAction() {
    setConfirmAction(null);
  }

  async function handleConfirmAction() {
    if (!confirmAction) {
      return;
    }

    const saved = await handleUpdateUser(
      confirmAction.user.id,
      confirmAction.payload,
      confirmAction.successMessage
    );

    if (saved) {
      closeConfirmAction();
    }
  }

  return (
    <div className="stack admin-page-fill">
      <section className="card stack">
        <h2>{ADMIN_PAGE_TEXT.users.createTitle}</h2>

        {error ? <p className="error">{error}</p> : null}
        {notice ? <p className="success">{notice}</p> : null}

        <form className="admin-form" onSubmit={handleCreateUser}>
          <label className="field">
            {COMMON_LABELS.name}
            <input name="name" onChange={updateField} required value={form.name} />
          </label>

          <label className="field">
            {COMMON_LABELS.email}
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
            {COMMON_LABELS.role}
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
              {pending ? 'Saving...' : BUTTON_LABELS.createUser}
            </button>
          </div>
        </form>
      </section>

      <section className="card stack table-card">
        <div className="section-heading">
          <h2>{ADMIN_PAGE_TEXT.users.managementTitle}</h2>
          <span className="status-pill">{filteredUsers.length} users</span>
        </div>

        <div className="filter-row">
          <label className="field">
            {COMMON_LABELS.search}
            <input
              name="search"
              onChange={updateFilter}
              placeholder={PLACEHOLDER_TEXT.nameOrEmail}
              value={filters.search}
            />
          </label>
          <label className="field">
            {COMMON_LABELS.role}
            <select name="role" onChange={updateFilter} value={filters.role}>
              <option value="">{FILTER_LABELS.allRoles}</option>
              <option value="admin">Admin</option>
              <option value="reviewer">Reviewer</option>
            </select>
          </label>
          <label className="field">
            {COMMON_LABELS.status}
            <select name="status" onChange={updateFilter} value={filters.status}>
              <option value="">{FILTER_LABELS.allStatuses}</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>
        </div>

        <div className="table-wrap scroll-table">
          <table>
            <thead>
              <tr>
                <th>{ADMIN_USER_TABLE_COLUMNS.name}</th>
                <th>{ADMIN_USER_TABLE_COLUMNS.email}</th>
                <th>{ADMIN_USER_TABLE_COLUMNS.role}</th>
                <th>{ADMIN_USER_TABLE_COLUMNS.status}</th>
                <th>{ADMIN_USER_TABLE_COLUMNS.password}</th>
                <th>{ADMIN_USER_TABLE_COLUMNS.created}</th>
                <th>{ADMIN_USER_TABLE_COLUMNS.actions}</th>
              </tr>
            </thead>
            <tbody>
              {pagedUsers.map((user) => (
                <tr key={user.id}>
                  <td>
                    <input
                      aria-label="User name"
                      onBlur={(event) =>
                        event.target.value !== user.name
                          ? handleUpdateUser(user.id, { name: event.target.value })
                          : null
                      }
                      defaultValue={user.name}
                    />
                  </td>
                  <td>{user.email}</td>
                  <td>
                    <select
                      aria-label="User role"
                      onChange={(event) =>
                        openConfirmAction({
                          user,
                          payload: { role: event.target.value },
                          title: 'Change role',
                          message: `Change ${user.email} to ${event.target.value}?`,
                          successMessage: 'User role updated.'
                        })
                      }
                      value={user.role}
                    >
                      <option value="reviewer">Reviewer</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td>{user.active ? 'Active' : 'Inactive'}</td>
                  <td>{user.mustChangePassword ? 'Change required' : 'Set'}</td>
                  <td>{formatDate(user.createdAt)}</td>
                  <td>
                    <div className="row-actions">
                      <button
                        disabled={pending}
                        onClick={() =>
                          openConfirmAction({
                            user,
                            payload: { active: !user.active },
                            title: user.active ? 'Deactivate user' : 'Reactivate user',
                            message: user.active
                              ? `Deactivate ${user.email}? They will not be able to log in.`
                              : `Reactivate ${user.email}?`,
                            successMessage: user.active ? 'User deactivated.' : 'User reactivated.'
                          })
                        }
                        type="button"
                      >
                        {user.active ? 'Deactivate' : 'Reactivate'}
                      </button>
                      <button disabled={pending} onClick={() => openResetPassword(user)} type="button">
                        {BUTTON_LABELS.resetPassword}
                      </button>
                      <button
                        disabled={pending || user.mustChangePassword}
                        onClick={() =>
                          openConfirmAction({
                            user,
                            payload: { mustChangePassword: true },
                            title: 'Force password change',
                            message: `Force ${user.email} to change password on next login?`,
                            successMessage: 'Password change requirement set.'
                          })
                        }
                        type="button"
                      >
                        Force change
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {pagedUsers.length ? null : (
                <tr>
                  <td colSpan="7">{EMPTY_STATE_TEXT.users}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <TablePagination
          onPageChange={setPage}
          page={page}
          pageSize={PAGE_SIZE}
          totalItems={filteredUsers.length}
        />
      </section>

      {resetTarget ? (
        <div className="modal-backdrop" role="presentation">
          <section className="card modal-card" role="dialog" aria-modal="true" aria-labelledby="reset-password-title">
            <form className="stack" onSubmit={handleResetPassword}>
              <div>
                <h2 id="reset-password-title">Reset password</h2>
                <p className="helper">
                  {resetTarget.name} · {resetTarget.email}
                </p>
              </div>

              {error ? <p className="error">{error}</p> : null}

              <label className="field">
                Temporary password
                <input
                  autoComplete="new-password"
                  name="password"
                  onChange={updateResetField}
                  required
                  type="password"
                  value={resetForm.password}
                />
              </label>

              <label className="field">
                Confirm temporary password
                <input
                  autoComplete="new-password"
                  name="confirmPassword"
                  onChange={updateResetField}
                  required
                  type="password"
                  value={resetForm.confirmPassword}
                />
              </label>

              <label className="checkbox-field">
                <input
                  checked={resetForm.mustChangePassword}
                  name="mustChangePassword"
                  onChange={updateResetField}
                  type="checkbox"
                />
                User must change password on next login
              </label>

              <p className="helper">
                Password must be at least 10 characters and include uppercase, lowercase, and a number.
              </p>

              <div className="actions">
                <button disabled={pending} type="button" onClick={closeResetPassword}>
                  {BUTTON_LABELS.cancel}
                </button>
                <button disabled={pending} type="submit">
                  {pending ? 'Saving...' : BUTTON_LABELS.resetPassword}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}

      {confirmAction ? (
        <div className="modal-backdrop" role="presentation">
          <section className="card modal-card" role="dialog" aria-modal="true" aria-labelledby="confirm-action-title">
            <div className="stack">
              <div>
                <h2 id="confirm-action-title">{confirmAction.title}</h2>
                <p className="helper">{confirmAction.message}</p>
              </div>

              {error ? <p className="error">{error}</p> : null}

              <div className="actions">
                <button disabled={pending} type="button" onClick={closeConfirmAction}>
                  {BUTTON_LABELS.cancel}
                </button>
                <button disabled={pending} type="button" onClick={handleConfirmAction}>
                  {pending ? 'Saving...' : BUTTON_LABELS.confirm}
                </button>
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
