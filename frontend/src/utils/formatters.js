export function formatFileSize(sizeBytes = 0) {
  if (!sizeBytes) return '0 KB';
  if (sizeBytes < 1024 * 1024) return `${Math.ceil(sizeBytes / 1024)} KB`;
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '—';
}
