import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Register() {
  const { user, loading: authLoading, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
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

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError('Please enter your full name.');
      return;
    }
    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }
    if (password.length < 8 || password.length > 72) {
      setError('Password must be between 8 and 72 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await register(trimmedName, trimmedEmail, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const passwordValid = password.length >= 8 && password.length <= 72;

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        {/* Left Bento Info Tile (CSP Teal) */}
        <section className="flex flex-col justify-between rounded-[28px] bg-[#0F7C70] p-6 text-white sm:p-8 md:col-span-5">
          <div>
            <div className="mb-3 flex items-center gap-1.5" aria-hidden="true">
              <span className="h-3 w-3 rounded-full bg-[#FFD426]" />
              <span className="h-3 w-3 rounded-full bg-[#6EC955]" />
              <span className="h-3 w-3 rounded-full bg-[#5CB3F2]" />
              <span className="h-3 w-3 rounded-full bg-[#F7963B]" />
              <span className="ml-1.5 text-xs font-bold uppercase tracking-wider text-white/90">
                Student account
              </span>
            </div>

            <h1 className="font-display text-3xl font-extrabold leading-[1.08] text-[#FFD426] sm:text-4xl">
              Follow societies.
              <br />
              Never miss a deadline.
            </h1>

            <p className="mt-3 text-sm font-medium leading-relaxed text-white/90">
              Sign up once to follow campus societies, grab seats or join waitlists,
              and track your registration status in one place.
            </p>
          </div>

          <ul className="mt-6 space-y-2 text-xs font-extrabold">
            <li className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#6EC955] text-[#111111]"
              >
                ✓
              </span>
              <span>Followed societies appear first in your feed</span>
            </li>
            <li className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#FFD426] text-[#111111]"
              >
                ✓
              </span>
              <span>Instant confirmed or waitlist queue position</span>
            </li>
            <li className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#5CB3F2] text-[#111111]"
              >
                ✓
              </span>
              <span>Cancel anytime to free up a seat</span>
            </li>
          </ul>
        </section>

        {/* Right Form Card */}
        <section className="rounded-[28px] border-2 border-[#111111]/12 bg-white p-6 sm:p-8 md:col-span-7">
          <h2 className="font-display text-2xl font-extrabold text-[#111111] sm:text-3xl">
            Sign up
          </h2>
          <p className="mt-1 text-sm font-medium text-[#444444]">
            Sign-up always creates a student account.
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
                htmlFor="register-name"
                className="mb-1.5 block text-sm font-extrabold text-[#111111]"
              >
                Full name
              </label>
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ayesha Khan"
                className="min-h-[48px] w-full rounded-2xl border-2 border-[#111111]/15 bg-[#F4F4F0] px-4 py-2.5 text-sm font-semibold text-[#111111] placeholder:text-[#666666] focus:border-[#111111] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="mb-1.5 block text-sm font-extrabold text-[#111111]"
              >
                Email
              </label>
              <input
                id="register-email"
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
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <label
                  htmlFor="register-password"
                  className="text-sm font-extrabold text-[#111111]"
                >
                  Password
                </label>
                <span
                  className={`text-xs font-bold tabular-nums ${
                    password.length === 0
                      ? 'text-[#666666]'
                      : passwordValid
                      ? 'text-[#0F7C70]'
                      : 'text-[#C82828]'
                  }`}
                >
                  {password.length === 0
                    ? '8–72 characters'
                    : passwordValid
                    ? 'Looks good'
                    : `${password.length} / 8–72`}
                </span>
              </div>
              <div className="relative">
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={72}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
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
              className="flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-full bg-[#FFD426] px-6 py-3 text-sm font-extrabold text-[#111111] transition-colors hover:bg-[#ffe066] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm font-medium text-[#444444]">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-extrabold text-[#0F7C70] underline decoration-2 underline-offset-2 hover:text-[#111111]"
            >
              Log in
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}