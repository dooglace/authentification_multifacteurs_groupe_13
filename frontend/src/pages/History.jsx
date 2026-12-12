import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react'
import AppLayout from '../components/AppLayout.jsx'
import { api, ApiError } from '../api.js'
import { formatDate, formatTime, parseDevice, statusMeta } from '../utils.js'

export default function History() {
  const [page, setPage] = useState(1)
  const [rows, setRows] = useState(null)
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setRows(null)
    api.history(page, 10)
      .then((r) => {
        if (cancelled) return
        setRows(r.data)
        setMeta(r.meta)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof ApiError ? err.message : "Impossible de charger l'historique.")
        setRows([])
      })
    return () => { cancelled = true }
  }, [page])

  return (
    <AppLayout>
      <div className="page-head">
        <Link to="/home" className="back"><ArrowLeft size={18} /> Accueil</Link>
        <h1>Historique des connexions</h1>
        <p>{meta.total} événement{meta.total > 1 ? 's' : ''} enregistré{meta.total > 1 ? 's' : ''} sur votre compte.</p>
      </div>

      <section className="card flush">
        {error && <div className="alert bad" role="alert">{error}</div>}
        {rows === null && <div className="empty"><span className="spinner dark" /></div>}
        {rows && rows.length === 0 && !error && <p className="empty">Aucune connexion enregistrée.</p>}

        {rows && rows.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Heure</th>
                  <th>Adresse IP</th>
                  <th>Appareil</th>
                  <th>Résultat</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((h) => {
                  const s = statusMeta(h.status)
                  return (
                    <tr key={h.id}>
                      <td data-label="Date">{formatDate(h.created_at)}</td>
                      <td data-label="Heure">{formatTime(h.created_at)}</td>
                      <td data-label="Adresse IP"><code>{h.ip_address}</code></td>
                      <td data-label="Appareil" title={h.user_agent}>{parseDevice(h.user_agent)}</td>
                      <td data-label="Résultat"><span className={`badge ${s.tone}`}>{s.label}</span></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {meta.last_page > 1 && (
          <nav className="pager" aria-label="Pagination">
            <button className="btn-ghost dark" onClick={() => setPage((p) => p - 1)} disabled={page <= 1}>
              <ChevronLeft size={16} /> Précédent
            </button>
            <span>Page {meta.current_page} / {meta.last_page}</span>
            <button className="btn-ghost dark" onClick={() => setPage((p) => p + 1)} disabled={page >= meta.last_page}>
              Suivant <ChevronRight size={16} />
            </button>
          </nav>
        )}
      </section>
      <p className="note">En développement, l'adresse IP affichée est 127.0.0.1 (votre propre machine).</p>
    </AppLayout>
  )
}
