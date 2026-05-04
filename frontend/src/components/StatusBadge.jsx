import { getBadgeClass } from '../utils/reviewerUi.js';

export default function StatusBadge({ children, value = children, className = '' }) {
    const badgeClass = ['status-pill', getBadgeClass(value), className]
        .filter(Boolean)
        .join(' ');

    return <span className={badgeClass}>{children || '-'}</span>;
}