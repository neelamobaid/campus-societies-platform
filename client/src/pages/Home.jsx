import { useAuth } from '../AuthContext'

export default function Home() {
  const { user, loading } = useAuth()

  if (loading) return <p className="text-gray-600">Loading...</p>

  return (
    <div className="rounded-2xl bg-white p-6 shadow-md">
      <h1 className="text-xl font-semibold text-purple-900">
        {user ? `Welcome, ${user.name}` : 'Welcome to Campus Societies'}
      </h1>
      <p className="mt-2 text-gray-600">
        {user ? `You are signed in as: ${user.role}` : 'Log in or sign up to see events from your societies.'}
      </p>
    </div>
  )
}