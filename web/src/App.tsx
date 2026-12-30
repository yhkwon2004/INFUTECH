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
import AppDownload from './pages/AppDownload'
import PatientLive from './pages/PatientLive'

export default function App() {
  const session = useAuth()
  useEffect(() => {
    if (!session.token || !session.user) return
    connectLive()
    return disconnectLive
  }, [session])
  // 환자 앱 설치 페이지는 로그인 없이 연다
  if (location.pathname === '/p') return <PatientLive />                    // 환자 바로 보기 (QR)
  if (location.pathname === '/app') return <AppDownload />
  if (location.pathname === '/app/dashboard') return <AppDownload kind="nurse" />
  if (!session.token || !session.user) return <Login />
  return (
    <Layout key={session.user.wardId + '/' + session.user.id}>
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
