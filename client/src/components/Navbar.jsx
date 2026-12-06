import { Link } from 'react-router-dom'
import { useAuth } from '../AuthContext'

export default function Navbar() {
  const { user, loading, logout } = useAuth()

  return (
    <header className="bg-white shadow-sm">
      <nav className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-4">
            <Link to="/" className="text-lg font-semibold text-purple-900">
                Campus Societies
            </Link>
            <Link to="/societies" className="text-sm text-purple-900 hover:underline">
                Societies
            </Link>
        </div>
        <div className="flex items-center gap-4 text-sm">
          {loading ? null : user ? (
            <>
              <span className="text-gray-600">{user.name}</span>
              <button
                onClick={logout}
                className="rounded-full bg-purple-100 px-3 py-1 text-purple-900 hover:bg-purple-200"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-purple-900 hover:underline">
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-purple-600 px-4 py-1.5 text-white hover:bg-purple-700"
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