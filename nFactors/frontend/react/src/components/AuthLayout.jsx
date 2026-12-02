import logo from '../assets/logo.png'

/** Carte à deux colonnes : présentation à gauche, formulaire violet à droite. */
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <main className="auth-page">
      <span className="orb orb-a" aria-hidden="true" />
      <span className="orb orb-b" aria-hidden="true" />
      <section className="auth-card">
        <div className="auth-brand">
          <img src={logo} alt="nFactors" />
          <h2>Vous pouvez vous sentir en sécurité sur notre plateforme.</h2>
          <p>
            <span>nF</span>actor gère tout.
          </p>
        </div>

        <div className="auth-form">
          <h1>{title}</h1>
          {subtitle && <p className="auth-subtitle">{subtitle}</p>}
          <div className="auth-body">{children}</div>
          {footer && <div className="auth-footer">{footer}</div>}
        </div>
      </section>
    </main>
  )
}
