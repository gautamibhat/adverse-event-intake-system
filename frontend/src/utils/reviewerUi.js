export const REVIEWER_CASE_PAGE_SIZE = 10;

export const REVIEWER_STATUS_OPTIONS = [
  'Submitted',
  'Minimum valid',
  'Ready for safety review',
  'Ready for reg mapping'
];

export const REVIEWER_QUICK_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'needs_triage', label: 'Needs Triage' },
  { value: 'minimum_valid', label: 'Minimum Valid' },
  { value: 'ready_for_safety_review', label: 'Ready for Safety Review' },
  { value: 'follow_up_pending', label: 'Follow-Up Pending' }
];

export function getCompletionLabel(completeness = {}) {
  if (completeness.regMappingReady) return 'Consent complete';
  if (completeness.reviewReady) return 'Review ready';
  if (completeness.minValid) return 'Minimum valid';

  return 'Needs triage';
}

export function getStatusBadgeClass(value = '') {
  const normalized = String(value).toLowerCase();

  if (
    normalized.includes('high') ||
    normalized.includes('open') ||
    normalized.includes('triage')
  ) {
    return 'warning';
  }

  if (
    normalized.includes('ready') ||
    normalized.includes('complete') ||
    normalized.includes('closed')
  ) {
    return 'success';
  }

  return '';
}

export function joinOrFallback(values, fallback = '-') {
  const filteredValues = values.filter(Boolean);

  return filteredValues.length ? filteredValues.join(' ') : fallback;
}