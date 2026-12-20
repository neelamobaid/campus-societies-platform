import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import ConfirmDialog from '../components/ConfirmDialog';

const HOURS_48_MS = 48 * 60 * 60 * 1000;

const SOCIETY_THEMES = {
  cspBerry: {
    card: 'bg-[#9E1B55] text-white border-[#111111]/10',
    muted: 'text-white/85',
    panel: 'bg-black/20',
    pill: 'bg-white text-[#111111]',
    track: 'bg-white/25',
    bar: 'bg-[#FFD426]',
    editBtn: 'bg-[#FFD426] text-[#111111] hover:bg-[#ffe066]',
    cancelBtn:
      'border-white/40 bg-white/15 text-white hover:bg-[#C82828] hover:border-[#C82828]',
  },
  emcYellow: {
    card: 'bg-[#FFD426] text-[#111111] border-[#111111]/15',
    muted: 'text-[#3D3200]',
    panel: 'bg-white/60',
    pill: 'bg-[#111111] text-white',
    track: 'bg-[#111111]/15',
    bar: 'bg-[#111111]',
    editBtn: 'bg-[#111111] text-white hover:bg-[#2a2a2a]',
    cancelBtn:
      'border-[#111111]/25 bg-white text-[#991B1B] hover:bg-[#C82828] hover:text-white hover:border-[#C82828]',
  },
  emcBlue: {
    card: 'bg-[#5CB3F2] text-[#111111] border-[#111111]/15',
    muted: 'text-[#0B2D48]',
    panel: 'bg-white/55',
    pill: 'bg-[#111111] text-white',
    track: 'bg-[#111111]/15',
    bar: 'bg-[#111111]',
    editBtn: 'bg-[#111111] text-white hover:bg-[#2a2a2a]',
    cancelBtn:
      'border-[#111111]/25 bg-white text-[#991B1B] hover:bg-[#C82828] hover:text-white hover:border-[#C82828]',
  },
  emcGreen: {
    card: 'bg-[#6EC955] text-[#111111] border-[#111111]/15',
    muted: 'text-[#13380A]',
    panel: 'bg-white/55',
    pill: 'bg-[#111111] text-white',
    track: 'bg-[#111111]/15',
    bar: 'bg-[#111111]',
    editBtn: 'bg-[#111111] text-white hover:bg-[#2a2a2a]',
    cancelBtn:
      'border-[#111111]/25 bg-white text-[#991B1B] hover:bg-[#C82828] hover:text-white hover:border-[#C82828]',
  },
  cspTeal: {
    card: 'bg-[#0F7C70] text-white border-[#111111]/10',
    muted: 'text-white/90',
    panel: 'bg-black/20',
    pill: 'bg-white text-[#111111]',
    track: 'bg-white/25',
    bar: 'bg-[#FFD426]',
    editBtn: 'bg-[#FFD426] text-[#111111] hover:bg-[#ffe066]',
    cancelBtn:
      'border-white/40 bg-white/15 text-white hover:bg-[#C82828] hover:border-[#C82828]',
  },
  cspOrange: {
    card: 'bg-[#F7963B] text-[#111111] border-[#111111]/15',
    muted: 'text-[#421F00]',
    panel: 'bg-white/60',
    pill: 'bg-[#111111] text-white',
    track: 'bg-[#111111]/15',
    bar: 'bg-[#111111]',
    editBtn: 'bg-[#111111] text-white hover:bg-[#2a2a2a]',
    cancelBtn:
      'border-[#111111]/25 bg-white text-[#991B1B] hover:bg-[#C82828] hover:text-white hover:border-[#C82828]',
  },
  emcRed: {
    card: 'bg-[#C82828] text-white border-[#111111]/10',
    muted: 'text-white/90',
    panel: 'bg-black/20',
    pill: 'bg-white text-[#111111]',
    track: 'bg-white/25',
    bar: 'bg-[#FFD426]',
    editBtn: 'bg-white text-[#111111] hover:bg-[#F4F4F0]',
    cancelBtn:
      'border-white/50 bg-black/25 text-white hover:bg-[#111111] hover:border-[#111111]',
  },
};

const FALLBACK_KEYS = [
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
  if (
    name.includes('csp') ||
    name.includes('community support') ||
    name.includes('community service')
  ) {
    return SOCIETY_THEMES.cspBerry;
  }
  if (name.includes('emc') || name.includes('event management')) {
    return SOCIETY_THEMES.emcYellow;
  }
  const seed = society._id || society.name || 'campus';
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return SOCIETY_THEMES[FALLBACK_KEYS[Math.abs(hash) % FALLBACK_KEYS.length]];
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

// Formats ISO timestamps into local browser time (YYYY-MM-DDTHH:mm) so datetime-local does not shift timezones
function toLocalDateTimeInput(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function AdminEvents() {
  const { user, loading: authLoading } = useAuth();
  const isAdmin =
    user?.role === 'societyAdmin' || user?.role === 'superAdmin';

  const [societies, setSocieties] = useState([]);
  const [selectedSocietyId, setSelectedSocietyId] = useState('');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusBanner, setStatusBanner] = useState(null);

  // Edit modal state
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    venue: '',
    startsAt: '',
    seatLimit: '',
    registrationDeadline: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');
  const editTitleInputRef = useRef(null);

  // Cancel confirmation dialog state
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const loadSocieties = useCallback(async () => {
    try {
      const data = await api('/societies');
      const list = Array.isArray(data) ? data : [];
      setSocieties(list);
      if (list.length === 1) {
        setSelectedSocietyId(list[0]._id);
      }
    } catch {
      // Non-blocking: admin can still see events from GET /events
      setSocieties([]);
    }
  }, []);

  const loadEvents = useCallback(async (societyFilterId = '') => {
    setLoading(true);
    setError('');
    try {
      const query = societyFilterId
        ? `?society=${encodeURIComponent(societyFilterId)}`
        : '';
      const data = await api(`/events${query}`);
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Could not load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && isAdmin) {
      loadSocieties();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, isAdmin, loadSocieties]);

  useEffect(() => {
    if (!authLoading && isAdmin) {
      loadEvents(selectedSocietyId);
    }
  }, [authLoading, isAdmin, selectedSocietyId, loadEvents]);

  // Edit modal accessibility: lock scroll, focus title, close on Escape
  useEffect(() => {
    if (!editTarget) return undefined;

    editTitleInputRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e) {
      if (e.key === 'Escape' && !savingEdit) {
        setEditTarget(null);
        setEditError('');
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [editTarget, savingEdit]);

  const stats = useMemo(() => {
    let activeCount = 0;
    let totalConfirmed = 0;
    let fullOrLowCount = 0;

    events.forEach((ev) => {
      if (ev.status === 'cancelled') return;
      activeCount += 1;
      const confirmed = Number(ev.confirmedCount) || 0;
      const limit = Number(ev.seatLimit) || 0;
      totalConfirmed += confirmed;
      const left = Math.max(0, limit - confirmed);
      if (limit > 0 && left / limit <= 0.2) {
        fullOrLowCount += 1;
      }
    });

    return { activeCount, totalConfirmed, fullOrLowCount };
  }, [events]);

  function openEditModal(ev) {
    setEditError('');
    setStatusBanner(null);
    setEditTarget(ev);
    setEditForm({
      title: ev.title || '',
      description: ev.description || '',
      venue: ev.venue || '',
      startsAt: toLocalDateTimeInput(ev.startsAt),
      seatLimit: String(ev.seatLimit ?? ''),
      registrationDeadline: toLocalDateTimeInput(ev.registrationDeadline),
    });
  }

  function closeEditModal() {
    if (!savingEdit) {
      setEditTarget(null);
      setEditError('');
    }
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editTarget) return;
    setEditError('');

    const origStartsInput = toLocalDateTimeInput(editTarget.startsAt);
    const origDeadlineInput = toLocalDateTimeInput(
      editTarget.registrationDeadline
    );

    const trimmedTitle = editForm.title.trim();
    const trimmedDesc = editForm.description.trim();
    const trimmedVenue = editForm.venue.trim();
    const rawSeat = String(editForm.seatLimit).trim();
    const seatNum = rawSeat ? Number(rawSeat) : NaN;

    if (trimmedTitle.length < 3 || trimmedTitle.length > 120) {
      setEditError('Event title must be between 3 and 120 characters.');
      return;
    }
    if (trimmedDesc.length < 10 || trimmedDesc.length > 2000) {
      setEditError('Description must be between 10 and 2000 characters.');
      return;
    }
    if (!trimmedVenue) {
      setEditError('Please enter a venue.');
      return;
    }
    if (!Number.isInteger(seatNum) || seatNum < 1 || seatNum > 5000) {
      setEditError('Seat limit must be a whole number between 1 and 5000.');
      return;
    }
    if (!editForm.startsAt || !editForm.registrationDeadline) {
      setEditError('Both start time and registration deadline are required.');
      return;
    }

    const startsDate = new Date(editForm.startsAt);
    const deadlineDate = new Date(editForm.registrationDeadline);

    if (Number.isNaN(startsDate.getTime()) || Number.isNaN(deadlineDate.getTime())) {
      setEditError('Please enter valid dates for start time and deadline.');
      return;
    }

    const startsChanged = editForm.startsAt !== origStartsInput;
    const deadlineChanged = editForm.registrationDeadline !== origDeadlineInput;

    if (startsChanged && startsDate.getTime() <= Date.now()) {
      setEditError('Updated start time must be in the future.');
      return;
    }
    if ((startsChanged || deadlineChanged) && deadlineDate.getTime() > startsDate.getTime()) {
      setEditError('Registration deadline must be on or before the event start time.');
      return;
    }

    // Build PATCH payload with only changed fields
    const payload = {};
    if (trimmedTitle !== (editTarget.title || '').trim()) {
      payload.title = trimmedTitle;
    }
    if (trimmedDesc !== (editTarget.description || '').trim()) {
      payload.description = trimmedDesc;
    }
    if (trimmedVenue !== (editTarget.venue || '').trim()) {
      payload.venue = trimmedVenue;
    }
    if (seatNum !== Number(editTarget.seatLimit)) {
      payload.seatLimit = seatNum;
    }
    if (startsChanged) {
      payload.startsAt = startsDate.toISOString();
    }
    if (deadlineChanged) {
      payload.registrationDeadline = deadlineDate.toISOString();
    }

    if (Object.keys(payload).length === 0) {
      setEditError('No changes to save yet. Update a field or click Cancel.');
      return;
    }

    setSavingEdit(true);
    try {
      const updated = await api(`/events/${editTarget._id}`, {
        method: 'PATCH',
        body: payload,
      });

      setEvents((prev) =>
        prev.map((ev) => {
          if (ev._id !== editTarget._id) return ev;
          return {
            ...ev,
            ...updated,
            society:
              updated && typeof updated.society === 'object' && updated.society?.name
                ? updated.society
                : ev.society,
          };
        })
      );

      setStatusBanner({
        type: 'success',
        text: `Saved changes to "${trimmedTitle}". Students now see the updated details on the feed.`,
      });
      setEditTarget(null);
    } catch (err) {
      setEditError(
        err.message || 'Could not save changes. Please verify your permissions and entries.'
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleConfirmCancelEvent() {
    if (!cancelTarget) return;

    setCancelling(true);
    setCancelError('');
    setStatusBanner(null);

    try {
      const updated = await api(`/events/${cancelTarget._id}/cancel`, {
        method: 'POST',
      });

      setEvents((prev) =>
        prev.map((ev) => {
          if (ev._id !== cancelTarget._id) return ev;
          return {
            ...ev,
            ...updated,
            status: 'cancelled',
            society:
              updated && typeof updated.society === 'object' && updated.society?.name
                ? updated.society
                : ev.society,
          };
        })
      );

      setStatusBanner({
        type: 'cancelled',
        text: `Cancelled "${cancelTarget.title}". Registered students will see an Event cancelled banner in My registrations when they check the app.`,
      });
      setCancelTarget(null);
    } catch (err) {
      setCancelError(
        err.message || 'Could not cancel this event. Please try again.'
      );
    } finally {
      setCancelling(false);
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
            Only society admins and super admins can edit or cancel society events.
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

  // Logged in as student (UI convenience — backend enforces permissions)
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
            Only society admins and super admins can manage events.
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

  const editStartsMs = editForm.startsAt ? new Date(editForm.startsAt).getTime() : null;
  const editDeadlineMs = editForm.registrationDeadline
    ? new Date(editForm.registrationDeadline).getTime()
    : null;
  const editDeadlineAfterStart =
    editStartsMs !== null && editDeadlineMs !== null && editDeadlineMs > editStartsMs;
  const editSeatParsed = Number(String(editForm.seatLimit).trim());
  const editSeatBelowConfirmed =
    editTarget &&
    Number.isInteger(editSeatParsed) &&
    editSeatParsed >= 1 &&
    editSeatParsed < (Number(editTarget.confirmedCount) || 0);

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-5 sm:px-6 sm:pt-7">
      {/* Top Bento Dashboard Row */}
      <section className="mb-4 grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <div className="col-span-2 flex flex-col justify-between rounded-[28px] bg-[#111111] p-6 text-white sm:p-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-white/75">
              Society Admin · {user.role === 'superAdmin' ? 'Super Admin' : 'Admin'}
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold leading-tight text-[#FFD426] sm:text-4xl">
              Manage Events
            </h1>
            <p className="mt-2 max-w-md text-sm font-medium text-white/85">
              Track seat fill progress, update event details or deadlines, or cancel
              an event. Filter by society below.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link
              to="/admin/events/new"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#FFD426] px-5 py-2 text-sm font-extrabold text-[#111111] transition-colors hover:bg-[#ffe066]"
            >
              + Create event
            </Link>
            <button
              type="button"
              disabled={loading}
              onClick={() => loadEvents(selectedSocietyId)}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full bg-white/15 px-5 py-2 text-sm font-extrabold text-white transition-colors hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        {/* Stat Tile 1: Active Events */}
        <div className="flex min-h-[136px] flex-col justify-between rounded-[28px] bg-[#6EC955] p-5 text-[#111111]">
          <span className="inline-flex w-fit rounded-full bg-[#111111] px-2.5 py-1 text-[11px] font-extrabold text-white">
            Active
          </span>
          <div>
            <p className="font-display text-5xl font-extrabold tabular-nums leading-none">
              {loading ? '—' : stats.activeCount}
            </p>
            <p className="mt-1.5 text-xs font-bold text-[#13380A]">
              Upcoming events
            </p>
          </div>
        </div>

        {/* Stat Tile 2: Total Confirmed */}
        <div className="flex min-h-[136px] flex-col justify-between rounded-[28px] bg-[#5CB3F2] p-5 text-[#111111]">
          <span className="inline-flex w-fit rounded-full bg-[#111111] px-2.5 py-1 text-[11px] font-extrabold text-white">
            Confirmed
          </span>
          <div>
            <p className="font-display text-5xl font-extrabold tabular-nums leading-none">
              {loading ? '—' : stats.totalConfirmed}
            </p>
            <p className="mt-1.5 text-xs font-bold text-[#0B2D48]">
              {stats.fullOrLowCount > 0
                ? `${stats.fullOrLowCount} filling fast / full`
                : 'Seats filled so far'}
            </p>
          </div>
        </div>
      </section>

      {/* Society Filter Bar (calls GET /events?society=<id>) */}
      {societies.length > 0 && (
        <section
          aria-label="Filter events by society"
          className="mb-5 rounded-[28px] border-2 border-[#111111]/10 bg-white p-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <label
                htmlFor="admin-society-filter"
                className="block text-xs font-extrabold uppercase tracking-wider text-[#444444]"
              >
                Show events for
              </label>
              <p className="mt-0.5 text-xs font-medium text-[#444444]">
                Choose your society to edit or cancel its events. The server enforces
                society permissions.
              </p>
            </div>
            <select
              id="admin-society-filter"
              value={selectedSocietyId}
              onChange={(e) => setSelectedSocietyId(e.target.value)}
              className="min-h-[44px] w-full rounded-2xl border-2 border-[#111111]/15 bg-[#F4F4F0] px-4 py-2 text-sm font-extrabold text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none sm:w-72"
            >
              <option value="">All societies</option>
              {societies.map((soc) => (
                <option key={soc._id} value={soc._id}>
                  {soc.name}
                </option>
              ))}
            </select>
          </div>
        </section>
      )}

      {/* Status Banner after Edit or Cancel */}
      {statusBanner && (
        <div
          role="status"
          className={`mb-5 flex items-start justify-between gap-3 rounded-[24px] border-2 px-5 py-3.5 text-sm font-extrabold ${
            statusBanner.type === 'cancelled'
              ? 'border-[#4C0519] bg-[#BE123C] text-white'
              : 'border-[#111111] bg-[#6EC955] text-[#111111]'
          }`}
        >
          <span>{statusBanner.text}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            aria-label="Dismiss status message"
            className={`shrink-0 cursor-pointer rounded-full px-2 py-0.5 text-xs font-black ${
              statusBanner.type === 'cancelled'
                ? 'bg-white/20 hover:bg-white/30'
                : 'bg-[#111111]/10 hover:bg-[#111111]/20'
            }`}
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
            onClick={() => loadEvents(selectedSocietyId)}
            className="min-h-[42px] cursor-pointer rounded-full bg-[#C82828] px-5 py-2 text-xs font-extrabold text-white hover:bg-[#a61d1d]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2" aria-busy="true">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-[28px] bg-[#111111]/10"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        /* Empty State */
        <div className="rounded-[28px] border-2 border-dashed border-[#111111]/25 bg-white px-6 py-14 text-center">
          <h2 className="font-display text-2xl font-extrabold text-[#111111]">
            {selectedSocietyId
              ? 'No upcoming events for this society'
              : 'No upcoming events yet'}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm font-medium text-[#444444]">
            Publish a new event with a seat limit and registration deadline to see it
            here.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            {selectedSocietyId && (
              <button
                type="button"
                onClick={() => setSelectedSocietyId('')}
                className="min-h-[44px] cursor-pointer rounded-full border-2 border-[#111111]/20 bg-white px-5 py-2 text-sm font-extrabold text-[#111111] hover:border-[#111111]"
              >
                Show all societies
              </button>
            )}
            <Link
              to="/admin/events/new"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#FFD426] px-6 py-2 text-sm font-extrabold text-[#111111] hover:bg-[#ffe066]"
            >
              + Create event
            </Link>
          </div>
        </div>
      ) : (
        /* Events Grid */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {events.map((ev) => {
            const now = Date.now();
            const isCancelled = ev.status === 'cancelled';
            const seatLimit = Number(ev.seatLimit) || 0;
            const confirmedCount = Number(ev.confirmedCount) || 0;
            const seatsLeft = Math.max(0, seatLimit - confirmedCount);
            const fillPercent =
              seatLimit > 0
                ? Math.min(100, Math.round((confirmedCount / seatLimit) * 100))
                : 100;

            const deadlineMs = ev.registrationDeadline
              ? new Date(ev.registrationDeadline).getTime()
              : null;
            const isDeadlinePassed = deadlineMs !== null && deadlineMs < now;
            const isClosingSoon =
              !isCancelled &&
              !isDeadlinePassed &&
              deadlineMs !== null &&
              deadlineMs - now <= HOURS_48_MS;
            const isFull = seatsLeft <= 0;
            const isFillingFast =
              !isCancelled &&
              !isDeadlinePassed &&
              !isFull &&
              seatLimit > 0 &&
              seatsLeft / seatLimit <= 0.2;

            const theme = getSocietyTheme(ev.society);
            const cardStyle = isCancelled
              ? 'bg-[#FFE4E6] text-[#4C0519] border-[#BE123C]'
              : theme.card;
            const mutedStyle = isCancelled ? 'text-[#881337]' : theme.muted;
            const panelStyle = isCancelled ? 'bg-white/75' : theme.panel;
            const trackStyle = isCancelled ? 'bg-[#BE123C]/15' : theme.track;
            const barStyle = isCancelled ? 'bg-[#BE123C]' : theme.bar;

            return (
              <article
                key={ev._id}
                className={`flex flex-col justify-between rounded-[28px] border-2 p-5 sm:p-6 ${cardStyle}`}
              >
                <div>
                  {/* R3: Impossible-to-miss cancelled or closed banner */}
                  {isCancelled && (
                    <div
                      role="status"
                      className="mb-3.5 rounded-2xl bg-[#BE123C] px-3.5 py-2 text-center text-xs font-extrabold uppercase tracking-wider text-white"
                    >
                      Event cancelled — editing locked
                    </div>
                  )}
                  {!isCancelled && isDeadlinePassed && (
                    <div
                      role="status"
                      className="mb-3.5 rounded-2xl bg-[#111111] px-3.5 py-2 text-center text-xs font-extrabold uppercase tracking-wider text-white"
                    >
                      Registration closed
                    </div>
                  )}

                  {/* Society Pill + Cues */}
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                        isCancelled ? 'bg-white text-[#111111]' : theme.pill
                      }`}
                    >
                      {ev.society?.name || 'Campus Society'}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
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
                  <h2 className="font-display text-2xl font-extrabold leading-tight">
                    {ev.title}
                  </h2>
                  <p className={`mt-1.5 line-clamp-2 text-sm leading-relaxed ${mutedStyle}`}>
                    {ev.description}
                  </p>

                  {/* Details Grid */}
                  <dl
                    className={`mt-4 grid gap-2 rounded-2xl p-3 text-xs sm:grid-cols-2 ${panelStyle}`}
                  >
                    <div>
                      <dt className={`text-[10px] font-bold uppercase tracking-wider ${mutedStyle}`}>
                        Starts
                      </dt>
                      <dd className="mt-0.5 font-bold">
                        {formatDateTime(ev.startsAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className={`text-[10px] font-bold uppercase tracking-wider ${mutedStyle}`}>
                        Venue
                      </dt>
                      <dd className="mt-0.5 truncate font-bold">{ev.venue}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className={`text-[10px] font-bold uppercase tracking-wider ${mutedStyle}`}>
                        Registration deadline
                      </dt>
                      <dd className="mt-0.5 font-bold">
                        {formatDateTime(ev.registrationDeadline)}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Fill Progress & Admin Actions */}
                <div className="mt-5">
                  <div className="mb-3">
                    <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs font-extrabold tabular-nums">
                      <span>
                        {confirmedCount} / {seatLimit} confirmed
                        {!isCancelled && ` · ${isFull ? 'Full' : `${seatsLeft} left`}`}
                      </span>
                      <span className={mutedStyle}>{fillPercent}% full</span>
                    </div>
                    <div
                      className={`h-2.5 w-full overflow-hidden rounded-full ${trackStyle}`}
                      role="progressbar"
                      aria-label="Seat fill progress"
                      aria-valuenow={fillPercent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barStyle}`}
                        style={{ width: `${fillPercent}%` }}
                      />
                    </div>
                  </div>

                  {isCancelled ? (
                    <p className="rounded-full bg-white/80 px-4 py-2.5 text-center text-xs font-extrabold text-[#881337]">
                      Cancelled events remain saved for student status records.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <button
                        type="button"
                        onClick={() => openEditModal(ev)}
                        className={`flex min-h-[44px] flex-1 cursor-pointer items-center justify-center rounded-full px-5 py-2 text-sm font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${theme.editBtn}`}
                      >
                        Edit event
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCancelError('');
                          setCancelTarget(ev);
                        }}
                        className={`flex min-h-[44px] flex-1 cursor-pointer items-center justify-center rounded-full border-2 px-5 py-2 text-sm font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${theme.cancelBtn}`}
                      >
                        Cancel event
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Subtle note matching backend behavior */}
      <p className="mt-6 text-center text-xs font-semibold text-[#444444]">
        This list shows upcoming active events from the server. After a refresh,
        cancelled events leave this feed, while registered students continue seeing
        them marked cancelled in My registrations.
      </p>

      {/* Edit Event Modal */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/65 p-4 backdrop-blur-xs"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeEditModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-event-title"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[28px] border-2 border-[#111111] bg-[#F4F4F0] p-5 text-[#111111] shadow-xl sm:p-7"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#9E1B55]">
                  {editTarget.society?.name || 'Campus Society'} (cannot be changed)
                </p>
                <h2
                  id="edit-event-title"
                  className="mt-0.5 font-display text-2xl font-extrabold leading-tight"
                >
                  Edit Event
                </h2>
              </div>
              <button
                type="button"
                disabled={savingEdit}
                onClick={closeEditModal}
                aria-label="Close edit modal"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-[#111111]/20 bg-white text-sm font-black hover:border-[#111111] disabled:opacity-50"
              >
                ✕
              </button>
            </div>

            {editError && (
              <div
                role="alert"
                className="mb-4 rounded-2xl border-2 border-[#C82828] bg-[#FFE4E6] px-4 py-3 text-xs font-extrabold text-[#4C0519]"
              >
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4" noValidate>
              {/* R2 Highlighted Capacity & Deadline Box */}
              <div className="rounded-2xl border-2 border-[#111111] bg-[#FFD426] p-4">
                <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[#111111]">
                  Capacity &amp; Deadline (R2)
                </p>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="edit-seat-limit"
                      className="mb-1 block text-xs font-extrabold text-[#111111]"
                    >
                      Seat limit (1–5000)
                    </label>
                    <input
                      id="edit-seat-limit"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={5000}
                      step={1}
                      required
                      value={editForm.seatLimit}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          seatLimit: e.target.value,
                        }))
                      }
                      className="min-h-[46px] w-full rounded-xl border-2 border-[#111111] bg-white px-3.5 py-2 text-sm font-extrabold tabular-nums text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#9E1B55]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-deadline"
                      className="mb-1 block text-xs font-extrabold text-[#111111]"
                    >
                      Registration deadline
                    </label>
                    <input
                      id="edit-deadline"
                      type="datetime-local"
                      required
                      max={editForm.startsAt || undefined}
                      value={editForm.registrationDeadline}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          registrationDeadline: e.target.value,
                        }))
                      }
                      className="min-h-[46px] w-full rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-xs font-extrabold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#9E1B55]"
                    />
                  </div>
                </div>

                {editDeadlineAfterStart && (
                  <p
                    role="alert"
                    className="mt-2.5 rounded-xl border-2 border-[#C82828] bg-white px-3 py-1.5 text-xs font-extrabold text-[#991B1B]"
                  >
                    Deadline cannot be after the event start time.
                  </p>
                )}
                {editSeatBelowConfirmed && (
                  <p className="mt-2.5 rounded-xl bg-white/90 px-3 py-1.5 text-xs font-extrabold text-[#991B1B]">
                    Heads up: {editTarget.confirmedCount} students are already
                    confirmed, which is above {editSeatParsed}. The server may reject
                    or close further registrations.
                  </p>
                )}
              </div>

              <div>
                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="edit-title"
                    className="text-sm font-extrabold text-[#111111]"
                  >
                    Event title
                  </label>
                  <span className="text-xs font-bold tabular-nums text-[#444444]">
                    {editForm.title.length} / 120
                  </span>
                </div>
                <input
                  ref={editTitleInputRef}
                  id="edit-title"
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={editForm.title}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className="min-h-[46px] w-full rounded-2xl border-2 border-[#111111]/15 bg-white px-4 py-2 text-sm font-semibold text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="edit-description"
                    className="text-sm font-extrabold text-[#111111]"
                  >
                    Description
                  </label>
                  <span className="text-xs font-bold tabular-nums text-[#444444]">
                    {editForm.description.length} / 2000
                  </span>
                </div>
                <textarea
                  id="edit-description"
                  rows={4}
                  required
                  minLength={10}
                  maxLength={2000}
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border-2 border-[#111111]/15 bg-white px-4 py-2.5 text-sm font-semibold text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="edit-starts-at"
                    className="mb-1 block text-sm font-extrabold text-[#111111]"
                  >
                    Starts at
                  </label>
                  <input
                    id="edit-starts-at"
                    type="datetime-local"
                    required
                    value={editForm.startsAt}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        startsAt: e.target.value,
                      }))
                    }
                    className="min-h-[46px] w-full rounded-2xl border-2 border-[#111111]/15 bg-white px-3 py-2 text-xs font-bold text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-venue"
                    className="mb-1 block text-sm font-extrabold text-[#111111]"
                  >
                    Venue
                  </label>
                  <input
                    id="edit-venue"
                    type="text"
                    required
                    value={editForm.venue}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        venue: e.target.value,
                      }))
                    }
                    className="min-h-[46px] w-full rounded-2xl border-2 border-[#111111]/15 bg-white px-4 py-2 text-sm font-semibold text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={closeEditModal}
                  className="min-h-[46px] cursor-pointer rounded-full border-2 border-[#111111]/20 bg-white px-5 py-2 text-sm font-extrabold text-[#111111] hover:border-[#111111] disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="min-h-[46px] cursor-pointer rounded-full bg-[#9E1B55] px-6 py-2 text-sm font-extrabold text-white transition-colors hover:bg-[#111111] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingEdit ? 'Saving changes...' : 'Save changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Event Confirmation Dialog (reuses Step 2 component) */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this event?"
        description={
          cancelTarget
            ? `"${cancelTarget.title}" (${cancelTarget.confirmedCount || 0} confirmed) will be marked cancelled and removed from the upcoming feed. Editing will be locked. Registered students will see an Event cancelled banner when they open My registrations.`
            : ''
        }
        confirmLabel="Yes, cancel event"
        cancelLabel="Keep event active"
        confirmVariant="danger"
        busy={cancelling}
        error={cancelError}
        onConfirm={handleConfirmCancelEvent}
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