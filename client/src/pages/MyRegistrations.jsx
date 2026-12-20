import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import ConfirmDialog from '../components/ConfirmDialog';

function formatDateTime(isoString) {
  if (!isoString) return 'TBA';
  return new Date(isoString).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getCardStyle(reg) {
  const isEventCancelled = reg.event?.status === 'cancelled';

  if (isEventCancelled) {
    return {
      card: 'border-[#BE123C] bg-[#FFE4E6] text-[#4C0519]',
      muted: 'text-[#881337]',
      panel: 'bg-white/75',
      pill: 'bg-[#111111] text-white',
    };
  }
  if (reg.status === 'confirmed') {
    return {
      card: 'border-[#111111]/15 bg-[#6EC955] text-[#111111]',
      muted: 'text-[#13380A]',
      panel: 'bg-white/60',
      pill: 'bg-[#111111] text-white',
    };
  }
  if (reg.status === 'waitlisted') {
    return {
      card: 'border-[#111111]/15 bg-[#FFD426] text-[#111111]',
      muted: 'text-[#3D3200]',
      panel: 'bg-white/60',
      pill: 'bg-[#111111] text-white',
    };
  }
  return {
    card: 'border-[#78716C]/50 bg-[#E5E5E0] text-[#1C1917]',
    muted: 'text-[#57534E]',
    panel: 'bg-white/65',
    pill: 'bg-[#44403C] text-white',
  };
}

export default function MyRegistrations() {
  const { user, loading: authLoading } = useAuth();

  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'confirmed' | 'waitlisted' | 'cancelled'

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [statusBanner, setStatusBanner] = useState(null);

  const loadRegistrations = useCallback(async () => {
    if (!user) {
      setRegistrations([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await api('/registrations/mine');
      setRegistrations(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Could not load your registrations.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      loadRegistrations();
    }
  }, [authLoading, loadRegistrations]);

  const counts = useMemo(() => {
    let confirmed = 0;
    let waitlisted = 0;
    let cancelled = 0;
    let cancelledEventsActive = 0;

    registrations.forEach((reg) => {
      const isActive = reg.status === 'confirmed' || reg.status === 'waitlisted';
      if (reg.status === 'confirmed') confirmed += 1;
      if (reg.status === 'waitlisted') waitlisted += 1;
      if (reg.status === 'cancelled') cancelled += 1;
      if (isActive && reg.event?.status === 'cancelled') {
        cancelledEventsActive += 1;
      }
    });

    return {
      all: registrations.length,
      confirmed,
      waitlisted,
      cancelled,
      cancelledEventsActive,
    };
  }, [registrations]);

  // Show active cancelled-event entries first, then confirmed/waitlisted soonest first, then cancelled registrations
  const visibleRegistrations = useMemo(() => {
    const filtered =
      filter === 'all'
        ? registrations
        : registrations.filter((reg) => reg.status === filter);

    return [...filtered].sort((a, b) => {
      const aActive = a.status === 'confirmed' || a.status === 'waitlisted';
      const bActive = b.status === 'confirmed' || b.status === 'waitlisted';
      const aAlert = aActive && a.event?.status === 'cancelled';
      const bAlert = bActive && b.event?.status === 'cancelled';

      if (aAlert !== bAlert) return aAlert ? -1 : 1;
      if (aActive !== bActive) return aActive ? -1 : 1;

      const aTime = a.event?.startsAt ? new Date(a.event.startsAt).getTime() : 0;
      const bTime = b.event?.startsAt ? new Date(b.event.startsAt).getTime() : 0;
      return aTime - bTime;
    });
  }, [registrations, filter]);

  async function handleConfirmCancel() {
    if (!cancelTarget) return;

    setCancelling(true);
    setCancelError('');
    setStatusBanner(null);

    try {
      await api(`/registrations/${cancelTarget._id}/cancel`, {
        method: 'POST',
      });

      const wasConfirmed = cancelTarget.status === 'confirmed';
      const eventTitle = cancelTarget.event?.title || 'this event';
      const eventWasCancelled = cancelTarget.event?.status === 'cancelled';

      setRegistrations((prev) =>
        prev.map((reg) =>
          reg._id === cancelTarget._id
            ? { ...reg, status: 'cancelled', position: null }
            : reg
        )
      );

      setStatusBanner({
        text: eventWasCancelled
          ? `Removed your registration for "${eventTitle}" (that event was cancelled by the society).`
          : wasConfirmed
          ? `Cancelled your registration for "${eventTitle}". Your seat was released for the first person on the waitlist.`
          : `Removed your waitlist spot for "${eventTitle}".`,
      });
      setCancelTarget(null);
    } catch (err) {
      setCancelError(err.message || 'Could not cancel this registration.');
    } finally {
      setCancelling(false);
    }
  }

  function getDialogDescription(reg) {
    if (!reg) return '';
    const title = reg.event?.title || 'this event';
    if (reg.event?.status === 'cancelled') {
      return `The society has already cancelled "${title}". Cancelling removes it from your active list.`;
    }
    if (reg.status === 'confirmed') {
      return `Your confirmed seat for "${title}" will be released, and the first person on the waitlist will move up automatically.`;
    }
    return reg.position
      ? `You will leave the waitlist for "${title}" and give up spot #${reg.position}.`
      : `You will leave the waitlist for "${title}".`;
  }

  if (!authLoading && !user) {
    return (
      <main className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6">
        <div className="rounded-[28px] border-2 border-[#111111] bg-[#9E1B55] p-8 text-center text-white">
          <h1 className="font-display text-3xl font-extrabold text-[#FFD426]">
            Log in to see your registrations
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm font-medium text-white/90">
            Track whether you are confirmed, waitlisted (with your queue position), or if an event was cancelled.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/login"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#FFD426] px-6 py-2 text-sm font-extrabold text-[#111111] hover:bg-[#ffe066]"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-white/15 px-6 py-2 text-sm font-extrabold text-white hover:bg-white/25"
            >
              Sign up
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const filterTabs = [
    { id: 'all', label: `All (${counts.all})` },
    { id: 'confirmed', label: `Confirmed (${counts.confirmed})` },
    { id: 'waitlisted', label: `Waitlisted (${counts.waitlisted})` },
    { id: 'cancelled', label: `Cancelled (${counts.cancelled})` },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-5 sm:px-6 sm:pt-7">
      {/* Top Bento Summary Row */}
      <section className="mb-4 grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <div className="col-span-2 flex flex-col justify-between rounded-[28px] bg-[#111111] p-6 text-white sm:p-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-white/75">
              Instant status
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold leading-tight text-[#FFD426] sm:text-4xl">
              My Registrations
            </h1>
            <p className="mt-2 max-w-md text-sm font-medium text-white/85">
              See your confirmed seats, live waitlist positions, and cancelled events here. Refresh anytime to check if you moved up.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={loading || authLoading}
              onClick={loadRegistrations}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full bg-[#FFD426] px-5 py-2 text-sm font-extrabold text-[#111111] transition-colors hover:bg-[#ffe066] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Refreshing...' : 'Refresh status'}
            </button>
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-white/15 px-5 py-2 text-sm font-extrabold text-white transition-colors hover:bg-white/25"
            >
              Browse events
            </Link>
          </div>
        </div>

        {/* Stat Tile: Confirmed */}
        <button
          type="button"
          onClick={() => setFilter(filter === 'confirmed' ? 'all' : 'confirmed')}
          className={`flex min-h-[136px] cursor-pointer flex-col justify-between rounded-[28px] border-2 p-5 text-left transition-transform hover:-translate-y-0.5 ${
            filter === 'confirmed' ? 'border-[#111111]' : 'border-transparent'
          } bg-[#6EC955] text-[#111111]`}
        >
          <span className="inline-flex w-fit rounded-full bg-[#111111] px-2.5 py-1 text-[11px] font-extrabold text-white">
            Confirmed
          </span>
          <div>
            <p className="font-display text-5xl font-extrabold tabular-nums leading-none">
              {loading ? '—' : counts.confirmed}
            </p>
            <p className="mt-1.5 text-xs font-bold text-[#13380A]">
              Reserved seats
            </p>
          </div>
        </button>

        {/* Stat Tile: Waitlisted */}
        <button
          type="button"
          onClick={() => setFilter(filter === 'waitlisted' ? 'all' : 'waitlisted')}
          className={`flex min-h-[136px] cursor-pointer flex-col justify-between rounded-[28px] border-2 p-5 text-left transition-transform hover:-translate-y-0.5 ${
            filter === 'waitlisted' ? 'border-[#111111]' : 'border-transparent'
          } bg-[#FFD426] text-[#111111]`}
        >
          <span className="inline-flex w-fit rounded-full bg-[#111111] px-2.5 py-1 text-[11px] font-extrabold text-white">
            Waitlisted
          </span>
          <div>
            <p className="font-display text-5xl font-extrabold tabular-nums leading-none">
              {loading ? '—' : counts.waitlisted}
            </p>
            <p className="mt-1.5 text-xs font-bold text-[#3D3200]">
              In line for a seat
            </p>
          </div>
        </button>
      </section>

      {/* R3: Impossible-to-miss page alert if any active registration belongs to a cancelled event */}
      {!loading && counts.cancelledEventsActive > 0 && (
        <div
          role="alert"
          className="mb-5 rounded-[24px] border-2 border-[#4C0519] bg-[#BE123C] px-5 py-4 text-sm font-extrabold text-white"
        >
          {counts.cancelledEventsActive === 1
            ? 'EVENT CANCELLED: 1 event you registered for has been cancelled by the society. Check the red card below before heading out.'
            : `EVENTS CANCELLED: ${counts.cancelledEventsActive} events you registered for have been cancelled by the society. Check the red cards below before heading out.`}
        </div>
      )}

      {/* Action Confirmation Banner */}
      {statusBanner && (
        <div
          role="status"
          className="mb-5 flex items-start justify-between gap-3 rounded-[24px] border-2 border-[#111111] bg-white px-5 py-3.5 text-sm font-extrabold text-[#111111]"
        >
          <span>{statusBanner.text}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            aria-label="Dismiss status message"
            className="shrink-0 cursor-pointer rounded-full bg-[#111111]/10 px-2 py-0.5 text-xs font-black hover:bg-[#111111]/20"
          >
            ✕
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div
        className="mb-5 flex flex-wrap items-center gap-2"
        role="tablist"
        aria-label="Filter my registrations"
      >
        {filterTabs.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.id)}
              className={`min-h-[42px] cursor-pointer rounded-full border-2 px-4 py-1.5 text-sm font-extrabold transition-colors ${
                active
                  ? 'border-[#111111] bg-[#111111] text-white'
                  : 'border-[#111111]/12 bg-white text-[#111111] hover:border-[#111111]/40'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="mb-5 flex flex-col items-start justify-between gap-3 rounded-[28px] border-2 border-[#C82828] bg-[#FFE4E6] p-5 text-sm text-[#4C0519] sm:flex-row sm:items-center"
        >
          <p className="font-bold">{error}</p>
          <button
            type="button"
            onClick={loadRegistrations}
            className="min-h-[42px] cursor-pointer rounded-full bg-[#C82828] px-5 py-2 text-xs font-extrabold text-white hover:bg-[#a61d1d]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading || authLoading ? (
        <div
          className="grid grid-cols-1 gap-4 md:grid-cols-2"
          aria-busy="true"
        >
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-56 animate-pulse rounded-[28px] bg-[#111111]/10"
            />
          ))}
        </div>
      ) : visibleRegistrations.length === 0 ? (
        /* Empty State */
        <div className="rounded-[28px] border-2 border-dashed border-[#111111]/25 bg-white px-6 py-14 text-center">
          <h2 className="font-display text-2xl font-extrabold text-[#111111]">
            {filter === 'all'
              ? 'No registrations yet'
              : `No ${filter} registrations`}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm font-medium text-[#444444]">
            {filter === 'all'
              ? 'When you register or join a waitlist on the event feed, your status will appear here right away.'
              : 'Try switching back to All to view your other registrations.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            {filter !== 'all' && (
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="min-h-[44px] cursor-pointer rounded-full bg-[#111111] px-6 py-2.5 text-sm font-extrabold text-white hover:bg-[#2a2a2a]"
              >
                Show all
              </button>
            )}
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#FFD426] px-6 py-2.5 text-sm font-extrabold text-[#111111] hover:bg-[#ffe066]"
            >
              Browse events
            </Link>
          </div>
        </div>
      ) : (
        /* Registration Cards Grid */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleRegistrations.map((reg) => {
            const ev = reg.event || {};
            const isEventCancelled = ev.status === 'cancelled';
            const isActive = reg.status === 'confirmed' || reg.status === 'waitlisted';
            const style = getCardStyle(reg);

            const statusLabel =
              reg.status === 'confirmed'
                ? '✓ Confirmed'
                : reg.status === 'waitlisted'
                ? 'Waitlisted'
                : 'Cancelled';

            return (
              <article
                key={reg._id}
                className={`flex flex-col justify-between rounded-[28px] border-2 p-5 sm:p-6 ${style.card}`}
              >
                <div>
                  {/* R3: Impossible-to-miss banner on cancelled events */}
                  {isEventCancelled && (
                    <div
                      role="status"
                      className="mb-3.5 rounded-2xl bg-[#BE123C] px-3.5 py-2 text-center text-xs font-extrabold uppercase tracking-wider text-white"
                    >
                      Event cancelled — do not attend
                    </div>
                  )}

                  {/* Status Pill + Waitlist Position */}
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-extrabold ${style.pill}`}
                    >
                      {statusLabel}
                    </span>

                    {reg.status === 'waitlisted' && (
                      <span className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-extrabold tabular-nums text-[#111111] ring-2 ring-[#111111]">
                        {reg.position
                          ? `#${reg.position} in line`
                          : 'Queue position pending'}
                      </span>
                    )}
                  </div>

                  {/* Event Title */}
                  <h2 className="font-display text-2xl font-extrabold leading-tight">
                    {ev.title || 'Campus Event'}
                  </h2>

                  {/* Event Details */}
                  <dl
                    className={`mt-4 grid gap-2 rounded-2xl p-3 text-xs sm:grid-cols-2 ${style.panel}`}
                  >
                    <div>
                      <dt
                        className={`text-[10px] font-bold uppercase tracking-wider ${style.muted}`}
                      >
                        Starts
                      </dt>
                      <dd className="mt-0.5 font-bold">
                        {formatDateTime(ev.startsAt)}
                      </dd>
                    </div>
                    <div>
                      <dt
                        className={`text-[10px] font-bold uppercase tracking-wider ${style.muted}`}
                      >
                        Venue
                      </dt>
                      <dd className="mt-0.5 font-bold">
                        {ev.venue || 'TBA'}
                      </dd>
                    </div>
                    {reg.queuedAt && (
                      <div className="sm:col-span-2">
                        <dt
                          className={`text-[10px] font-bold uppercase tracking-wider ${style.muted}`}
                        >
                          Registered at
                        </dt>
                        <dd className="mt-0.5 font-bold">
                          {formatDateTime(reg.queuedAt)}
                        </dd>
                      </div>
                    )}
                  </dl>

                  {/* Plain-language R3 status explanation */}
                  <p className={`mt-3 text-xs font-bold leading-relaxed ${style.muted}`}>
                    {isEventCancelled
                      ? 'The society cancelled this event. Cancel below if you want to clear it from your active list.'
                      : reg.status === 'confirmed'
                      ? 'Your seat is reserved. If your plans change, cancel below so the next person on the waitlist can take it.'
                      : reg.status === 'waitlisted'
                      ? 'The event is full right now. If someone cancels, the #1 person on the waitlist moves up automatically—refresh this page to check.'
                      : 'This registration is cancelled and no longer holds a seat or waitlist spot.'}
                  </p>
                </div>

                {/* Cancel Action */}
                {isActive && (
                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={() => {
                        setCancelError('');
                        setCancelTarget(reg);
                      }}
                      className="flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-full border-2 border-[#111111] bg-white px-5 py-2 text-sm font-extrabold text-[#111111] transition-colors hover:bg-[#111111] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
                    >
                      {reg.status === 'waitlisted'
                        ? 'Leave waitlist'
                        : 'Cancel registration'}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={
          cancelTarget?.status === 'waitlisted'
            ? 'Leave waitlist?'
            : 'Cancel registration?'
        }
        description={getDialogDescription(cancelTarget)}
        confirmLabel={
          cancelTarget?.status === 'waitlisted'
            ? 'Yes, leave waitlist'
            : 'Yes, cancel registration'
        }
        cancelLabel="Keep my spot"
        confirmVariant="danger"
        busy={cancelling}
        error={cancelError}
        onConfirm={handleConfirmCancel}
        onClose={() => {
          if (!cancelling) {
            setCancelTarget(null);
            setCancelError('');
          }
        }}
      />
    </main>
  );
}