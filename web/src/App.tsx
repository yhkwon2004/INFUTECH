import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './store'
import { connectLive, disconnectLive } from './live'
import Layout from './components/Layout'
import Login from './pages/Login'
import WardPage from './pages/WardPage'
import PatientsPage from './pages/PatientsPage'
import PolesPage from './pages/PolesPage'
import AlertsPage from './pages/AlertsPage'
import StatsPage from './pages/StatsPage'
import SettingsPage from './pages/SettingsPage'

export default function App() {
  const token = useAuth((s) => s.token)
  useEffect(() => {
    if (token) connectLive(); else disconnectLive()
  }, [token])
  if (!token) return <Login />
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<WardPage />} />
        <Route path="/patients" element={<PatientsPage />} />
        <Route path="/poles" element={<PolesPage />} />
        <Route path="/alerts" element={<AlertsPage />} />
        <Route path="/stats" element={<StatsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Layout>
  )
}
