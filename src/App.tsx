import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import BottomNav from './components/BottomNav'
import { requestPersistence, setSetting } from './db'
import { prefetchImages } from './lib/media'
import Home from './pages/Home'
import SessionStart from './pages/SessionStart'
import LiveSession from './pages/LiveSession'
import FinishSession from './pages/FinishSession'
import Progress from './pages/Progress'
import Planning from './pages/Planning'
import More from './pages/More'
import Program from './pages/Program'
import Backup from './pages/Backup'
import Safety from './pages/Safety'
import Claude from './pages/Claude'
import ProfilePage from './pages/Profile'

export default function App() {
  const { pathname } = useLocation()
  // Pendant une séance : plein écran, pas de barre de navigation
  const inSession = /^\/seance\/\d+/.test(pathname)

  useEffect(() => {
    requestPersistence().then((ok) => setSetting('persisted', ok))
    // Précharge les images des exercices pour la salle (une seule fois, si connecté)
    void prefetchImages()
  }, [])

  return (
    <div className="mx-auto min-h-dvh max-w-lg">
      <main className={inSession ? '' : 'pb-24'}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/seance" element={<SessionStart />} />
          <Route path="/seance/:id" element={<LiveSession />} />
          <Route path="/seance/:id/fin" element={<FinishSession />} />
          <Route path="/progres" element={<Progress />} />
          <Route path="/planning" element={<Planning />} />
          <Route path="/plus" element={<More />} />
          <Route path="/programme" element={<Program />} />
          <Route path="/sauvegarde" element={<Backup />} />
          <Route path="/securite" element={<Safety />} />
          <Route path="/claude" element={<Claude />} />
          <Route path="/profil" element={<ProfilePage />} />
        </Routes>
      </main>
      {!inSession && <BottomNav />}
    </div>
  )
}
