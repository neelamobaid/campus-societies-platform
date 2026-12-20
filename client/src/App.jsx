import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Societies from './pages/Societies'
import MyRegistrations from './pages/MyRegistrations'
import CreateEvent from './pages/CreateEvent'
import AdminEvents from './pages/AdminEvents'

export default function App() {
  return (
    <div className="min-h-screen bg-[#F4F4F0] text-[#111111] font-sans">
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/societies" element={<Societies />} />
        <Route path="/registrations" element={<MyRegistrations />} />
        <Route path="/admin/events" element={<AdminEvents />} />
        <Route path="/admin/events/new" element={<CreateEvent />} />
        <Route
          path="*"
          element={
            <div className="mx-auto max-w-6xl px-4 py-16 text-center">
              <p className="font-display text-2xl font-extrabold text-[#111111]">
                Page not found
              </p>
            </div>
          }
        />
      </Routes>
    </div>
  )
}