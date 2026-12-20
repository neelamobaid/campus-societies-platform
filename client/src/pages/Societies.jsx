import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

const SOCIETY_THEMES = {
  cspBerry: {
    card: 'bg-[#9E1B55] text-white border-[#111111]/10',
    muted: 'text-white/90',
    badge: 'bg-white text-[#111111]',
    followBtn: 'bg-[#FFD426] text-[#111111] hover:bg-[#ffe066]',
    followingBtn: 'bg-white text-[#111111] hover:bg-[#F4F4F0]',
    dots: ['#9E1B55', '#F7963B', '#0F7C70'],
  },
  emcYellow: {
    card: 'bg-[#FFD426] text-[#111111] border-[#111111]/15',
    muted: 'text-[#3D3200]',
    badge: 'bg-[#111111] text-white',
    followBtn: 'bg-[#111111] text-white hover:bg-[#2a2a2a]',
    followingBtn: 'bg-white text-[#111111] ring-2 ring-[#111111] hover:bg-[#F4F4F0]',
    dots: ['#FFD426', '#6EC955', '#C82828', '#5CB3F2'],
  },
  emcBlue: {
    card: 'bg-[#5CB3F2] text-[#111111] border-[#111111]/15',
    muted: 'text-[#0B2D48]',
    badge: 'bg-[#111111] text-white',
    followBtn: 'bg-[#111111] text-white hover:bg-[#2a2a2a]',
    followingBtn: 'bg-white text-[#111111] ring-2 ring-[#111111] hover:bg-[#F4F4F0]',
    dots: ['#5CB3F2', '#FFD426', '#9E1B55'],
  },
  emcGreen: {
    card: 'bg-[#6EC955] text-[#111111] border-[#111111]/15',
    muted: 'text-[#13380A]',
    badge: 'bg-[#111111] text-white',
    followBtn: 'bg-[#111111] text-white hover:bg-[#2a2a2a]',
    followingBtn: 'bg-white text-[#111111] ring-2 ring-[#111111] hover:bg-[#F4F4F0]',
    dots: ['#6EC955', '#FFD426', '#5CB3F2'],
  },
  cspTeal: {
    card: 'bg-[#0F7C70] text-white border-[#111111]/10',
    muted: 'text-white/90',
    badge: 'bg-white text-[#111111]',
    followBtn: 'bg-[#FFD426] text-[#111111] hover:bg-[#ffe066]',
    followingBtn: 'bg-white text-[#111111] hover:bg-[#F4F4F0]',
    dots: ['#0F7C70', '#F7963B', '#9E1B55'],
  },
  cspOrange: {
    card: 'bg-[#F7963B] text-[#111111] border-[#111111]/15',
    muted: 'text-[#421F00]',
    badge: 'bg-[#111111] text-white',
    followBtn: 'bg-[#111111] text-white hover:bg-[#2a2a2a]',
    followingBtn: 'bg-white text-[#111111] ring-2 ring-[#111111] hover:bg-[#F4F4F0]',
    dots: ['#F7963B', '#9E1B55', '#0F7C70'],
  },
  emcRed: {
    card: 'bg-[#C82828] text-white border-[#111111]/10',
    muted: 'text-white/90',
    badge: 'bg-white text-[#111111]',
    followBtn: 'bg-white text-[#111111] hover:bg-[#F4F4F0]',
    followingBtn: 'bg-[#FFD426] text-[#111111] hover:bg-[#ffe066]',
    dots: ['#C82828', '#FFD426', '#5CB3F2'],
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

function getInitials(name = '?') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}

export default function Societies() {
  const { user, loading: authLoading } = useAuth();

  const [societies, setSocieties] = useState([]);
  const [followingIds, setFollowingIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [cardErrors, setCardErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState('');

  const loadSocieties = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api('/societies');
      setSocieties(Array.isArray(list) ? list : []);

      if (user) {
        try {
          const mine = await api('/societies/following/mine');
          const ids = new Set(
            (Array.isArray(mine) ? mine : []).map((soc) => soc._id)
          );
          setFollowingIds(ids);
        } catch (followErr) {
          setError(followErr.message || 'Could not load societies you follow.');
        }
      } else {
        setFollowingIds(new Set());
      }
    } catch (err) {
      setError(err.message || 'Could not load societies.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      loadSocieties();
    }
  }, [authLoading, loadSocieties]);

  async function handleToggleFollow(society) {
    const isFollowing = followingIds.has(society._id);
    setBusyId(society._id);
    setCardErrors((prev) => ({ ...prev, [society._id]: '' }));
    setStatusMessage('');

    try {
      await api(`/societies/${society._id}/follow`, {
        method: isFollowing ? 'DELETE' : 'POST',
      });

      setFollowingIds((prev) => {
        const next = new Set(prev);
        if (isFollowing) {
          next.delete(society._id);
        } else {
          next.add(society._id);
        }
        return next;
      });

      setStatusMessage(
        isFollowing
          ? `Unfollowed ${society.name}.`
          : `Following ${society.name} — their events will appear first in your feed.`
      );
    } catch (err) {
      setCardErrors((prev) => ({
        ...prev,
        [society._id]: err.message || 'Could not update follow status.',
      }));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-5 sm:px-6 sm:pt-7">
      {/* Bento Hero Banner */}
      <section className="mb-5 flex flex-col justify-between gap-4 rounded-[28px] bg-[#111111] p-6 text-white sm:flex-row sm:items-end sm:p-7">
        <div>
          <div className="mb-2.5 flex items-center gap-1.5" aria-hidden="true">
            <span className="h-3 w-3 rounded-full bg-[#9E1B55]" />
            <span className="h-3 w-3 rounded-full bg-[#FFD426]" />
            <span className="h-3 w-3 rounded-full bg-[#6EC955]" />
            <span className="h-3 w-3 rounded-full bg-[#5CB3F2]" />
            <span className="ml-1.5 text-xs font-bold uppercase tracking-wider text-white/75">
              Directory
            </span>
          </div>
          <h1 className="font-display text-3xl font-extrabold leading-tight text-[#FFD426] sm:text-4xl">
            Campus Societies
          </h1>
          <p className="mt-2 max-w-lg text-sm font-medium text-white/85">
            Follow societies you care about so their upcoming events and deadlines show up first in your feed.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-full bg-[#FFD426] px-5 py-2 text-sm font-extrabold text-[#111111] transition-colors hover:bg-[#ffe066]"
        >
          Back to event feed
        </Link>
      </section>

      {/* Immediate feedback banner */}
      {statusMessage && (
        <div
          role="status"
          className="mb-5 flex items-start justify-between gap-3 rounded-[24px] border-2 border-[#111111] bg-[#6EC955] px-5 py-3.5 text-sm font-extrabold text-[#111111]"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage('')}
            aria-label="Dismiss status message"
            className="shrink-0 cursor-pointer rounded-full bg-[#111111]/10 px-2 py-0.5 text-xs font-black hover:bg-[#111111]/20"
          >
            ✕
          </button>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div
          role="alert"
          className="mb-5 flex flex-col items-start justify-between gap-3 rounded-[28px] border-2 border-[#C82828] bg-[#FFE4E6] p-5 text-sm text-[#4C0519] sm:flex-row sm:items-center"
        >
          <p className="font-bold">{error}</p>
          <button
            type="button"
            onClick={loadSocieties}
            className="min-h-[42px] cursor-pointer rounded-full bg-[#C82828] px-5 py-2 text-xs font-extrabold text-white hover:bg-[#a61d1d]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading state */}
      {loading || authLoading ? (
        <div
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
          aria-busy="true"
        >
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-52 animate-pulse rounded-[28px] bg-[#111111]/10"
            />
          ))}
        </div>
      ) : societies.length === 0 ? (
        /* Empty state */
        <div className="rounded-[28px] border-2 border-dashed border-[#111111]/25 bg-white px-6 py-14 text-center">
          <h2 className="font-display text-2xl font-extrabold text-[#111111]">
            No societies listed yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm font-medium text-[#444444]">
            Once societies are added by an admin, they will appear here so you can follow them.
          </p>
        </div>
      ) : (
        /* Bento Societies Grid */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {societies.map((soc) => {
            const theme = getSocietyTheme(soc);
            const isFollowing = followingIds.has(soc._id);
            const isBusy = busyId === soc._id;

            return (
              <article
                key={soc._id}
                className={`flex flex-col justify-between rounded-[28px] border-2 p-5 transition-transform duration-150 hover:-translate-y-0.5 sm:p-6 ${theme.card}`}
              >
                <div>
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <div
                      className={`inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-xs font-extrabold ${theme.badge}`}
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
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F4F4F0] text-[10px] font-black text-[#111111]"
                        >
                          {getInitials(soc.name)}
                        </span>
                      )}
                      <span aria-hidden="true" className="flex items-center gap-0.5">
                        {theme.dots.map((hex) => (
                          <span
                            key={hex}
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                    </div>

                    {isFollowing && (
                      <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#111111]">
                        Following
                      </span>
                    )}
                  </div>

                  <h2 className="font-display text-2xl font-extrabold leading-tight">
                    {soc.name}
                  </h2>
                  <p className={`mt-2 text-sm leading-relaxed ${theme.muted}`}>
                    {soc.description}
                  </p>
                </div>

                <div className="mt-5">
                  {cardErrors[soc._id] && (
                    <p
                      role="alert"
                      className="mb-3 rounded-2xl border-2 border-[#C82828] bg-white px-3.5 py-2 text-xs font-bold text-[#991B1B]"
                    >
                      {cardErrors[soc._id]}
                    </p>
                  )}

                  {!user ? (
                    <Link
                      to="/login"
                      className={`flex min-h-[44px] w-full items-center justify-center rounded-full px-5 py-2 text-sm font-extrabold transition-colors ${theme.followBtn}`}
                    >
                      Log in to follow
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleFollow(soc)}
                      className={`flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-full px-5 py-2 text-sm font-extrabold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                        isFollowing ? theme.followingBtn : theme.followBtn
                      }`}
                    >
                      {isBusy
                        ? isFollowing
                          ? 'Unfollowing...'
                          : 'Following...'
                        : isFollowing
                        ? '✓ Following (tap to unfollow)'
                        : '+ Follow society'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}