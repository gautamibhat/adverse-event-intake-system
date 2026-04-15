export default function FormField({ label, helperText, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {helperText ? <span className="helper">{helperText}</span> : null}
    </label>
  );
}
