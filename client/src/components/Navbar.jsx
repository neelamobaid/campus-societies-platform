import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../AuthContext'

export default function Navbar() {
  const { user, loading, logout } = useAuth()
  const { pathname } = useLocation()
  const isAdmin =
    user?.role === 'societyAdmin' || user?.role === 'superAdmin'

  function linkClass(path) {
    const active = pathname === path
    return `text-sm font-bold transition-colors ${
      active
        ? 'text-[#111111] underline decoration-[#9E1B55] decoration-2 underline-offset-4'
        : 'text-[#444444] hover:text-[#111111]'
    }`
  }

  return (
    <header className="sticky top-0 z-30 border-b-2 border-[#111111]/10 bg-[#F4F4F0]/90 backdrop-blur-md">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3.5 sm:px-6">
        <Link
          to="/"
          className="order-1 flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-[#111111]"
        >
          <span className="h-3.5 w-3.5 rounded-full bg-[#9E1B55]" aria-hidden="true" />
          <span>Campus Societies</span>
        </Link>

        <div className="order-3 flex w-full flex-wrap items-center gap-x-5 gap-y-1.5 sm:order-2 sm:mr-auto sm:ml-4 sm:w-auto">
          <Link to="/societies" className={linkClass('/societies')}>
            Societies
          </Link>
          {user && (
            <Link to="/registrations" className={linkClass('/registrations')}>
              My registrations
            </Link>
          )}
          {isAdmin && (
            <>
              <Link to="/admin/events" className={linkClass('/admin/events')}>
                Manage events
              </Link>
              <Link to="/admin/events/new" className={linkClass('/admin/events/new')}>
                Create event
              </Link>
            </>
          )}
        </div>

        <div className="order-2 flex items-center gap-3 text-sm sm:order-3">
          {loading ? null : user ? (
            <>
              <span className="hidden font-bold text-[#444444] sm:inline">
                {user.name}
              </span>
              <button
                onClick={logout}
                className="cursor-pointer rounded-full border-2 border-[#111111]/15 bg-white px-4 py-1.5 font-extrabold text-[#111111] transition-colors hover:border-[#111111]"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3 py-1.5 font-extrabold text-[#111111] transition-colors hover:text-[#9E1B55]"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-[#111111] px-4 py-2 font-extrabold text-white transition-colors hover:bg-[#9E1B55]"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}