import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import EventCard from '../components/EventCard';

const HOURS_48_MS = 48 * 60 * 60 * 1000;

function toLocalDateTimeInputValue(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function CreateEvent() {
  const { user, loading: authLoading } = useAuth();
  const isAdmin =
    user?.role === 'societyAdmin' || user?.role === 'superAdmin';

  const [societies, setSocieties] = useState([]);
  const [loadingSocieties, setLoadingSocieties] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Form fields (no silent defaults for seat limit or deadline — R2)
  const [societyId, setSocietyId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [venue, setVenue] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [seatLimit, setSeatLimit] = useState('');
  const [registrationDeadline, setRegistrationDeadline] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [createdEvent, setCreatedEvent] = useState(null);

  const loadSocieties = useCallback(async () => {
    setLoadingSocieties(true);
    setLoadError('');
    try {
      const data = await api('/societies');
      const list = Array.isArray(data) ? data : [];
      setSocieties(list);
      if (list.length === 1) {
        setSocietyId(list[0]._id);
      }
    } catch (err) {
      setLoadError(err.message || 'Could not load societies.');
    } finally {
      setLoadingSocieties(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && isAdmin) {
      loadSocieties();
    } else if (!authLoading) {
      setLoadingSocieties(false);
    }
  }, [authLoading, isAdmin, loadSocieties]);

  const selectedSociety = useMemo(
    () => societies.find((s) => s._id === societyId) || null,
    [societies, societyId]
  );

  const nowLocal = toLocalDateTimeInputValue(new Date());

  const parsedSeatLimit = useMemo(() => {
    const raw = String(seatLimit).trim();
    if (!raw) return null;
    const num = Number(raw);
    return Number.isInteger(num) ? num : NaN;
  }, [seatLimit]);

  // Live frontend hints for R1/R2
  const deadlineMs = registrationDeadline
    ? new Date(registrationDeadline).getTime()
    : null;
  const startsMs = startsAt ? new Date(startsAt).getTime() : null;

  const isDeadlineAfterStart =
    deadlineMs !== null && startsMs !== null && deadlineMs > startsMs;
  const isDeadlinePast =
    deadlineMs !== null && !Number.isNaN(deadlineMs) && deadlineMs < Date.now();
  const willShowClosingSoon =
    deadlineMs !== null &&
    !Number.isNaN(deadlineMs) &&
    deadlineMs >= Date.now() &&
    deadlineMs - Date.now() <= HOURS_48_MS;

  const previewEvent = useMemo(
    () => ({
      _id: 'preview-event',
      society: selectedSociety
        ? { _id: selectedSociety._id, name: selectedSociety.name }
        : { _id: 'preview-soc', name: 'Choose a society' },
      title: title.trim() || 'Your event title',
      description:
        description.trim() ||
        'A short summary so students know what the event is about before registering.',
      venue: venue.trim() || 'Venue TBA',
      startsAt: startsAt ? new Date(startsAt).toISOString() : '',
      registrationDeadline: registrationDeadline
        ? new Date(registrationDeadline).toISOString()
        : '',
      seatLimit: parsedSeatLimit && parsedSeatLimit >= 1 ? parsedSeatLimit : 0,
      confirmedCount: 0,
      seatsLeft: parsedSeatLimit && parsedSeatLimit >= 1 ? parsedSeatLimit : 0,
      status: 'active',
      myRegistration: null,
      fromFollowedSociety: false,
    }),
    [
      selectedSociety,
      title,
      description,
      venue,
      startsAt,
      registrationDeadline,
      parsedSeatLimit,
    ]
  );

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError('');
    setCreatedEvent(null);

    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    const trimmedVenue = venue.trim();

    if (!societyId) {
      setSubmitError('Please select a society.');
      return;
    }
    if (trimmedTitle.length < 3 || trimmedTitle.length > 120) {
      setSubmitError('Event title must be between 3 and 120 characters.');
      return;
    }
    if (trimmedDesc.length < 10 || trimmedDesc.length > 2000) {
      setSubmitError('Description must be between 10 and 2000 characters.');
      return;
    }
    if (!trimmedVenue) {
      setSubmitError('Please enter a venue.');
      return;
    }
    if (!startsAt) {
      setSubmitError('Please choose when the event starts.');
      return;
    }

    const startsDate = new Date(startsAt);
    if (Number.isNaN(startsDate.getTime()) || startsDate.getTime() <= Date.now()) {
      setSubmitError('Event start time must be in the future.');
      return;
    }

    if (
      parsedSeatLimit === null ||
      Number.isNaN(parsedSeatLimit) ||
      parsedSeatLimit < 1 ||
      parsedSeatLimit > 5000
    ) {
      setSubmitError('Seat limit must be a whole number between 1 and 5000.');
      return;
    }

    if (!registrationDeadline) {
      setSubmitError('Please set a registration deadline.');
      return;
    }

    const deadlineDate = new Date(registrationDeadline);
    if (Number.isNaN(deadlineDate.getTime())) {
      setSubmitError('Please enter a valid registration deadline.');
      return;
    }
    if (deadlineDate.getTime() > startsDate.getTime()) {
      setSubmitError(
        'Registration deadline must be on or before the event start time.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await api('/events', {
        method: 'POST',
        body: {
          societyId,
          title: trimmedTitle,
          description: trimmedDesc,
          venue: trimmedVenue,
          startsAt: startsDate.toISOString(),
          seatLimit: parsedSeatLimit,
          registrationDeadline: deadlineDate.toISOString(),
        },
      });

      setCreatedEvent({
        ...created,
        societyName: selectedSociety?.name || 'your society',
      });

      // Reset event fields so another event can be added cleanly
      setTitle('');
      setDescription('');
      setVenue('');
      setStartsAt('');
      setSeatLimit('');
      setRegistrationDeadline('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err.message || 'Could not create the event. Please check your entries.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  // Loading auth
  if (authLoading) {
    return (
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
        <div
          className="h-64 animate-pulse rounded-[28px] bg-[#111111]/10"
          aria-busy="true"
        />
      </main>
    );
  }

  // Logged out
  if (!user) {
    return (
      <main className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6">
        <div className="rounded-[28px] border-2 border-[#111111] bg-[#9E1B55] p-8 text-center text-white">
          <h1 className="font-display text-3xl font-extrabold text-[#FFD426]">
            Log in as a society admin
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm font-medium text-white/90">
            Only society admins and super admins can publish campus events.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#FFD426] px-6 py-2 text-sm font-extrabold text-[#111111] hover:bg-[#ffe066]"
          >
            Log in
          </Link>
        </div>
      </main>
    );
  }

  // Logged in as student (UI convenience — server also enforces permissions)
  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6">
        <div
          role="alert"
          className="rounded-[28px] border-2 border-[#C82828] bg-[#FFE4E6] p-8 text-center text-[#4C0519]"
        >
          <h1 className="font-display text-3xl font-extrabold">
            Admin access required
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm font-bold">
            Your account role is <span className="underline">{user.role}</span>.
            Only society admins and super admins can create events.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#111111] px-6 py-2 text-sm font-extrabold text-white hover:bg-[#9E1B55]"
          >
            Back to event feed
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-5 sm:px-6 sm:pt-7">
      {/* Header Bento Banner */}
      <section className="mb-5 flex flex-col justify-between gap-4 rounded-[28px] bg-[#111111] p-6 text-white sm:flex-row sm:items-end sm:p-7">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-white/75">
            Society Admin · {user.role === 'superAdmin' ? 'Super Admin' : 'Admin'}
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold leading-tight text-[#FFD426] sm:text-4xl">
            Create Event
          </h1>
          <p className="mt-2 max-w-xl text-sm font-medium text-white/85">
            Set a clear seat limit and registration deadline so events never overbook.
            Extra students are placed on a waitlist automatically.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-full bg-white/15 px-5 py-2 text-sm font-extrabold text-white transition-colors hover:bg-white/25"
        >
          View event feed
        </Link>
      </section>

      {/* Success Banner after 201 */}
      {createdEvent && (
        <div
          role="status"
          className="mb-5 flex flex-col items-start justify-between gap-4 rounded-[28px] border-2 border-[#111111] bg-[#6EC955] p-5 text-[#111111] sm:flex-row sm:items-center"
        >
          <div>
            <p className="font-display text-xl font-extrabold">
              ✓ Event published: {createdEvent.title}
            </p>
            <p className="mt-1 text-sm font-bold text-[#13380A]">
              Live for {createdEvent.societyName} with a hard limit of{' '}
              {createdEvent.seatLimit} seats.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/"
              className="inline-flex min-h-[42px] items-center justify-center rounded-full bg-[#111111] px-5 py-2 text-xs font-extrabold text-white hover:bg-[#2a2a2a]"
            >
              See it on the feed
            </Link>
            <button
              type="button"
              onClick={() => setCreatedEvent(null)}
              className="min-h-[42px] cursor-pointer rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#111111] hover:bg-[#F4F4F0]"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Societies Load Error */}
      {loadError && (
        <div
          role="alert"
          className="mb-5 flex flex-col items-start justify-between gap-3 rounded-[28px] border-2 border-[#C82828] bg-[#FFE4E6] p-5 text-sm text-[#4C0519] sm:flex-row sm:items-center"
        >
          <p className="font-bold">{loadError}</p>
          <button
            type="button"
            onClick={loadSocieties}
            className="min-h-[42px] cursor-pointer rounded-full bg-[#C82828] px-5 py-2 text-xs font-extrabold text-white hover:bg-[#a61d1d]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Societies */}
      {loadingSocieties ? (
        <div
          className="grid grid-cols-1 gap-4 lg:grid-cols-12"
          aria-busy="true"
        >
          <div className="h-96 animate-pulse rounded-[28px] bg-[#111111]/10 lg:col-span-7" />
          <div className="h-80 animate-pulse rounded-[28px] bg-[#FFD426]/40 lg:col-span-5" />
        </div>
      ) : societies.length === 0 ? (
        /* Empty Societies State */
        <div className="rounded-[28px] border-2 border-dashed border-[#111111]/25 bg-white px-6 py-14 text-center">
          <h2 className="font-display text-2xl font-extrabold text-[#111111]">
            No societies found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm font-medium text-[#444444]">
            A super admin must create at least one society before events can be posted.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          {/* Left Column: Event Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-4 lg:col-span-7"
          >
            {submitError && (
              <div
                role="alert"
                className="rounded-[24px] border-2 border-[#C82828] bg-[#FFE4E6] px-5 py-3.5 text-sm font-extrabold text-[#4C0519]"
              >
                {submitError}
              </div>
            )}

            {/* R2 Highlighted Block: Seat Limit & Registration Deadline FIRST */}
            <section
              aria-labelledby="capacity-heading"
              className="rounded-[28px] border-2 border-[#111111] bg-[#FFD426] p-5 text-[#111111] sm:p-6"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="inline-flex rounded-full bg-[#111111] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white">
                    Required · Enforced by server
                  </span>
                  <h2
                    id="capacity-heading"
                    className="mt-2 font-display text-2xl font-extrabold leading-tight"
                  >
                    Capacity &amp; Deadline
                  </h2>
                </div>
              </div>
              <p className="mb-4 text-xs font-bold leading-relaxed text-[#3D3200]">
                Once confirmed sign-ups hit the seat limit, extra students go to the
                waitlist automatically. When the deadline passes, registration closes.
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="event-seat-limit"
                    className="mb-1.5 block text-sm font-extrabold text-[#111111]"
                  >
                    Seat limit (1–5000)
                  </label>
                  <input
                    id="event-seat-limit"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={5000}
                    step={1}
                    required
                    value={seatLimit}
                    onChange={(e) => setSeatLimit(e.target.value)}
                    placeholder="e.g. 60"
                    className="min-h-[50px] w-full rounded-2xl border-2 border-[#111111] bg-white px-4 py-2.5 text-base font-extrabold tabular-nums text-[#111111] placeholder:font-semibold placeholder:text-[#666666] focus:outline-none focus:ring-2 focus:ring-[#9E1B55]"
                  />
                  <p className="mt-1 text-xs font-bold text-[#3D3200]">
                    Whole number only. No overbooking.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="event-deadline"
                    className="mb-1.5 block text-sm font-extrabold text-[#111111]"
                  >
                    Registration deadline
                  </label>
                  <input
                    id="event-deadline"
                    type="datetime-local"
                    required
                    max={startsAt || undefined}
                    value={registrationDeadline}
                    onChange={(e) => setRegistrationDeadline(e.target.value)}
                    className="min-h-[50px] w-full rounded-2xl border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm font-extrabold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#9E1B55]"
                  />
                  <p className="mt-1 text-xs font-bold text-[#3D3200]">
                    Must be on or before the event starts.
                  </p>
                </div>
              </div>

              {/* Inline live warnings */}
              {isDeadlineAfterStart && (
                <p
                  role="alert"
                  className="mt-3 rounded-2xl border-2 border-[#C82828] bg-white px-3.5 py-2 text-xs font-extrabold text-[#991B1B]"
                >
                  Deadline cannot be after the event start time.
                </p>
              )}
              {!isDeadlineAfterStart && isDeadlinePast && (
                <p className="mt-3 rounded-2xl border-2 border-[#111111]/30 bg-white/90 px-3.5 py-2 text-xs font-extrabold text-[#44403C]">
                  Heads up: this deadline is in the past, so students will see
                  &ldquo;Registration closed&rdquo; right away.
                </p>
              )}
              {!isDeadlineAfterStart && willShowClosingSoon && (
                <p className="mt-3 rounded-2xl border-2 border-[#C82828]/40 bg-white/90 px-3.5 py-2 text-xs font-extrabold text-[#C82828]">
                  Within 48 hours — students will automatically see a &ldquo;Closing
                  soon&rdquo; badge on this card.
                </p>
              )}
            </section>

            {/* Event Details Card */}
            <section className="space-y-4 rounded-[28px] border-2 border-[#111111]/12 bg-white p-5 sm:p-6">
              <h2 className="font-display text-2xl font-extrabold text-[#111111]">
                Event Details
              </h2>

              <div>
                <label
                  htmlFor="event-society"
                  className="mb-1.5 block text-sm font-extrabold text-[#111111]"
                >
                  Society
                </label>
                <select
                  id="event-society"
                  required
                  value={societyId}
                  onChange={(e) => setSocietyId(e.target.value)}
                  className="min-h-[48px] w-full rounded-2xl border-2 border-[#111111]/15 bg-[#F4F4F0] px-4 py-2.5 text-sm font-bold text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                >
                  <option value="">Select the society hosting this event</option>
                  {societies.map((soc) => (
                    <option key={soc._id} value={soc._id}>
                      {soc.name}
                    </option>
                  ))}
                </select>
                {user.role === 'societyAdmin' && (
                  <p className="mt-1 text-xs font-medium text-[#444444]">
                    Pick the society you manage — the server blocks posting for
                    other societies.
                  </p>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="event-title"
                    className="text-sm font-extrabold text-[#111111]"
                  >
                    Event title
                  </label>
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      title.trim().length >= 3 && title.trim().length <= 120
                        ? 'text-[#0F7C70]'
                        : 'text-[#666666]'
                    }`}
                  >
                    {title.length} / 120
                  </span>
                </div>
                <input
                  id="event-title"
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Winter Blanket Donation Drive"
                  className="min-h-[48px] w-full rounded-2xl border-2 border-[#111111]/15 bg-[#F4F4F0] px-4 py-2.5 text-sm font-semibold text-[#111111] placeholder:text-[#666666] focus:border-[#111111] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="event-description"
                    className="text-sm font-extrabold text-[#111111]"
                  >
                    Description
                  </label>
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      description.trim().length >= 10 &&
                      description.trim().length <= 2000
                        ? 'text-[#0F7C70]'
                        : 'text-[#666666]'
                    }`}
                  >
                    {description.length} / 2000
                  </span>
                </div>
                <textarea
                  id="event-description"
                  rows={4}
                  required
                  minLength={10}
                  maxLength={2000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Explain what students should bring, eligibility, and any rules (at least 10 characters)."
                  className="w-full rounded-2xl border-2 border-[#111111]/15 bg-[#F4F4F0] px-4 py-3 text-sm font-semibold text-[#111111] placeholder:text-[#666666] focus:border-[#111111] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="event-starts-at"
                    className="mb-1.5 block text-sm font-extrabold text-[#111111]"
                  >
                    Starts at
                  </label>
                  <input
                    id="event-starts-at"
                    type="datetime-local"
                    required
                    min={nowLocal}
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className="min-h-[48px] w-full rounded-2xl border-2 border-[#111111]/15 bg-[#F4F4F0] px-3.5 py-2.5 text-sm font-bold text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="event-venue"
                    className="mb-1.5 block text-sm font-extrabold text-[#111111]"
                  >
                    Venue
                  </label>
                  <input
                    id="event-venue"
                    type="text"
                    required
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="e.g. Main Auditorium"
                    className="min-h-[48px] w-full rounded-2xl border-2 border-[#111111]/15 bg-[#F4F4F0] px-4 py-2.5 text-sm font-semibold text-[#111111] placeholder:text-[#666666] focus:border-[#111111] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </section>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[52px] w-full cursor-pointer items-center justify-center rounded-full bg-[#9E1B55] px-6 py-3 text-base font-extrabold text-white transition-colors hover:bg-[#111111] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Publishing event...' : 'Publish event'}
            </button>
          </form>

          {/* Right Column: Live Student Card Preview */}
          <aside
            aria-label="Live student feed preview"
            className="space-y-3 lg:sticky lg:top-24 lg:col-span-5"
          >
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#444444]">
                Live student card preview
              </h2>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#444444] ring-1 ring-[#111111]/15">
                Preview only
              </span>
            </div>

            {parsedSeatLimit && parsedSeatLimit >= 1 ? (
              <div className="pointer-events-none select-none" aria-hidden="true">
                <EventCard
                  event={previewEvent}
                  societyLogoUrl={selectedSociety?.logoUrl}
                  isLoggedIn={true}
                  onRegister={() => {}}
                  isSubmitting={false}
                />
              </div>
            ) : (
              <div className="rounded-[28px] border-2 border-dashed border-[#111111]/25 bg-white p-6 text-center">
                <p className="font-display text-xl font-extrabold text-[#111111]">
                  Enter a seat limit to preview
                </p>
                <p className="mt-2 text-xs font-semibold leading-relaxed text-[#444444]">
                  Once you set a seat limit (1–5000), your exact Bento event card
                  will appear here showing live seats, deadlines, and cues as
                  students will see them.
                </p>
              </div>
            )}

            <p className="px-1 text-xs font-semibold text-[#444444]">
              Colors automatically match your society (Berry for CSP Club, Yellow
              for EMC, and rotating campus tones for other clubs).
            </p>
          </aside>
        </div>
      )}
    </main>
  );
}