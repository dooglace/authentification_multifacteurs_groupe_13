import { Link, useNavigate } from 'react-router-dom'
import Typewriter from '../components/Typewriter'
import LucideIcon from '../components/LucideIcon'
import { useAuth } from '../context/AuthContext'
import logoWhite from '../assets/logo-white.png'

const HERO_IMAGE = 'https://img.magnific.com/free-photo/top-view-friends-with-face-mask-concept_23-2148777445.jpg'

const PHRASES = [
  'Vos connexions, enfin sécurisées.',
  'Un code unique à chaque connexion.',
  'Par e-mail ou par WhatsApp, vous choisissez.',
  'Gardez un œil sur chaque accès à votre compte.',
]

const FEATURES = [
  { icon: 'shield', title: 'Double vérification', text: 'Mot de passe puis code à usage unique : personne n’entre à votre place.' },
  { icon: 'message', title: 'E-mail ou WhatsApp', text: 'Recevez votre code sur le canal que vous préférez, en quelques secondes.' },
  { icon: 'clock', title: 'Historique complet', text: 'Date, heure, appareil et adresse IP de chacune de vos connexions.' },
]

export default function Home() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <main className="home" style={{ '--hero-image': `url("${HERO_IMAGE}")` }}>
      <div className="home-bg" aria-hidden="true" />
      <span className="orb orb-a" aria-hidden="true" />
      <span className="orb orb-b" aria-hidden="true" />

      <header className="home-nav">
        <img src={logoWhite} alt="nFactors" />
        <div className="home-nav-actions">
          <Link to="/historique" className="nav-link"><LucideIcon name="history" size={17} /> Historique</Link>
          <button type="button" className="nav-btn" onClick={handleLogout}><LucideIcon name="logout" size={17} /> Se déconnecter</button>
        </div>
      </header>

      <section className="hero">
        <p className="hero-badge">
          <span className="dot" /> Session sécurisée
        </p>
        <p className="hero-greeting">Bonjour {user.prenom} {user.nom} 👋</p>
        <h1 className="hero-title">
          Bienvenue sur
          <br />
          <span className="gradient-text">notre plateforme</span>
        </h1>
        <p className="hero-typed" aria-label={PHRASES[0]}>
          <Typewriter phrases={PHRASES} />
        </p>

        <div className="hero-actions">
          <Link to="/historique" className="pill pill-solid">Voir vos historiques de connexions <LucideIcon name="arrow" size={17} /></Link>
          <button type="button" className="pill pill-ghost" onClick={handleLogout}><LucideIcon name="logout" size={17} /> Se déconnecter</button>
        </div>
      </section>

      <section className="features">
        {FEATURES.map((feature, i) => (
          <article className="feature" key={feature.title} style={{ '--i': i }}>
            <span className="feature-icon"><LucideIcon name={feature.icon} size={25} /></span>
            <h3>{feature.title}</h3>
            <p>{feature.text}</p>
          </article>
        ))}
      </section>
    </main>
  )
}
