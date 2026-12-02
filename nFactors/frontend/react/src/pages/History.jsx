import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PanelLayout from '../components/PanelLayout'
import { useAuth } from '../context/AuthContext'
import { api, ApiError } from '../services/api'
import { describeDevice, splitDateTime, STATUS_LABELS } from '../utils/format'

export default function History() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .history()
      .then((data) => setRows(data.history))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Une erreur est survenue.'))
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <PanelLayout wide>
      <h1 className="panel-title">Historique de vos connexions</h1>

      {error && <div className="alert alert-error">{error}</div>}
      {!rows && !error && <p className="panel-note">Chargement…</p>}
      {rows && rows.length === 0 && <p className="panel-note">Aucune connexion enregistrée pour le moment.</p>}

      {rows && rows.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Heure</th>
                <th>Adresse de connexion (IP)</th>
                <th>Appareil</th>
                <th>Résultat</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const { date, time } = splitDateTime(r.created_at)
                const status = STATUS_LABELS[r.status] || { label: r.status, tone: 'info' }
                return (
                  <tr key={r.id}>
                    <td>{date}</td>
                    <td>{time}</td>
                    <td>{r.ip_address}</td>
                    <td>{describeDevice(r.user_agent)}</td>
                    <td>
                      <span className={`badge badge-${status.tone}`}>{status.label}</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="panel-actions panel-actions-row">
        <Link to="/" className="pill">← Retour à l’accueil</Link>
        <button type="button" className="pill" onClick={handleLogout}>Se déconnecter</button>
      </div>
    </PanelLayout>
  )
}
