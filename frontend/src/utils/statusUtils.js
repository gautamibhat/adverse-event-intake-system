import { FALLBACK_CASE_STATUS_LABELS } from '../constants/statusText.js';

export function getStatusLabel(status, backendStatusMap) {
  if (!status) {
    return '';
  }

  return backendStatusMap?.[status] ||
    FALLBACK_CASE_STATUS_LABELS[status] ||
    status;
}
