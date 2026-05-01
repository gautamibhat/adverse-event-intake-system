import { useEffect, useId, useRef } from 'react';
import { useTheme } from '../theme/ThemeContext.jsx';

const OPTIONS = [
  {
    value: 'light',
    label: 'Light mode',
    description:
      'Lavender-tinted light theme: soft violet surfaces with dark text.'
  },
  {
    value: 'dark',
    label: 'Dark mode',
    description:
      'Dark background with light text — easier on the eyes in low light and on OLED displays.'
  },
  {
    value: 'system',
    label: 'System default (auto)',
    description:
      'Follows your device: classic mint/teal light look when your system is light, dark theme when your system is dark.'
  }
];

export default function SettingsPanel({ open, onClose, anchorRef }) {
  const panelRef = useRef(null);
  const titleId = useId();
  const { preference, setPreference } = useTheme();

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event) {
      const el = panelRef.current;
      const anchor = anchorRef?.current;
      if (el?.contains(event.target)) return;
      if (anchor?.contains(event.target)) return;
      onClose();
    }

    function handleKey(event) {
      if (event.key === 'Escape') onClose();
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose, anchorRef]);

  if (!open) return null;

  return (
    <div
      ref={panelRef}
      className="settings-panel"
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
    >
      <h2 id={titleId} className="settings-panel-title">
        Settings
      </h2>

      <section className="settings-section" aria-label="Appearance">
        <h3 className="settings-section-heading">Appearance</h3>
        <p className="settings-section-hint">
          Light mode uses the lavender palette. System default uses the original mint style when your OS is in light mode.
        </p>

        <ul className="settings-theme-list">
          {OPTIONS.map((opt) => (
            <li key={opt.value}>
              <label className="settings-theme-option">
                <input
                  type="radio"
                  name="ae-assist-appearance"
                  value={opt.value}
                  checked={preference === opt.value}
                  onChange={() => setPreference(opt.value)}
                />
                <span className="settings-theme-copy">
                  <span className="settings-theme-label">{opt.label}</span>
                  <span className="settings-theme-desc">{opt.description}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
