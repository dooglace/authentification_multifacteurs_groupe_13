import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, History as HistoryIcon, LogOut, ShieldCheck } from 'lucide-react'
import AppLayout from '../components/AppLayout.jsx'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { formatDate, formatTime, parseDevice, statusMeta } from '../utils.js'
import logoWhite from '../assets/logo-white.png'

export default function Home() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [recent, setRecent] = useState(null)

  useEffect(() => {
    api.history(1, 5).then((r) => setRecent(r.data)).catch(() => setRecent([]))
  }, [])

  return (
    <AppLayout>
      <section className="hero">
        <div className="hero-frame">
          <img src={logoWhite} alt="" className="hero-logo" />
          <p className="hero-hello">Bonjour, {user.prenom} {user.nom}</p>
          <h1 className="hero-title">Bienvenue sur notre plateforme</h1>
          <p className="hero-sub">
            <ShieldCheck size={18} /> Votre session est protégée par une double vérification.
          </p>
          <div className="hero-actions">
            <Link to="/history" className="pill pill-lg">
              <HistoryIcon size={18} /> Voir vos historiques de connexions <ArrowRight size={16} />
            </Link>
            <button
              className="pill"
              onClick={async () => { await signOut(); navigate('/login', { replace: true }) }}
            >
              <LogOut size={16} /> Se déconnecter
            </button>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Activité récente</h2>
          <Link to="/history" className="link-soft">Tout voir</Link>
        </div>

        {recent === null && <div className="empty"><span className="spinner dark" /></div>}
        {recent && recent.length === 0 && <p className="empty">Aucune activité pour le moment.</p>}
        {recent && recent.length > 0 && (
          <ul className="activity">
            {recent.map((h) => {
              const s = statusMeta(h.status)
              return (
                <li key={h.id}>
                  <span className={`dot ${s.tone}`} aria-hidden="true" />
                  <div className="activity-main">
                    <b>{s.label}</b>
                    <small>{parseDevice(h.user_agent)} · {h.ip_address}</small>
                  </div>
                  <time dateTime={h.created_at}>{formatDate(h.created_at)} · {formatTime(h.created_at)}</time>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </AppLayout>
  )
}
