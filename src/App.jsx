import { Route, Routes } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import LandingPage from './pages/LandingPage'
import Dashboard from './pages/Dashboard'
import Tasks from './pages/Tasks'
import Calendar from './pages/Calendar'
import Schedule from './pages/Schedule'
import Focus from './pages/Focus'
import Grades from './pages/Grades'
import Habits from './pages/Habits'
import Finances from './pages/Finances'
import Notes from './pages/Notes'
import Resources from './pages/Resources'
import Library from './pages/Library'
import Learning from './pages/Learning'
import Profile from './pages/Profile'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route element={<AppShell />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/calendar" element={<Calendar />} />
        <Route path="/schedule" element={<Schedule />} />
        <Route path="/focus" element={<Focus />} />
        <Route path="/grades" element={<Grades />} />
        <Route path="/habits" element={<Habits />} />
        <Route path="/finances" element={<Finances />} />
        <Route path="/notes" element={<Notes />} />
        <Route path="/resources" element={<Resources />} />
        <Route path="/library" element={<Library />} />
        <Route path="/learning" element={<Learning />} />
        <Route path="/profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
