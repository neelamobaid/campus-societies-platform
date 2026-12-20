import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Login() {
  const { user, loading: authLoading, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && user) {
      navigate('/', { replace: true });
    }
  }, [authLoading, user, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(trimmedEmail, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not log in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        {/* Left Bento Info Tile (CSP Berry) */}
        <section className="flex flex-col justify-between rounded-[28px] bg-[#9E1B55] p-6 text-white sm:p-8 md:col-span-5">
          <div>
            <div className="mb-3 flex items-center gap-1.5" aria-hidden="true">
              <span className="h-3 w-3 rounded-full bg-[#FFD426]" />
              <span className="h-3 w-3 rounded-full bg-[#6EC955]" />
              <span className="h-3 w-3 rounded-full bg-[#5CB3F2]" />
              <span className="h-3 w-3 rounded-full bg-[#F7963B]" />
              <span className="ml-1.5 text-xs font-bold uppercase tracking-wider text-white/85">
                Welcome back
              </span>
            </div>

            <h1 className="font-display text-3xl font-extrabold leading-[1.08] text-[#FFD426] sm:text-4xl">
              Check seats.
              <br />
              Register in one tap.
            </h1>

            <p className="mt-3 text-sm font-medium leading-relaxed text-white/90">
              See live seat counts, upcoming deadlines, and instant registration
              status without chasing society stories.
            </p>
          </div>

          {/* R3 visual status legend */}
          <div className="mt-6 flex flex-wrap gap-2">
            <span className="rounded-full bg-[#6EC955] px-3 py-1 text-xs font-extrabold text-[#111111]">
              ✓ Confirmed
            </span>
            <span className="rounded-full bg-[#FFD426] px-3 py-1 text-xs font-extrabold text-[#111111]">
              # Waitlisted
            </span>
            <span className="rounded-full bg-[#FFE4E6] px-3 py-1 text-xs font-extrabold text-[#4C0519]">
              Event cancelled
            </span>
          </div>
        </section>

        {/* Right Form Card */}
        <section className="rounded-[28px] border-2 border-[#111111]/12 bg-white p-6 sm:p-8 md:col-span-7">
          <h2 className="font-display text-2xl font-extrabold text-[#111111] sm:text-3xl">
            Log in
          </h2>
          <p className="mt-1 text-sm font-medium text-[#444444]">
            Use your Campus Societies account email and password.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-2xl border-2 border-[#C82828] bg-[#FFE4E6] px-4 py-3 text-sm font-bold text-[#4C0519]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-sm font-extrabold text-[#111111]"
              >
                Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="min-h-[48px] w-full rounded-2xl border-2 border-[#111111]/15 bg-[#F4F4F0] px-4 py-2.5 text-sm font-semibold text-[#111111] placeholder:text-[#666666] focus:border-[#111111] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-sm font-extrabold text-[#111111]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="min-h-[48px] w-full rounded-2xl border-2 border-[#111111]/15 bg-[#F4F4F0] py-2.5 pl-4 pr-16 text-sm font-semibold text-[#111111] placeholder:text-[#666666] focus:border-[#111111] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-full px-3 py-1.5 text-xs font-extrabold text-[#444444] hover:bg-[#111111]/8 hover:text-[#111111]"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-full bg-[#111111] px-6 py-3 text-sm font-extrabold text-white transition-colors hover:bg-[#9E1B55] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Logging in...' : 'Log in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm font-medium text-[#444444]">
            New here?{' '}
            <Link
              to="/register"
              className="font-extrabold text-[#9E1B55] underline decoration-2 underline-offset-2 hover:text-[#111111]"
            >
              Create a student account
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}