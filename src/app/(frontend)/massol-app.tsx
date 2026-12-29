'use client'

import { useRouter } from 'next/navigation'
import { FormEvent, ReactNode, useMemo, useState, useTransition } from 'react'
import { EMPLOYEE_NAMES } from '@/lib/employees'
import type { EntryView } from '@/lib/entry-view'
import {
  changePasswordAction,
  createTimeEntryAction,
  loginAction,
  logoutAction,
} from './actions'

type AppUser = {
  id: string
  name: string
  role: 'employee' | 'administrator'
  mustChangePassword: boolean
}

type Page = 'home' | 'hours' | 'detail' | 'admin'
type ClientLine = { client: string; minutes: string }

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      {children}
    </svg>
  )
}

const icons = {
  clock: (
    <Icon>
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 7.5V12l3 2" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </Icon>
  ),
  calendar: (
    <Icon>
      <rect x="3.5" y="5.5" width="17" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.7" />
      <path d="M7.5 3.5v4M16.5 3.5v4M3.5 10h17" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
    </Icon>
  ),
  chart: (
    <Icon>
      <path d="M5 19V11M12 19V5M19 19v-6" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
    </Icon>
  ),
  plus: (
    <Icon>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
    </Icon>
  ),
  close: (
    <Icon>
      <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </Icon>
  ),
}

function todayValue() {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

function formatMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return `${hours} h ${String(rest).padStart(2, '0')}`
}

function CompanyIdentity({ compact = false }: { compact?: boolean }) {
  const cls = compact ? 'company-identity compact' : 'company-identity'
  const logoSize = compact ? '44px' : 'clamp(76px, 22vw, 108px)'

  return (
    <div className={cls}>
      <div
        className="company-image"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'transparent',
          boxShadow: 'none',
          border: 'none',
          width: logoSize,
          height: logoSize,
          flexShrink: 0,
        }}
      >
        <svg
          viewBox="0 0 140 140"
          style={{ width: '100%', height: '100%' }}
          role="img"
          aria-label="Logo SARL Massol Stéphane"
        >
          <defs>
            <mask id="massol-logo-cutout">
              <rect x="0" y="0" width="140" height="140" fill="white" />
              <circle cx="84" cy="72" r="7.5" fill="black" />
              <circle cx="44" cy="74" r="5" fill="black" />
              <line x1="42" y1="59" x2="62" y2="59" stroke="black" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="104" y1="65" x2="115" y2="68" stroke="black" strokeWidth="1.6" />
            </mask>
          </defs>

          <rect x="6" y="6" width="128" height="128" rx="28" fill="transparent" stroke="#24472E" strokeWidth="4.5" />
          <rect x="13" y="13" width="114" height="114" rx="22" fill="none" stroke="#24472E" strokeWidth="1.2" strokeOpacity="0.35" />

          <rect x="73" y="25" width="7" height="5" rx="2" fill="#D97706" />
          <line x1="76.5" y1="30" x2="76.5" y2="33" stroke="#24472E" strokeWidth="2.5" />

          <path d="M26 54 Q45 31 68 38 L66 44 Q47 38 32 58 Z" fill="#24472E" />
          <path d="M22 57 L32 51 L34 59 Z" fill="#24472E" />

          <path d="M62 52 V37 L59 34" fill="none" stroke="#24472E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

          <path d="M68 34 H90 L97 53 H68 Z" fill="transparent" stroke="#24472E" strokeWidth="3.5" strokeLinejoin="round" />
          <line x1="81" y1="34" x2="83" y2="53" stroke="#24472E" strokeWidth="2" />

          <g mask="url(#massol-logo-cutout)">
            <path d="M35 53 H99 L104 68 H32 Z" fill="#24472E" />
            <path d="M101 59 L120 71 H99 Z" fill="#24472E" />
            <circle cx="84" cy="72" r="14" fill="#24472E" />
            <circle cx="44" cy="74" r="10.5" fill="#24472E" />
          </g>

          <circle cx="84" cy="72" r="3" fill="#24472E" />
          <circle cx="44" cy="74" r="2" fill="#24472E" />

          <path d="M24 92 Q70 84 116 92" fill="none" stroke="#24472E" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M34 98 Q70 92 106 98" fill="none" stroke="#537A42" strokeWidth="2" strokeLinecap="round" />

          <text
            x="70"
            y="119"
            textAnchor="middle"
            fontFamily="Arial, Helvetica, sans-serif"
            fontSize="22"
            fontWeight="900"
            letterSpacing="4"
            fill="#24472E"
          >
            MS
          </text>
        </svg>
      </div>
      <h1 style={{ fontSize: compact ? 'clamp(1rem, 4.2vw, 1.3rem)' : 'clamp(1.35rem, 6vw, 2rem)' }}>
        SARL MASSOL <strong>Stéphane</strong>
      </h1>
    </div>
  )
}

function LoginPage({ onSuccess }: { onSuccess: () => void }) {
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    startTransition(async () => {
      const result = await loginAction(name, password)
      if (!result.success) return setError(result.error)
      onSuccess()
    })
  }

  return (
    <main className="login-page">
      <section className="login-visual">
        
      </section>
      <section className="login-panel">
        <form className="login-card" onSubmit={submit}>
          <span className="eyebrow">ACCÈS MEMBRE</span>
          <h2>Se connecter</h2>
          <p>Utilisez vos identifiants pour accéder à votre espace de travail.</p>
          <label>
            Nom d’utilisateur
            <select required autoComplete="username" value={name} onChange={(event) => setName(event.target.value)}>
              <option value="">Sélectionner votre nom</option>
              {EMPLOYEE_NAMES.map((employee) => <option key={employee}>{employee}</option>)}
            </select>
          </label>
          <label>
            Mot de passe
            <input
              required
              autoComplete="current-password"
              type="password"
              placeholder="Votre mot de passe"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button" disabled={pending} type="submit">
            {pending ? 'Connexion…' : 'Accéder à mon espace'}
          </button>
          <small>Première connexion : utilisez le mot de passe temporaire communiqué.</small>
        </form>
      </section>
    </main>
  )
}

function PasswordModal({ onSuccess }: { onSuccess: () => void }) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    startTransition(async () => {
      const result = await changePasswordAction(password, confirmation)
      if (!result.success) return setError(result.error)
      onSuccess()
    })
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <section aria-labelledby="password-title" aria-modal="true" className="password-modal" role="dialog">
        <span className="eyebrow">PREMIÈRE CONNEXION</span>
        <h2 id="password-title">Créez votre mot de passe personnel</h2>
        <p>Cette étape est obligatoire avant d’accéder à l’application.</p>
        <form onSubmit={submit}>
          <label>
            Nouveau mot de passe
            <input required minLength={10} autoComplete="new-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          <label>
            Confirmer le mot de passe
            <input required minLength={10} autoComplete="new-password" type="password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
          </label>
          <small>10 caractères minimum. N’utilisez pas le mot de passe temporaire.</small>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button" disabled={pending} type="submit">
            {pending ? 'Enregistrement…' : 'Enregistrer et continuer'}
          </button>
        </form>
      </section>
    </div>
  )
}

function AppHeader({ user, onHome, onLogout }: { user: AppUser; onHome: () => void; onLogout: () => void }) {
  return (
    <>
      
      <div className="session-card">
        <span className="avatar">{user.name.slice(0, 2).toLocaleUpperCase('fr')}</span>
        <span><strong>{user.name}</strong><small>{user.role === 'administrator' ? 'Administrateur' : 'Employé'}</small></span>
        <button onClick={onHome} type="button">Accueil</button>
        <button onClick={onLogout} type="button">Déconnexion</button>
      </div>
    </>
  )
}

function Home({ user, onNavigate }: { user: AppUser; onNavigate: (page: Page) => void }) {
  return (
    <section className="home-content">
      <span className="eyebrow">BONJOUR {user.name.toLocaleUpperCase('fr')}</span>
      <h2>Que souhaitez-vous faire aujourd’hui&nbsp;?</h2>
