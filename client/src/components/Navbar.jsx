import { Link } from 'react-router-dom'
import { useAuth } from '../AuthContext'

export default function Navbar() {
  const { user, loading, logout } = useAuth()

  return (
    <header className="sticky top-0 z-30 border-b-2 border-[#111111]/10 bg-[#F4F4F0]/90 backdrop-blur-md">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-5">
          <Link
            to="/"
            className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-[#111111]"
          >
            <span className="h-3.5 w-3.5 rounded-full bg-[#9E1B55]" aria-hidden="true" />
            <span>Campus Societies</span>
          </Link>
          <Link
            to="/societies"
            className="text-sm font-bold text-[#444444] transition-colors hover:text-[#111111]"
          >
            Societies
          </Link>
        </div>

        <div className="flex items-center gap-3 text-sm">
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