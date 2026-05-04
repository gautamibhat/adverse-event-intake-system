import { Link } from 'react-router-dom';

function MetricCard({ card }) {
  const className = 'rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-sm transition hover:-translate-y-0.5 hover:shadow-md';
  const content = (
    <>
      <p className="text-sm text-muted-foreground">{card.label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
        {card.value ?? 0}
      </p>
    </>
  );

  if (card.to) {
    return (
      <Link key={card.label} to={card.to} className={className}>
        {content}
      </Link>
    );
  }

  return <div className={className}>{content}</div>;
}

export default function MetricGrid({ cards = [], columnsClass = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 text-center' }) {
  return (
    <div className={`grid gap-4 ${columnsClass}`}>
      {cards.map((card) => (
        <MetricCard card={card} key={card.label} />
      ))}
    </div>
  );
}
