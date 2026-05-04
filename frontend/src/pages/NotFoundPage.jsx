import { Link } from 'react-router-dom';
import { ArrowLeft, FileQuestion, Home } from 'lucide-react';
import { useAuth } from '../auth/AuthContext.jsx';
import { getDefaultPathForUser } from '../auth/redirects.js';

export default function NotFoundPage() {
  const { authenticated, user } = useAuth();
  const homePath = authenticated ? getDefaultPathForUser(user) : '/';

  return (
    <main className="flex h-full min-h-0 w-full min-w-0 items-center justify-center overflow-y-auto bg-background px-4 py-6 text-foreground sm:px-6 lg:px-8">
      <section className="w-full max-w-3xl rounded-2xl border border-border bg-card p-8 text-card-foreground shadow-sm sm:p-10">
        <div className="mx-auto flex max-w-xl flex-col items-center text-center">
          <span className="inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-primary/10 text-primary" aria-hidden="true">
            <FileQuestion className="h-10 w-10" />
          </span>
          <span className="mt-4 rounded-full border border-border/70 bg-muted px-3 py-1 text-xs font-medium tracking-wide text-muted-foreground/90">
            Error 404
          </span>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">Page not found</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">
            The page you&apos;re looking for doesn&apos;t exist, may have been moved, or the URL may be incorrect.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              to={homePath}
            >
              <Home className="h-4 w-4" />
              Go to home
            </Link>
            <button
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              onClick={() => window.history.back()}
              type="button"
            >
              <ArrowLeft className="h-4 w-4" />
              Go back
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
