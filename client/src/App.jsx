import { useEffect, useState } from 'react'

export default function App() {
  const [status, setStatus] = useState('checking...')

  useEffect(() => {
    fetch('/api/health')
      .then((response) => response.json())
      .then((data) => setStatus(data.status))
      .catch(() => setStatus('server not reachable'))
  }, [])

  return (
    <main className="min-h-screen bg-pink-50 flex items-center justify-center">
      <div className="rounded-2xl bg-white p-8 shadow-md text-center">
        <h1 className="text-2xl font-semibold text-purple-900">Campus Societies</h1>
        <p className="mt-2 text-gray-600">Server says: {status}</p>
      </div>
    </main>
  )
}