import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Societies from './pages/Societies'

export default function App() {
  return (
    <div className="min-h-screen bg-pink-50">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/societies" element={<Societies />} />
          <Route path="*" element={<p className="text-gray-600">Page not found</p>} />
        </Routes>
      </main>
    </div>
  )
}