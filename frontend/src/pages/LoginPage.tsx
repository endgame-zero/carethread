import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../api/auth.api';
import { useAuth } from '../auth/AuthContext';
import { Brand, BrandMark } from '../components/ui/Brand';
import { GoogleIcon } from '../components/ui/Icons';
import { Spinner } from '../components/ui/Spinner';
import { getErrorMessage } from '../lib/api';
import { roleHome } from '../components/ProtectedRoute';

const DEMO_ACCOUNTS = [
  { label: 'Super Admin', email: 'superadmin@hospital.io', hint: 'Whole platform' },
  { label: 'Hospital Admin', email: 'admin@stmarys.io', hint: "St. Mary’s" },
  { label: 'Doctor', email: 'alan.grant@stmarys.io', hint: 'Physician view' },
  { label: 'Patient', email: 'john.hammond@example.com', hint: 'Patient view' },
];

export function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    params.get('error') === 'google_account_not_found'
      ? 'We don’t have an account for that Google email. Ask your admin to invite you.'
      : null,
  );

  if (user) {
    navigate(roleHome(user.role), { replace: true });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const signedIn = await login(email.trim(), password);
      navigate(roleHome(signedIn.role), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'That email or password didn’t work.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-brand-field">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.35) 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -left-24 top-24 h-72 w-72 animate-drift rounded-full bg-accent-400/20 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-16 bottom-10 h-80 w-80 animate-drift rounded-full bg-primary-300/25 blur-3xl"
        style={{ animationDelay: '1.5s' }}
        aria-hidden
      />

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-6 py-12 lg:px-10">
        <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="animate-fade-in text-white">
            <Brand inverted />
            <div className="mt-14 max-w-xl">
              <BrandMark size="lg" />
              <h1 className="mt-8 font-display text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
                CareThread
              </h1>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-primary-100/90">
                Hospital ops that keep every facility’s data sealed off — and
                keep care moving after the visit ends.
              </p>
            </div>
            <p className="mt-16 text-xs font-medium text-white/45">
              © {new Date().getFullYear()} CareThread
            </p>
          </div>

          <div className="animate-slide-up rounded-2xl border border-white/15 bg-white/95 p-7 shadow-soft backdrop-blur sm:p-8">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink-950">
              Welcome back
            </h2>
            <p className="mt-1.5 text-sm text-ink-500">
              Sign in with your hospital email, or use Google if you’re set up.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="label" htmlFor="email">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="input"
                  placeholder="you@hospital.io"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <label className="label" htmlFor="password">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  className="input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <button
                type="submit"
                className="btn-primary w-full"
                disabled={submitting}
              >
                {submitting && <Spinner className="h-4 w-4" />}
                Sign in
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-ink-200" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-400">
                or
              </span>
              <div className="h-px flex-1 bg-ink-200" />
            </div>

            <a href={authApi.googleUrl()} className="btn-secondary w-full">
              <GoogleIcon />
              Continue with Google
            </a>

            <div className="mt-6 border-t border-ink-100 pt-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                Try a demo ·{' '}
                <span className="font-mono normal-case tracking-normal text-ink-700">
                  Password123!
                </span>
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword('Password123!');
                    }}
                    className="cursor-pointer rounded-lg border border-ink-200 bg-primary-50/40 px-3 py-2.5 text-left transition hover:border-primary-400 hover:bg-primary-50"
                  >
                    <span className="block text-xs font-bold text-ink-800">
                      {acc.label}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-ink-400">
                      {acc.hint}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
