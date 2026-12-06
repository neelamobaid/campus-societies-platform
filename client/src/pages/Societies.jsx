import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../AuthContext'

export default function Societies() {
  const { user } = useAuth()
  const [societies, setSocieties] = useState(null)
  const [followed, setFollowed] = useState(new Set())
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  // The list of societies is public
  useEffect(() => {
    api('/societies')
      .then(setSocieties)
      .catch((err) => setError(err.message))
  }, [])

  // Which ones I follow (only when logged in)
  useEffect(() => {
    if (!user) {
      setFollowed(new Set())
      return
    }
    api('/societies/following/mine')
      .then((list) => setFollowed(new Set(list.map((society) => society._id))))
      .catch((err) => setError(err.message))
  }, [user])

  async function toggleFollow(id) {
    setBusyId(id)
    setError('')
    try {
      const isFollowing = followed.has(id)
      await api(`/societies/${id}/follow`, { method: isFollowing ? 'DELETE' : 'POST' })
      setFollowed((current) => {
        const next = new Set(current)
        if (isFollowing) next.delete(id)
        else next.add(id)
        return next
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <h1 className="text-xl font-semibold text-purple-900">Societies</h1>
      <p className="mt-1 text-sm text-gray-600">
        Follow a society to see its events first in your feed.
      </p>

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {error}
        </p>
      )}

      {societies === null && !error && <p className="mt-6 text-gray-600">Loading...</p>}
      {societies && societies.length === 0 && (
        <p className="mt-6 text-gray-600">No societies yet.</p>
      )}

      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {societies?.map((society) => {
          const isFollowing = followed.has(society._id)
          return (
            <li key={society._id} className="flex flex-col rounded-2xl bg-white p-5 shadow-md">
              <h2 className="font-semibold text-purple-900">{society.name}</h2>
              <p className="mt-1 flex-1 text-sm text-gray-600">{society.description}</p>
              {user ? (
                <button
                  onClick={() => toggleFollow(society._id)}
                  disabled={busyId === society._id}
                  aria-pressed={isFollowing}
                  className={`mt-4 rounded-full px-4 py-1.5 text-sm font-medium disabled:opacity-60 ${
                    isFollowing
                      ? 'bg-purple-100 text-purple-900 hover:bg-purple-200'
                      : 'bg-purple-600 text-white hover:bg-purple-700'
                  }`}
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
              ) : (
                <Link to="/login" className="mt-4 text-sm text-purple-700 underline">
                  Log in to follow
                </Link>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}