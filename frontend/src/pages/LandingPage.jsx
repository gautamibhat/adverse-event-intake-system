import { Navigate } from 'react-router-dom';
import { FileText, ShieldCheck, TrendingUp } from 'lucide-react';
import { useAuth } from '../auth/AuthContext.jsx';
import { getDefaultPathForUser } from '../auth/redirects.js';
import LandingOptionCard from '../components/LandingOptionCard.jsx';
import landingPageBg from '../assets/landing_page_bg.png';

export default function LandingPage() {
  const { authenticated, loading, user } = useAuth();

  if (loading) {
    return (
      <main className="flex h-screen items-center justify-center overflow-hidden bg-background p-6 text-foreground">
        <section className="rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-sm">
          <p className="text-sm text-muted-foreground">Loading...</p>
        </section>
      </main>
    );
  }

  if (authenticated) {
    return <Navigate to={getDefaultPathForUser(user)} replace />;
  }

  return (
    <main className="relative isolate h-screen overflow-hidden bg-background pb-20 pt-[5.5rem] text-foreground">
      <div className="absolute inset-0 -z-10">
        <img
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover object-center opacity-100 dark:opacity-35"
          src={landingPageBg}
        />
        <div className="absolute inset-0 bg-background/20 dark:bg-background/82" />
      </div>

      <section className="relative z-10 mx-auto flex h-[calc(100vh-10.5rem)] max-w-[78rem] flex-col px-6 sm:px-10 lg:px-0">
        <div className="grid min-h-0 flex-1 grid-rows-[auto_auto_auto] pt-14">
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_34rem]">
            <div className="max-w-2xl">
              <h1 className="text-[4rem] font-semibold leading-[1.08] tracking-tight text-foreground">
                Adverse event <br />
                intake, <span className="text-primary">simplified.</span>
              </h1>
              <p className="mt-7 max-w-xl text-[1.4rem] leading-9 text-muted-foreground">
                Submit a public adverse event report, or sign in <br className="hidden sm:block" />
                to continue as an internal user.
              </p>
            </div>

            <div className="hidden h-64 lg:block" aria-hidden="true" />
          </div>

          <div className="mt-7 grid gap-6 md:grid-cols-2">
            <LandingOptionCard
              description="Continue without creating an account."
              label="Report an adverse event"
              to="/consumer"
              variant="primary"
            />
            <LandingOptionCard
              description="For reviewers, admins, and internal users."
              label="Login as a user"
              to="/login"
            />
          </div>

          <div className="mt-7 grid gap-6 rounded-2xl border border-border bg-card/84 p-7 text-card-foreground shadow-sm backdrop-blur sm:grid-cols-3">
            <div className="flex gap-5">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-muted text-primary">
                <ShieldCheck className="h-8 w-8" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-foreground">Secure submission</h2>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Your information is encrypted and handled with the highest security standards.
                </p>
              </div>
            </div>
            <div className="flex gap-5 border-border sm:border-l sm:pl-8">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-muted text-primary">
                <FileText className="h-8 w-8" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-foreground">Save draft</h2>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Save your progress and return anytime to complete your report.
                </p>
              </div>
            </div>
            <div className="flex gap-5 border-border sm:border-l sm:pl-8">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-muted text-primary">
                <TrendingUp className="h-8 w-8" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-foreground">Track progress</h2>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Monitor your submission status and stay informed every step of the way.
                </p>
              </div>
            </div>
          </div>
        </div>

      </section>
    </main>
  );
}
