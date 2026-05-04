import { Link } from 'react-router-dom';

export default function UnauthorizedPage() {
  return (
    <main className="flex h-full min-h-0 w-full min-w-0 items-center justify-center overflow-y-auto bg-background p-6 text-foreground">
      <section className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-sm">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Unauthorized</h1>
        <p className="text-sm text-muted-foreground">You do not have access to that area.</p>
        <Link
          className="inline-flex h-10 w-fit items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          to="/consumer"
        >
          Go to public report
        </Link>
      </section>
    </main>
  );
}
