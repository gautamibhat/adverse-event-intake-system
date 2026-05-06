const TRUTHY_REQUIRED_STRINGS = new Set(['true', '1', 'yes', 'y']);

function stringMeansRequired(value) {
  return typeof value === 'string' && TRUTHY_REQUIRED_STRINGS.has(value.trim().toLowerCase());
}

export function isConfigFieldMarkedRequired(field) {
  if (!field) {
    return false;
  }
  return (
    field.required === true ||
    field.required === 1 ||
    field.requiredOverride === true ||
    field.requiredOverride === 1 ||
    stringMeansRequired(field.required) ||
    stringMeansRequired(field.requiredOverride)
  );
}

export function isIntakeFieldRequired(field) {
  if (!field || field.enabled === false) {
    return false;
  }
  return isConfigFieldMarkedRequired(field);
}
