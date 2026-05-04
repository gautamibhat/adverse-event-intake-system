import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { getSettings, updateSettings } from '../api/adminApi.js';
import { ADMIN_PAGE_TEXT } from '../constants/pageText.js';
import { BUTTON_LABELS, PLACEHOLDER_TEXT } from '../constants/uiLabels.js';
import { queryKeys } from '../query/queryKeys.js';

const EMPTY_FORM = {
  session: {
    sessionTimeoutMinutes: 5,
    rememberedSessionDays: 7,
    autoSignOutEnabled: true
  },
  passwordPolicy: {
    minimumLength: 10,
    requiresUppercase: true,
    requiresLowercase: true,
    requiresNumber: true,
    requiresSpecialCharacter: false,
    mustChangePasswordOnFirstLogin: true
  },
  draft: {
    expiryDays: '',
    tokenRequired: true,
    guestCanEditSubmittedCases: false
  }
};

function toForm(settings) {
  if (!settings) {
    return EMPTY_FORM;
  }

  return {
    session: {
      sessionTimeoutMinutes: settings.session?.sessionTimeoutMinutes ?? 5,
      rememberedSessionDays: settings.session?.rememberedSessionDays ?? 7,
      autoSignOutEnabled: settings.session?.autoSignOutEnabled ?? true
    },
    passwordPolicy: {
      minimumLength: settings.passwordPolicy?.minimumLength ?? 10,
      requiresUppercase: settings.passwordPolicy?.requiresUppercase ?? true,
      requiresLowercase: settings.passwordPolicy?.requiresLowercase ?? true,
      requiresNumber: settings.passwordPolicy?.requiresNumber ?? true,
      requiresSpecialCharacter: settings.passwordPolicy?.requiresSpecialCharacter ?? false,
      mustChangePasswordOnFirstLogin:
        settings.passwordPolicy?.mustChangePasswordOnFirstLogin ?? true
    },
    draft: {
      expiryDays: settings.draft?.expiryDays ?? '',
      tokenRequired: settings.draft?.tokenRequired ?? true,
      guestCanEditSubmittedCases: settings.draft?.guestCanEditSubmittedCases ?? false
    }
  };
}

function statusLabel(configured) {
  return configured ? 'Configured' : 'Needs attention';
}

function ToggleField({ checked, className = '', disabled = false, label, name, onChange }) {
  return (
    <label className={['checkbox-field min-h-10 rounded-lg border border-border bg-background px-3 py-2', className].filter(Boolean).join(' ')}>
      <input
        checked={checked}
        disabled={disabled}
        name={name}
        onChange={onChange}
        type="checkbox"
      />
      {label}
    </label>
  );
}

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY_FORM);
  const [editing, setEditing] = useState(false);
  const [localError, setLocalError] = useState('');
  const [notice, setNotice] = useState('');
  const {
    data: settings,
    error: settingsError,
    isFetching: settingsFetching
  } = useQuery({
    queryKey: queryKeys.admin.settings(),
    queryFn: getSettings
  });
  const updateSettingsMutation = useMutation({
    mutationFn: updateSettings,
    onSuccess: async (updated) => {
      queryClient.setQueryData(queryKeys.admin.settings(), updated);
      setForm(toForm(updated));
      setEditing(false);
      setNotice('Settings saved.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.settings() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard() })
      ]);
    },
    onError: (err) => {
      setLocalError(err.response?.data?.message || 'Unable to save settings.');
    }
  });
  const pending = settingsFetching || updateSettingsMutation.isPending;
  const error = localError ||
    settingsError?.response?.data?.message ||
    (settingsError ? 'Unable to load settings.' : '');

  useEffect(() => {
    if (settings && !editing) {
      setForm(toForm(settings));
    }
  }, [editing, settings]);

  function updateNumber(section, field) {
    return (event) => {
      const value = event.target.value;
      setForm((current) => ({
        ...current,
        [section]: {
          ...current[section],
          [field]: value === '' ? '' : Number(value)
        }
      }));
    };
  }

  function updateToggle(section, field) {
    return (event) => {
      setForm((current) => ({
        ...current,
        [section]: {
          ...current[section],
          [field]: event.target.checked
        }
      }));
    };
  }

  function validateForm() {
    if (form.session.sessionTimeoutMinutes < 5 || form.session.sessionTimeoutMinutes > 1440) {
      return 'Session timeout must be between 5 minutes and 1 day.';
    }

    if (form.session.rememberedSessionDays < 1 || form.session.rememberedSessionDays > 30) {
      return 'Remembered session duration must be between 1 and 30 days.';
    }

    if (form.passwordPolicy.minimumLength < 10 || form.passwordPolicy.minimumLength > 128) {
      return 'Minimum password length must be between 10 and 128 characters.';
    }

    if (form.draft.expiryDays !== '' && (form.draft.expiryDays < 1 || form.draft.expiryDays > 365)) {
      return 'Draft expiry must be blank or between 1 and 365 days.';
    }

    return '';
  }

  async function handleSave(event) {
    event.preventDefault();
    const validationError = validateForm();

    if (validationError) {
      setLocalError(validationError);
      return;
    }

    setLocalError('');
    setNotice('');

    updateSettingsMutation.mutate({
      session: form.session,
      passwordPolicy: form.passwordPolicy,
      draft: {
        expiryDays: form.draft.expiryDays === '' ? null : form.draft.expiryDays,
        tokenRequired: true,
        guestCanEditSubmittedCases: false
      }
    });
  }

  function handleCancel() {
    setForm(toForm(settings));
    setEditing(false);
    setLocalError('');
  }

  const draftExpiryConfigured = Boolean(form.draft.expiryDays);

  return (
    <form className="flex h-full min-h-0 flex-col gap-4 overflow-auto pr-1" onSubmit={handleSave}>
      <section className="card flex shrink-0 flex-col gap-3 p-4">
        <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">{ADMIN_PAGE_TEXT.settings.title}</h2>
            <p className="helper mt-1">
              {ADMIN_PAGE_TEXT.settings.description}
            </p>
          </div>
          <div className="actions">
            {editing ? (
              <>
                <button disabled={pending} onClick={handleCancel} type="button">
                  {BUTTON_LABELS.cancel}
                </button>
                <button disabled={pending} type="submit">
                  {pending ? 'Saving...' : BUTTON_LABELS.saveSettings}
                </button>
              </>
            ) : (
              <button onClick={() => setEditing(true)} type="button">
                {BUTTON_LABELS.editSettings}
              </button>
            )}
          </div>
        </div>
        {error ? <p className="error">{error}</p> : null}
        {notice ? <p className="success">{notice}</p> : null}
      </section>

      <section className="card flex shrink-0 flex-col gap-4 p-4">
        <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="text-lg font-semibold tracking-tight">Security & Session</h3>
            <p className="helper mt-1">Controls how long internal admin and reviewer sessions remain active.</p>
          </div>
          <span className="status-pill">Configured</span>
        </div>

        <div className="grid items-end gap-3 md:grid-cols-3">
          <label className="field">
            Session timeout
            <input
              disabled={!editing}
              min="5"
              max="1440"
              onChange={updateNumber('session', 'sessionTimeoutMinutes')}
              type="number"
              value={form.session.sessionTimeoutMinutes}
            />
            <span className="helper">Minutes before an internal session expires.</span>
          </label>
          <label className="field">
            Remembered session duration
            <input
              disabled={!editing}
              min="1"
              max="30"
              onChange={updateNumber('session', 'rememberedSessionDays')}
              type="number"
              value={form.session.rememberedSessionDays}
            />
            <span className="helper">Days before the user must sign in again.</span>
          </label>
          <ToggleField
            className="mb-6"
            checked={form.session.autoSignOutEnabled}
            disabled={!editing}
            label="Auto sign-out enabled"
            name="autoSignOutEnabled"
            onChange={updateToggle('session', 'autoSignOutEnabled')}
          />
        </div>
      </section>

      <section className="card flex shrink-0 flex-col gap-4 p-4">
        <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="text-lg font-semibold tracking-tight">Password Policy</h3>
            <p className="helper mt-1">Rules used when admins create users or reset temporary passwords.</p>
          </div>
          <span className="status-pill">Configured</span>
        </div>

        <div className="grid items-end gap-3 md:grid-cols-3">
          <label className="field">
            Minimum password length
            <input
              disabled={!editing}
              min="10"
              max="128"
              onChange={updateNumber('passwordPolicy', 'minimumLength')}
              type="number"
              value={form.passwordPolicy.minimumLength}
            />
          </label>
          <ToggleField
            checked={form.passwordPolicy.requiresUppercase}
            disabled={!editing}
            label="Require uppercase letter"
            name="requiresUppercase"
            onChange={updateToggle('passwordPolicy', 'requiresUppercase')}
          />
          <ToggleField
            checked={form.passwordPolicy.requiresLowercase}
            disabled={!editing}
            label="Require lowercase letter"
            name="requiresLowercase"
            onChange={updateToggle('passwordPolicy', 'requiresLowercase')}
          />
          <ToggleField
            checked={form.passwordPolicy.requiresNumber}
            disabled={!editing}
            label="Require number"
            name="requiresNumber"
            onChange={updateToggle('passwordPolicy', 'requiresNumber')}
          />
          <ToggleField
            checked={form.passwordPolicy.requiresSpecialCharacter}
            disabled={!editing}
            label="Require special character"
            name="requiresSpecialCharacter"
            onChange={updateToggle('passwordPolicy', 'requiresSpecialCharacter')}
          />
          <ToggleField
            checked={form.passwordPolicy.mustChangePasswordOnFirstLogin}
            disabled={!editing}
            label="Require password change on first login"
            name="mustChangePasswordOnFirstLogin"
            onChange={updateToggle('passwordPolicy', 'mustChangePasswordOnFirstLogin')}
          />
        </div>
      </section>

      <section className="card flex shrink-0 flex-col gap-4 p-4">
        <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="text-lg font-semibold tracking-tight">Draft Settings</h3>
            <p className="helper mt-1">Controls for guest report drafts and submitted report editing.</p>
          </div>
          <span className={`status-pill ${draftExpiryConfigured ? '' : 'warning'}`}>
            {statusLabel(draftExpiryConfigured)}
          </span>
        </div>

        <div className="grid items-end gap-3 md:grid-cols-3">
          <label className="field">
            Draft expiry
            <input
              disabled={!editing}
              min="1"
              max="365"
              onChange={updateNumber('draft', 'expiryDays')}
              placeholder={PLACEHOLDER_TEXT.notConfigured}
              type="number"
              value={form.draft.expiryDays}
            />
            <span className="helper">Days a saved guest draft remains editable. Leave blank for no expiry.</span>
          </label>
          <ToggleField
            checked={form.draft.tokenRequired}
            disabled
            label="Draft token required (locked)"
            name="draftTokenRequired"
            onChange={() => {}}
          />
          <div className="rounded-lg border border-border bg-background px-3 py-2">
            <div>
              <strong>Submitted cases editable by guest</strong>
              <p className="helper">Submitted cases cannot be edited through the guest draft flow.</p>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="status-pill">Configured</span>
              <span>No</span>
            </div>
          </div>
        </div>
      </section>
    </form>
  );
}
