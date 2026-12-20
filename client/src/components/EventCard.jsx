import { Link } from 'react-router-dom';

const HOURS_48_MS = 48 * 60 * 60 * 1000;

const CARD_THEMES = {
  cspBerry: {
    card: 'bg-[#9E1B55] text-white border-[#111111]/10',
    muted: 'text-white/85',
    panel: 'bg-black/20',
    societyPill: 'bg-white text-[#111111]',
    dots: ['#9E1B55', '#F7963B', '#0F7C70'],
    track: 'bg-white/25',
    bar: 'bg-[#FFD426]',
    btn: 'bg-[#FFD426] text-[#111111] hover:bg-[#ffe066]',
    statusBox: 'bg-white text-[#111111]',
  },
  emcYellow: {
    card: 'bg-[#FFD426] text-[#111111] border-[#111111]/15',
    muted: 'text-[#3D3200]',
    panel: 'bg-white/60',
    societyPill: 'bg-[#111111] text-white',
    dots: ['#FFD426', '#6EC955', '#C82828', '#5CB3F2'],
    track: 'bg-[#111111]/15',
    bar: 'bg-[#111111]',
    btn: 'bg-[#111111] text-white hover:bg-[#2a2a2a]',
    statusBox: 'bg-white text-[#111111]',
  },
  emcBlue: {
    card: 'bg-[#5CB3F2] text-[#111111] border-[#111111]/15',
    muted: 'text-[#0B2D48]',
    panel: 'bg-white/55',
    societyPill: 'bg-[#111111] text-white',
    dots: ['#5CB3F2', '#FFD426', '#9E1B55'],
    track: 'bg-[#111111]/15',
    bar: 'bg-[#111111]',
    btn: 'bg-[#111111] text-white hover:bg-[#2a2a2a]',
    statusBox: 'bg-white text-[#111111]',
  },
  emcGreen: {
    card: 'bg-[#6EC955] text-[#111111] border-[#111111]/15',
    muted: 'text-[#13380A]',
    panel: 'bg-white/55',
    societyPill: 'bg-[#111111] text-white',
    dots: ['#6EC955', '#FFD426', '#5CB3F2'],
    track: 'bg-[#111111]/15',
    bar: 'bg-[#111111]',
    btn: 'bg-[#111111] text-white hover:bg-[#2a2a2a]',
    statusBox: 'bg-white text-[#111111]',
  },
  cspTeal: {
    card: 'bg-[#0F7C70] text-white border-[#111111]/10',
    muted: 'text-white/90',
    panel: 'bg-black/20',
    societyPill: 'bg-white text-[#111111]',
    dots: ['#0F7C70', '#F7963B', '#9E1B55'],
    track: 'bg-white/25',
    bar: 'bg-[#FFD426]',
    btn: 'bg-[#FFD426] text-[#111111] hover:bg-[#ffe066]',
    statusBox: 'bg-white text-[#111111]',
  },
  cspOrange: {
    card: 'bg-[#F7963B] text-[#111111] border-[#111111]/15',
    muted: 'text-[#421F00]',
    panel: 'bg-white/60',
    societyPill: 'bg-[#111111] text-white',
    dots: ['#F7963B', '#9E1B55', '#0F7C70'],
    track: 'bg-[#111111]/15',
    bar: 'bg-[#111111]',
    btn: 'bg-[#111111] text-white hover:bg-[#2a2a2a]',
    statusBox: 'bg-white text-[#111111]',
  },
  emcRed: {
    card: 'bg-[#C82828] text-white border-[#111111]/10',
    muted: 'text-white/90',
    panel: 'bg-black/20',
    societyPill: 'bg-white text-[#111111]',
    dots: ['#C82828', '#FFD426', '#5CB3F2'],
    track: 'bg-white/25',
    bar: 'bg-[#FFD426]',
    btn: 'bg-white text-[#111111] hover:bg-[#F4F4F0]',
    statusBox: 'bg-white text-[#111111]',
  },
};

const FALLBACK_THEME_KEYS = [
  'cspTeal',
  'emcBlue',
  'emcGreen',
  'cspOrange',
  'emcRed',
  'cspBerry',
  'emcYellow',
];

function getSocietyTheme(society = {}) {
  const name = (society.name || '').toLowerCase();
  if (name.includes('csp') || name.includes('community service')) {
    return CARD_THEMES.cspBerry;
  }
  if (name.includes('emc') || name.includes('event management')) {
    return CARD_THEMES.emcYellow;
  }
  const seed = society._id || society.name || 'campus';
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  const key = FALLBACK_THEME_KEYS[Math.abs(hash) % FALLBACK_THEME_KEYS.length];
  return CARD_THEMES[key];
}

function getInitials(name = '?') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}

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

function formatTimeLeft(deadlineMs, now) {
  if (!deadlineMs || deadlineMs <= now) return null;
  const diffHours = Math.ceil((deadlineMs - now) / (60 * 60 * 1000));
  if (diffHours < 24) return `${diffHours}h left`;
  const days = Math.floor(diffHours / 24);
  return `${days}d left`;
}

export default function EventCard({
  event,
  societyLogoUrl,
  isLoggedIn,
  onRegister,
  isSubmitting,
  actionError,
  waitlistPosition,
  featured = false,
  className = '',
}) {
  const now = Date.now();
  const seatLimit = Number(event.seatLimit) || 0;
  const confirmedCount = Number(event.confirmedCount) || 0;
  const seatsLeft =
    typeof event.seatsLeft === 'number'
      ? Math.max(0, event.seatsLeft)
      : Math.max(0, seatLimit - confirmedCount);

  const fillPercent =
    seatLimit > 0
      ? Math.min(100, Math.round(((seatLimit - seatsLeft) / seatLimit) * 100))
      : 100;

  const deadlineMs = event.registrationDeadline
    ? new Date(event.registrationDeadline).getTime()
    : null;

  const isCancelled = event.status === 'cancelled';
  const isDeadlinePassed = deadlineMs !== null && deadlineMs < now;
  const isFull = seatsLeft <= 0;

  // R1 frontend-calculated cues
  const isClosingSoon =
    !isCancelled &&
    !isDeadlinePassed &&
    deadlineMs !== null &&
    deadlineMs - now <= HOURS_48_MS;

  const isFillingFast =
    !isCancelled &&
    !isDeadlinePassed &&
    !isFull &&
    seatLimit > 0 &&
    seatsLeft / seatLimit <= 0.2;

  const countdownLabel = !isCancelled && !isDeadlinePassed
    ? formatTimeLeft(deadlineMs, now)
    : null;

  const myReg = event.myRegistration; // 'confirmed' | 'waitlisted' | 'cancelled' | null
  const isConfirmed = myReg === 'confirmed';
  const isWaitlisted = myReg === 'waitlisted';
  const wasCancelledByMe = myReg === 'cancelled';

  const societyName = event.society?.name || 'Campus Society';
  const baseTheme = getSocietyTheme(event.society);

  // Override visual tone when cancelled or closed so R3 states cannot be missed
  const activeCardStyle = isCancelled
    ? 'bg-[#FFE4E6] text-[#4C0519] border-[#BE123C]'
    : isDeadlinePassed
    ? 'bg-[#E5E5E0] text-[#1C1917] border-[#78716C]'
    : baseTheme.card;

  const activeMuted = isCancelled
    ? 'text-[#881337]'
    : isDeadlinePassed
    ? 'text-[#57534E]'
    : baseTheme.muted;

  const activePanel = isCancelled
    ? 'bg-white/75'
    : isDeadlinePassed
    ? 'bg-white/60'
    : baseTheme.panel;

  const activeTrack = isCancelled
    ? 'bg-[#BE123C]/15'
    : isDeadlinePassed
    ? 'bg-[#57534E]/20'
    : baseTheme.track;

  const activeBar = isCancelled
    ? 'bg-[#BE123C]'
    : isDeadlinePassed
    ? 'bg-[#57534E]'
    : baseTheme.bar;

  let capacityLabel = `${seatsLeft} of ${seatLimit} seats left`;
  if (isCancelled) {
    capacityLabel = 'Event cancelled';
  } else if (isDeadlinePassed) {
    capacityLabel = 'Registration closed';
  } else if (isFull) {
    capacityLabel = `Full (${seatLimit}/${seatLimit}) · Waitlist open`;
  } else if (isFillingFast) {
    capacityLabel = `Only ${seatsLeft} of ${seatLimit} left`;
  }

  return (
    <article
      className={`group flex flex-col justify-between rounded-[28px] border-2 p-5 transition-transform duration-150 hover:-translate-y-0.5 sm:p-6 ${activeCardStyle} ${className}`}
    >
      <div>
        {/* R3: Impossible-to-miss banners for cancelled or closed events */}
        {isCancelled && (
          <div
            role="status"
            className="mb-3.5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#BE123C] px-3 py-2 text-xs font-extrabold uppercase tracking-wider text-white"
          >
            Event cancelled
          </div>
        )}
        {!isCancelled && isDeadlinePassed && (
          <div
            role="status"
            className="mb-3.5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#44403C] px-3 py-2 text-xs font-extrabold uppercase tracking-wider text-white"
          >
            Registration closed
          </div>
        )}

        {/* Top Row: Society logo/pill + R1 cue badges */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div
            className={`inline-flex max-w-full items-center gap-2 rounded-full py-1 pl-1 pr-3 text-xs font-bold ${
              isCancelled || isDeadlinePassed
                ? 'bg-white text-[#111111]'
                : baseTheme.societyPill
            }`}
          >
            {societyLogoUrl ? (
              <img
                src={societyLogoUrl}
                alt={`${societyName} logo`}
                className="h-6 w-6 shrink-0 rounded-full bg-white object-cover ring-1 ring-black/10"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F4F4F0] text-[10px] font-extrabold text-[#111111]"
              >
                {getInitials(societyName)}
              </span>
            )}
            <span className="truncate">{societyName}</span>
            <span aria-hidden="true" className="flex shrink-0 items-center gap-0.5 pl-0.5">
              {baseTheme.dots.map((hex) => (
                <span
                  key={hex}
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {event.fromFollowedSociety && (
              <span className="rounded-full border border-black/10 bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#111111]">
                Following
              </span>
            )}
            {isFillingFast && (
              <span className="rounded-full bg-[#111111] px-2.5 py-1 text-[11px] font-extrabold text-[#FFD426]">
                Filling fast
              </span>
            )}
            {isClosingSoon && (
              <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#C82828] ring-1 ring-[#C82828]/30">
                Closing soon
              </span>
            )}
          </div>
        </div>

        {/* Title & Description */}
        <h2
          className={`font-display font-extrabold leading-tight ${
            featured ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
          }`}
        >
          {event.title}
        </h2>
        <p
          className={`mt-2 text-sm leading-relaxed ${
            featured ? 'line-clamp-3 sm:max-w-2xl' : 'line-clamp-2'
          } ${activeMuted}`}
        >
          {event.description}
        </p>

        {/* Bento Metadata Tiles inside the card */}
        <dl
          className={`mt-4 grid gap-2 rounded-2xl p-3 text-xs ${
            featured ? 'sm:grid-cols-3' : 'grid-cols-1'
          } ${activePanel}`}
        >
          <div>
            <dt className={`text-[10px] font-bold uppercase tracking-wider ${activeMuted}`}>
              Starts
            </dt>
            <dd className="mt-0.5 font-bold">{formatDateTime(event.startsAt)}</dd>
          </div>
          <div>
            <dt className={`text-[10px] font-bold uppercase tracking-wider ${activeMuted}`}>
              Venue
            </dt>
            <dd className="mt-0.5 truncate font-bold">{event.venue}</dd>
          </div>
          <div>
            <dt className={`text-[10px] font-bold uppercase tracking-wider ${activeMuted}`}>
              Deadline {countdownLabel ? `· ${countdownLabel}` : ''}
            </dt>
            <dd className="mt-0.5 font-bold">
              {formatDateTime(event.registrationDeadline)}
            </dd>
          </div>
        </dl>
      </div>

      {/* Bottom: Seat Bar + Status / Primary Action */}
      <div className="mt-5">
        <div className="mb-3">
          <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs font-extrabold">
            <span>{capacityLabel}</span>
            {!isCancelled && seatLimit > 0 && (
              <span className={`tabular-nums ${activeMuted}`}>
                {fillPercent}% full
              </span>
            )}
          </div>
          <div
            className={`h-2.5 w-full overflow-hidden rounded-full ${activeTrack}`}
            role="progressbar"
            aria-label="Event seat capacity"
            aria-valuenow={fillPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${activeBar}`}
              style={{ width: `${fillPercent}%` }}
            />
          </div>
        </div>

        {actionError && (
          <p
            role="alert"
            className="mb-3 rounded-2xl border-2 border-[#C82828] bg-white px-3.5 py-2 text-xs font-bold text-[#991B1B]"
          >
            {actionError}
          </p>
        )}

        {wasCancelledByMe && !isCancelled && !isDeadlinePassed && (
          <p className={`mb-2 text-xs font-bold ${activeMuted}`}>
            You previously cancelled your registration.
          </p>
        )}

        {isConfirmed ? (
          <div
            className={`flex min-h-[46px] items-center justify-between gap-2 rounded-full px-4 py-2 text-sm font-extrabold ${baseTheme.statusBox}`}
          >
            <span className="inline-flex items-center gap-1.5 text-[#0F7C70]">
              <span
                aria-hidden="true"
                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#6EC955] text-xs text-[#111111]"
              >
                ✓
              </span>
              Confirmed
            </span>
            <Link
              to="/registrations"
              className="text-xs font-bold underline decoration-2 underline-offset-2 hover:opacity-75"
            >
              My registrations
            </Link>
          </div>
        ) : isWaitlisted ? (
          <div
            className={`flex min-h-[46px] items-center justify-between gap-2 rounded-full px-4 py-2 text-sm font-extrabold ${baseTheme.statusBox}`}
          >
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#FFD426] text-[10px] font-black text-[#111111]"
              >
                #
              </span>
              {waitlistPosition
                ? `Waitlisted (#${waitlistPosition} in line)`
                : 'On waitlist'}
            </span>
            <Link
              to="/registrations"
              className="text-xs font-bold underline decoration-2 underline-offset-2 hover:opacity-75"
            >
              Position
            </Link>
          </div>
        ) : !isLoggedIn ? (
          <Link
            to="/login"
            className={`flex min-h-[46px] w-full items-center justify-center rounded-full px-5 py-2.5 text-sm font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
              isCancelled || isDeadlinePassed
                ? 'pointer-events-none bg-black/15 text-[#44403C]'
                : baseTheme.btn
            }`}
          >
            {isCancelled
              ? 'Event cancelled'
              : isDeadlinePassed
              ? 'Registration closed'
              : `Log in to ${isFull ? 'join waitlist' : 'register'}`}
          </Link>
        ) : (
          <button
            type="button"
            disabled={isSubmitting || isCancelled || isDeadlinePassed}
            onClick={() => onRegister(event._id)}
            className={`flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-full px-5 py-2.5 text-sm font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] disabled:cursor-not-allowed disabled:opacity-55 ${
              isCancelled || isDeadlinePassed
                ? 'bg-black/15 text-[#44403C]'
                : baseTheme.btn
            }`}
          >
            {isSubmitting
              ? isFull
                ? 'Joining waitlist...'
                : 'Registering...'
              : isCancelled
              ? 'Event cancelled'
              : isDeadlinePassed
              ? 'Registration closed'
              : isFull
              ? 'Join waitlist'
              : 'Register in 1 tap'}
          </button>
        )}
      </div>
    </article>
  );
}