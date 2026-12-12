import logo from '../assets/logo.png'

// Carte d'authentification en deux volets : présentation à gauche, formulaire violet à droite.
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <main className="stage">
      <span className="blob blob-a" aria-hidden="true" />
      <span className="blob blob-b" aria-hidden="true" />

      <section className="shell">
        <aside className="shell-intro">
          <img src={logo} alt="nFactors" className="shell-logo" />
          <h1 className="shell-claim">
            Vous pouvez vous sentir en sécurité sur notre plateforme.
          </h1>
          <p className="shell-sign">
            <b>nF</b>actor gère tout.
          </p>
        </aside>

        <div className="shell-panel">
          <header className="panel-head">
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </header>
          {children}
          {footer && <footer className="panel-foot">{footer}</footer>}
        </div>
      </section>
    </main>
  )
}
