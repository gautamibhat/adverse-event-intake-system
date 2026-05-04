import { getStatusBadgeClass } from '../utils/reviewerUi.js';

const badgeStyles = {
  success: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  warning: 'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  default: 'border-border bg-muted text-muted-foreground'
};

export default function StatusBadge({ children, value = children, className = '' }) {
  const badgeStyle = badgeStyles[getStatusBadgeClass(value)] || badgeStyles.default;

  return (
    <span
      className={['inline-flex rounded-full border px-2.5 py-1 text-xs font-medium', badgeStyle, className]
        .filter(Boolean)
        .join(' ')}
    >
      {children || '-'}
    </span>
  );
}
