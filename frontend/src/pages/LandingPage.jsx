import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { FileText, ShieldCheck, TrendingUp, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { retrieveDraft } from '../api/caseApi.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { getDefaultPathForUser } from '../auth/redirects.js';
import LandingOptionCard from '../components/LandingOptionCard.jsx';
import LoginForm from '../components/LoginForm.jsx';
import landingPageBg from '../assets/landing_page_bg.png';

export default function LandingPage() {
  const { authenticated, dismissAuthMessage, loading, message, user } = useAuth();
  const navigate = useNavigate();
  const [loginOpen, setLoginOpen] = useState(false);
  const [draftOpen, setDraftOpen] = useState(false);
  const [draftForm, setDraftForm] = useState({ caseId: '', draftToken: '' });
  const [draftError, setDraftError] = useState('');
  const retrieveDraftMutation = useMutation({
    mutationFn: ({ caseId, draftToken }) => retrieveDraft(caseId, draftToken)
  });

  if (loading) {
    return (
      <main className="flex h-full min-h-0 w-full min-w-0 items-center justify-center overflow-y-auto bg-background p-6 text-foreground">
        <section className="rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-sm">
          <p className="text-sm text-muted-foreground">Loading...</p>
        </section>
      </main>
    );
  }

  if (authenticated) {
    return <Navigate to={getDefaultPathForUser(user)} replace />;
  }

  async function handleRetrieveDraft(event) {
    event.preventDefault();
    setDraftError('');

    try {
      const draft = await retrieveDraftMutation.mutateAsync({
        caseId: draftForm.caseId.trim(),
        draftToken: draftForm.draftToken.trim()
      });

      navigate('/consumer', {
        state: {
          draft,
          draftToken: draftForm.draftToken.trim()
        }
      });
    } catch (err) {
      setDraftError(err.response?.data?.message || 'Unable to retrieve draft.');
    }
  }

  return (
    <main className="relative isolate flex h-full min-h-0 w-full min-w-0 flex-col overflow-y-auto bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <img
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover object-center opacity-100 dark:opacity-35"
          src={landingPageBg}
        />
        <div className="absolute inset-0 bg-background/20 dark:bg-background/82" />
      </div>

      <section className="relative z-10 mx-auto flex h-full min-h-0 w-full max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid min-h-0 flex-1 gap-6">
          {message ? (
            <div
              className="flex w-full flex-col gap-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
              role="alert"
            >
              <p className="min-w-0 font-medium">{message}</p>
              <button
                className="h-9 shrink-0 self-start border border-border bg-card px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground sm:self-auto"
                onClick={() => dismissAuthMessage()}
                type="button"
              >
                Dismiss
              </button>
            </div>
          ) : null}
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2">
            <div className="max-w-2xl">
              <h1 className="text-4xl font-semibold leading-tight tracking-tight text-foreground sm:text-5xl lg:text-[4rem] lg:leading-[1.08]">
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

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <LandingOptionCard
              description="Continue without creating an account."
              footer={
                <span className="text-sm text-muted-foreground">
                  Already have a draft?{' '}
                  <button
                    className="p-0 text-sm font-medium text-primary hover:underline"
                    onClick={(event) => {
                      event.preventDefault();
                      setDraftOpen(true);
                      setDraftError('');
                    }}
                    type="button"
                  >
                    Continue saved draft
                  </button>
                </span>
              }
              label="Report an adverse event"
              to="/consumer"
              variant="primary"
            />
            <LandingOptionCard
              description="For reviewers, admins, and internal users."
              icon={UserRound}
              label="Login as a user"
              onClick={() => setLoginOpen(true)}
              variant="primary"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-border bg-card/84 p-6 text-card-foreground shadow-sm backdrop-blur sm:grid-cols-2 sm:p-7 lg:grid-cols-3">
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
            <div className="flex gap-5">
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
            <div className="flex gap-5">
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

      {loginOpen ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm">
          <section className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-lg">
            <div className="mb-4 flex justify-end">
              <button
                className="h-9 border border-border px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                onClick={() => setLoginOpen(false)}
                type="button"
              >
                Close
              </button>
            </div>
            <LoginForm
              suppressSessionMessage
              onSuccess={(_session, nextPath) => navigate(nextPath, { replace: true })}
            />
          </section>
        </div>
      ) : null}

      {draftOpen ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm">
          <section className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-lg">
            <form className="flex flex-col gap-4" onSubmit={handleRetrieveDraft}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight">Continue saved draft</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Enter your case ID and draft token.
                  </p>
                </div>
                <button
                  className="h-9 border border-border px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                  onClick={() => setDraftOpen(false)}
                  type="button"
                >
                  Close
                </button>
              </div>
              {draftError ? <p className="error">{draftError}</p> : null}
              <label className="field">
                Case ID
                <input
                  onChange={(event) => setDraftForm((current) => ({ ...current, caseId: event.target.value }))}
                  required
                  value={draftForm.caseId}
                />
              </label>
              <label className="field">
                Draft token
                <input
                  onChange={(event) => setDraftForm((current) => ({ ...current, draftToken: event.target.value }))}
                  required
                  value={draftForm.draftToken}
                />
              </label>
              <button
                className="inline-flex h-10 w-fit items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                disabled={retrieveDraftMutation.isPending}
                type="submit"
              >
                {retrieveDraftMutation.isPending ? 'Retrieving...' : 'Retrieve draft'}
              </button>
            </form>
          </section>
        </div>
      ) : null}
    </main>
  );
}
