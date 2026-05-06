import { Link } from 'react-router-dom';
import { ArrowRight, PencilLine, UserRound } from 'lucide-react';

export default function LandingOptionCard({
  description,
  footer,
  icon: IconProp,
  label,
  onClick,
  to,
  variant = 'secondary'
}) {
  const isPrimary = variant === 'primary';
  const Icon = IconProp ?? (isPrimary ? PencilLine : UserRound);
  const className =
    'group grid min-h-[11.5rem] grid-cols-1 gap-5 rounded-2xl border border-border bg-card/90 p-6 text-card-foreground shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:grid-cols-[minmax(0,7.25rem)_1fr] sm:p-7';
  const ctaClass = [
    'mt-5 inline-flex h-12 w-full max-w-full items-center justify-center gap-4 rounded-lg px-5 text-base font-semibold transition sm:max-w-md',
    isPrimary
      ? 'bg-primary text-primary-foreground group-hover:bg-primary/90'
      : 'border border-primary/40 bg-card text-primary group-hover:bg-primary/10'
  ].join(' ');
  const cta = footer && to ? (
    <Link className={`${ctaClass} hover:no-underline`} to={to}>
      Start report
      <ArrowRight className="h-5 w-5" aria-hidden="true" />
    </Link>
  ) : (
    <span className={ctaClass}>
      {onClick ? 'Sign in' : isPrimary ? 'Start report' : 'Sign in'}
      <ArrowRight className="h-5 w-5" aria-hidden="true" />
    </span>
  );
  const content = (
    <>
      <span className="flex h-24 w-24 items-center justify-center self-center rounded-full bg-muted text-primary">
        <Icon className="h-11 w-11" aria-hidden="true" />
      </span>

      <span className="min-w-0">
        <span className="block text-2xl font-semibold tracking-tight text-foreground">{label}</span>
        <small className="mt-3 block text-base leading-6 text-muted-foreground">{description}</small>
        {cta}
        {footer ? <span className="mt-3 block">{footer}</span> : null}
      </span>
    </>
  );

  if (onClick) {
    return (
      <button className={`${className} text-left`} onClick={onClick} type="button">
        {content}
      </button>
    );
  }

  if (footer) {
    return <div className={className}>{content}</div>;
  }

  return (
    <Link className={className} to={to}>
      {content}
    </Link>
  );
}
