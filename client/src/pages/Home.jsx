import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import EventCard from '../components/EventCard';

const HOURS_48_MS = 48 * 60 * 60 * 1000;

const SOCIETY_DOT_COLORS = [
  '#9E1B55',
  '#FFD426',
  '#0F7C70',
  '#5CB3F2',
  '#6EC955',
  '#F7963B',
  '#C82828',
];

function getSocietyDot(society = {}) {
  const name = (society.name || '').toLowerCase();
  if (name.includes('csp') || name.includes('community service')) return '#9E1B55';
  if (name.includes('emc') || name.includes('event management')) return '#FFD426';
  const seed = society._id || society.name || '';
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return SOCIETY_DOT_COLORS[Math.abs(hash) % SOCIETY_DOT_COLORS.length];
}

function getInitials(name = '?') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}

export default function Home() {
  const { user, loading: authLoading } = useAuth();

  const [events, setEvents] = useState([]);
  const [societies, setSocieties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Quick filter: 'all' | 'following' | 'open' | 'closing'
  const [filter, setFilter] = useState('all');
  const [selectedSocietyId, setSelectedSocietyId] = useState(null);

  // Per-card registration UI state
  const [submittingId, setSubmittingId] = useState(null);
  const [cardErrors, setCardErrors] = useState({});
  const [waitlistPositions, setWaitlistPositions] = useState({});
  const [statusBanner, setStatusBanner] = useState(null);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const endpoint = user ? '/feed' : '/events';
      const [eventsData, societiesData] = await Promise.all([
        api(endpoint),
        api('/societies').catch(() => []),
      ]);
      setEvents(Array.isArray(eventsData) ? eventsData : []);
      setSocieties(Array.isArray(societiesData) ? societiesData : []);
    } catch (err) {
      setError(err.message || 'Could not load upcoming events.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      loadFeed();
    }
  }, [authLoading, loadFeed]);

  const societyLogoMap = useMemo(() => {
    const map = {};
    societies.forEach((soc) => {
      if (soc._id && soc.logoUrl) {
        map[soc._id] = soc.logoUrl;
      }
    });
    return map;
  }, [societies]);

  // Live counts for the Bento stat tiles
  const stats = useMemo(() => {
    const now = Date.now();
    let openCount = 0;
    let closingSoonCount = 0;

    events.forEach((ev) => {
      if (ev.status === 'cancelled') return;
      const deadlineMs = ev.registrationDeadline
        ? new Date(ev.registrationDeadline).getTime()
        : null;
      const isClosed = deadlineMs !== null && deadlineMs < now;
      if (isClosed) return;

      const seatsLeft =
        typeof ev.seatsLeft === 'number'
          ? ev.seatsLeft
          : (ev.seatLimit || 0) - (ev.confirmedCount || 0);

      if (seatsLeft > 0) openCount += 1;
      if (deadlineMs !== null && deadlineMs - now <= HOURS_48_MS) {
        closingSoonCount += 1;
      }
    });

    return {
      total: events.length,
      openCount,
      closingSoonCount,
    };
  }, [events]);

  async function handleRegister(eventId) {
    setSubmittingId(eventId);
    setCardErrors((prev) => ({ ...prev, [eventId]: '' }));
    setStatusBanner(null);

    try {
      const result = await api('/registrations', {
        method: 'POST',
        body: { eventId },
      });

      const newStatus = result.status; // 'confirmed' or 'waitlisted'
      if (newStatus === 'waitlisted' && result.position) {
        setWaitlistPositions((prev) => ({ ...prev, [eventId]: result.position }));
      }

      setEvents((prev) =>
        prev.map((ev) => {
          if (ev._id !== eventId) return ev;
          const seatTaken = newStatus === 'confirmed' ? 1 : 0;
          const nextConfirmed = (ev.confirmedCount || 0) + seatTaken;
          const nextSeatsLeft =
            typeof ev.seatsLeft === 'number'
              ? Math.max(0, ev.seatsLeft - seatTaken)
              : Math.max(0, (ev.seatLimit || 0) - nextConfirmed);

          return {
            ...ev,
            confirmedCount: nextConfirmed,
            seatsLeft: nextSeatsLeft,
            myRegistration: newStatus,
          };
        })
      );

      if (newStatus === 'confirmed') {
        setStatusBanner({
          type: 'confirmed',
          text: 'Confirmed! Your seat is locked in. View or cancel it anytime in My registrations.',
        });
      } else {
        setStatusBanner({
          type: 'waitlisted',
          text: result.position
            ? `Waitlisted — you are #${result.position} in line. If a seat frees up, the first person moves up automatically.`
            : 'Added to the waitlist. Check My registrations for your position.',
        });
      }
    } catch (err) {
      setCardErrors((prev) => ({
        ...prev,
        [eventId]: err.message || 'Registration failed. Please try again.',
      }));
    } finally {
      setSubmittingId(null);
    }
  }

  const filteredEvents = useMemo(() => {
    const now = Date.now();
    return events.filter((ev) => {
      if (selectedSocietyId && ev.society?._id !== selectedSocietyId) {
        return false;
      }

      const deadlineMs = ev.registrationDeadline
        ? new Date(ev.registrationDeadline).getTime()
        : null;
      const isClosed = deadlineMs !== null && deadlineMs < now;
      const seatsLeft =
        typeof ev.seatsLeft === 'number'
          ? ev.seatsLeft
          : (ev.seatLimit || 0) - (ev.confirmedCount || 0);

      if (filter === 'following') return Boolean(ev.fromFollowedSociety);
      if (filter === 'open') {
        return ev.status !== 'cancelled' && !isClosed && seatsLeft > 0;
      }
      if (filter === 'closing') {
        return (
          ev.status !== 'cancelled' &&
          !isClosed &&
          deadlineMs !== null &&
          deadlineMs - now <= HOURS_48_MS
        );
      }
      return true;
    });
  }, [events, filter, selectedSocietyId]);

  const filterTabs = [
    { id: 'all', label: `All (${events.length})` },
    ...(user ? [{ id: 'following', label: 'Following' }] : []),
    { id: 'open', label: `Seats open (${stats.openCount})` },
    { id: 'closing', label: `Closing ≤48h (${stats.closingSoonCount})` },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-5 sm:px-6 sm:pt-7">
      {/* Top Bento Dashboard Row */}
      <section
        aria-label="Campus events overview"
        className="mb-4 grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4"
      >
        {/* Hero Block (CSP Berry + EMC Yellow) */}
        <div className="col-span-2 flex flex-col justify-between rounded-[28px] bg-[#9E1B55] p-6 text-white sm:p-7">
          <div>
            <div className="mb-3 flex items-center gap-1.5" aria-hidden="true">
              <span className="h-3 w-3 rounded-full bg-[#FFD426]" />
              <span className="h-3 w-3 rounded-full bg-[#6EC955]" />
              <span className="h-3 w-3 rounded-full bg-[#5CB3F2]" />
              <span className="h-3 w-3 rounded-full bg-[#F7963B]" />
              <span className="ml-1.5 text-xs font-bold uppercase tracking-wider text-white/85">
                Campus Societies Hub
              </span>
            </div>

            <h1 className="font-display text-3xl font-extrabold leading-[1.05] text-[#FFD426] sm:text-4xl">
              Every event.
              <br />
              Before slots fill.
            </h1>

            <p className="mt-3 max-w-md text-sm font-medium leading-relaxed text-white/90">
              {user
                ? 'Live seat counts, deadlines, and followed societies first—no digging through Instagram stories.'
                : 'See upcoming events, live seats, and deadlines in one place. Log in to register in one tap.'}
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link
              to={user ? '/registrations' : '/login'}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#FFD426] px-5 py-2 text-sm font-extrabold text-[#111111] transition-colors hover:bg-[#ffe066]"
            >
              {user ? 'My registrations' : 'Log in'}
            </Link>
            <Link
              to="/societies"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-white/15 px-5 py-2 text-sm font-extrabold text-white transition-colors hover:bg-white/25"
            >
              All societies
            </Link>
          </div>
        </div>

        {/* Interactive Stat Tile 1: Seats Open (EMC Green) */}
        <button
          type="button"
          onClick={() => setFilter(filter === 'open' ? 'all' : 'open')}
          className={`flex min-h-[140px] cursor-pointer flex-col justify-between rounded-[28px] border-2 p-5 text-left transition-transform hover:-translate-y-0.5 ${
            filter === 'open'
              ? 'border-[#111111] bg-[#6EC955] text-[#111111]'
              : 'border-transparent bg-[#6EC955] text-[#111111]'
          }`}
        >
          <span className="inline-flex w-fit rounded-full bg-[#111111] px-2.5 py-1 text-[11px] font-extrabold text-white">
            Open now
          </span>
          <div>
            <p className="font-display text-5xl font-extrabold tabular-nums leading-none">
              {loading ? '—' : stats.openCount}
            </p>
            <p className="mt-1.5 text-xs font-bold text-[#13380A]">
              Events with seats left
            </p>
          </div>
        </button>

        {/* Interactive Stat Tile 2: Closing ≤48h (EMC Yellow) */}
        <button
          type="button"
          onClick={() => setFilter(filter === 'closing' ? 'all' : 'closing')}
          className={`flex min-h-[140px] cursor-pointer flex-col justify-between rounded-[28px] border-2 p-5 text-left transition-transform hover:-translate-y-0.5 ${
            filter === 'closing'
              ? 'border-[#111111] bg-[#FFD426] text-[#111111]'
              : 'border-transparent bg-[#FFD426] text-[#111111]'
          }`}
        >
          <span className="inline-flex w-fit rounded-full bg-[#C82828] px-2.5 py-1 text-[11px] font-extrabold text-white">
            Closing ≤48h
          </span>
          <div>
            <p className="font-display text-5xl font-extrabold tabular-nums leading-none">
              {loading ? '—' : stats.closingSoonCount}
            </p>
            <p className="mt-1.5 text-xs font-bold text-[#3D3200]">
              Deadlines coming up
            </p>
          </div>
        </button>
      </section>

      {/* Bento Societies Strip (real data from GET /societies) */}
      {societies.length > 0 && (
        <section
          aria-label="Filter by society"
          className="mb-4 rounded-[28px] border-2 border-[#111111]/10 bg-white p-3.5 sm:p-4"
        >
          <div className="mb-2.5 flex items-center justify-between px-1">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#444444]">
              Societies
            </h2>
            {selectedSocietyId && (
              <button
                type="button"
                onClick={() => setSelectedSocietyId(null)}
                className="cursor-pointer text-xs font-extrabold text-[#9E1B55] underline underline-offset-2"
              >
                Clear filter
              </button>
            )}
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedSocietyId(null)}
              className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center rounded-full px-4 text-xs font-extrabold transition-colors ${
                selectedSocietyId === null
                  ? 'bg-[#111111] text-white'
                  : 'bg-[#F4F4F0] text-[#111111] hover:bg-[#e7e7e1]'
              }`}
            >
              All societies
            </button>

            {societies.map((soc) => {
              const isSelected = selectedSocietyId === soc._id;
              const dotColor = getSocietyDot(soc);
              return (
                <button
                  key={soc._id}
                  type="button"
                  onClick={() =>
                    setSelectedSocietyId(isSelected ? null : soc._id)
                  }
                  className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-2 rounded-full border-2 py-1 pl-1.5 pr-3.5 text-xs font-extrabold transition-colors ${
                    isSelected
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : 'border-transparent bg-[#F4F4F0] text-[#111111] hover:border-[#111111]/25'
                  }`}
                >
                  {soc.logoUrl ? (
                    <img
                      src={soc.logoUrl}
                      alt={`${soc.name} logo`}
                      className="h-7 w-7 rounded-full bg-white object-cover ring-1 ring-black/10"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-black"
                      style={{
                        backgroundColor: dotColor,
                        color:
                          dotColor === '#FFD426' ||
                          dotColor === '#6EC955' ||
                          dotColor === '#5CB3F2' ||
                          dotColor === '#F7963B'
                            ? '#111111'
                            : '#FFFFFF',
                      }}
                    >
                      {getInitials(soc.name)}
                    </span>
                  )}
                  <span className="max-w-[160px] truncate">{soc.name}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Filter Pill Bar */}
      <div
        className="mb-5 flex flex-wrap items-center gap-2"
        role="tablist"
        aria-label="Filter upcoming events"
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

      {/* R3 Immediate Feedback Banner */}
      {statusBanner && (
        <div
          role="status"
          className={`mb-5 flex items-start justify-between gap-3 rounded-[24px] border-2 px-5 py-3.5 text-sm font-extrabold ${
            statusBanner.type === 'confirmed'
              ? 'border-[#111111] bg-[#6EC955] text-[#111111]'
              : 'border-[#111111] bg-[#FFD426] text-[#111111]'
          }`}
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

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="mb-5 flex flex-col items-start justify-between gap-3 rounded-[28px] border-2 border-[#C82828] bg-[#FFE4E6] p-5 text-sm text-[#4C0519] sm:flex-row sm:items-center"
        >
          <p className="font-bold">{error}</p>
          <button
            type="button"
            onClick={loadFeed}
            className="min-h-[42px] cursor-pointer rounded-full bg-[#C82828] px-5 py-2 text-xs font-extrabold text-white hover:bg-[#a61d1d]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton Bento Grid */}
      {loading || authLoading ? (
        <div
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
          aria-busy="true"
        >
          <div className="h-72 animate-pulse rounded-[28px] bg-[#9E1B55]/25 md:col-span-2" />
          <div className="h-72 animate-pulse rounded-[28px] bg-[#FFD426]/45" />
          <div className="h-64 animate-pulse rounded-[28px] bg-[#5CB3F2]/35" />
          <div className="h-64 animate-pulse rounded-[28px] bg-[#6EC955]/35" />
          <div className="h-64 animate-pulse rounded-[28px] bg-[#F7963B]/35" />
        </div>
      ) : filteredEvents.length === 0 ? (
        /* Empty State */
        <div className="rounded-[28px] border-2 border-dashed border-[#111111]/25 bg-white px-6 py-14 text-center">
          <h2 className="font-display text-2xl font-extrabold text-[#111111]">
            {selectedSocietyId
              ? 'No upcoming events for this society'
              : filter === 'following'
              ? 'No events from societies you follow'
              : filter === 'open'
              ? 'No events with open seats right now'
              : filter === 'closing'
              ? 'Nothing closing in the next 48 hours'
              : 'No upcoming events yet'}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm font-medium text-[#444444]">
            {filter === 'open'
              ? 'Switch back to All to join waitlists on full events.'
              : filter === 'following'
              ? 'Follow more societies to see their events prioritized here.'
              : 'New society events will appear on this board as soon as they are posted.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            {(filter !== 'all' || selectedSocietyId) && (
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSelectedSocietyId(null);
                }}
                className="min-h-[44px] cursor-pointer rounded-full bg-[#111111] px-6 py-2.5 text-sm font-extrabold text-white hover:bg-[#2a2a2a]"
              >
                Show all events
              </button>
            )}
            <Link
              to="/societies"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#FFD426] px-6 py-2.5 text-sm font-extrabold text-[#111111] hover:bg-[#ffe066]"
            >
              Explore societies
            </Link>
          </div>
        </div>
      ) : (
        /* Asymmetric Bento Event Grid */
        <div className="grid grid-flow-dense grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((ev, index) => {
            const isFeatured = index === 0;
            const spanClass = isFeatured
              ? filteredEvents.length === 1
                ? 'md:col-span-2 lg:col-span-3'
                : 'md:col-span-2 lg:col-span-2'
              : 'col-span-1';

            return (
              <EventCard
                key={ev._id}
                event={ev}
                societyLogoUrl={societyLogoMap[ev.society?._id]}
                isLoggedIn={Boolean(user)}
                onRegister={handleRegister}
                isSubmitting={submittingId === ev._id}
                actionError={cardErrors[ev._id]}
                waitlistPosition={waitlistPositions[ev._id]}
                featured={isFeatured}
                className={spanClass}
              />
            );
          })}
        </div>
      )}
    </main>
  );
}