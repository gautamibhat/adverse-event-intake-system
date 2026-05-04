export default function PageCard({
  action,
  children,
  className = '',
  description,
  error,
  status,
  title
}) {
  const isTableCard = className.includes('table-card');

  return (
    <section
      className={`flex min-h-0 flex-col rounded-2xl border border-border bg-card text-card-foreground shadow-sm ${className}`}
    >
      {(title || description || action || status) ? (
        <div className="flex shrink-0 flex-col gap-4 border-b border-border p-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            {title ? <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2> : null}
            {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
          </div>
          {action || (status ? (
            <span className="inline-flex h-9 items-center rounded-lg border border-border bg-muted px-3 text-sm font-medium text-muted-foreground">
              {status}
            </span>
          ) : null)}
        </div>
      ) : null}
      {error ? (
        <div className="shrink-0 border-b border-border bg-red-500/10 px-5 py-3 text-sm text-red-600 dark:text-red-300">
          {error}
        </div>
      ) : null}
      <div className={isTableCard ? 'flex min-h-0 flex-1 flex-col' : 'p-5'}>
        {children}
      </div>
    </section>
  );
}
