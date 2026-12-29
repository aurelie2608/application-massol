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
  eye: (
    <Icon>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
    </Icon>
  ),
  eyeOff: (
    <Icon>
      <path d="M3 3l18 18M10.5 6.2A10.6 10.6 0 0 1 12 6c6.5 0 10 6 10 6a17.5 17.5 0 0 1-4.2 4.7M6.6 6.6A17.3 17.3 0 0 0 2 12s3.5 6 10 6c1.8 0 3.4-.4 4.8-1.1" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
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
        <svg viewBox="0 0 140 140" style={{ width: '100%', height: '100%' }} role="img" aria-label="Logo SARL Massol Stéphane">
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
          <text x="70" y="119" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="22" fontWeight="900" letterSpacing="4" fill="#24472E">MS</text>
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
  const [showPassword, setShowPassword] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)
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
       <CompanyIdentity /> 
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
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                required
                autoComplete="current-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Votre mot de passe"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                style={{ width: '100%', paddingRight: '42px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                style={{
                  position: 'absolute',
                  right: '10px',
                  background: 'transparent',
                  border: 'none',
                  padding: '4px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  color: 'inherit',
                  width: '28px',
                  height: '28px',
                }}
              >
                {showPassword ? icons.eyeOff : icons.eye}
              </button>
            </div>
          </label>
          <div style={{ textAlign: 'right', marginTop: '-6px', marginBottom: '8px' }}>
            <button
              type="button"
              onClick={() => setForgotOpen(!forgotOpen)}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                color: '#24472E',
                fontSize: '0.88rem',
                fontWeight: 600,
                textDecoration: 'underline',
                cursor: 'pointer',
              }}
            >
              Mot de passe oublié ?
            </button>
          </div>

          {forgotOpen && (
            <p
              style={{
                background: '#f2f7f3',
                border: '1px solid #c8dacb',
                borderRadius: '10px',
                padding: '10px 12px',
                fontSize: '0.88rem',
                color: '#24472E',
                marginBottom: '12px',
              }}
            >
              Contactez votre administrateur (<strong>Stéphane Massol</strong>) afin qu’il réinitialise votre mot de passe temporaire.
            </p>
          )}

          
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
      <CompanyIdentity compact />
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
      <div className="portal-grid">
        <button className="portal-card primary" onClick={() => onNavigate('hours')} type="button">
          <span className="portal-icon">{icons.clock}</span>
          <span><strong>Saisir mes heures</strong><small>Horaires, pause et temps clients</small></span>
        </button>
        <button className="portal-card secondary" onClick={() => onNavigate('detail')} type="button">
          <span className="portal-icon">{icons.calendar}</span>
          <span><strong>Saisir le détail de ma journée</strong><small>Notes et activités réalisées</small></span>
        </button>
        {user.role === 'administrator' && (
          <button className="portal-card admin" onClick={() => onNavigate('admin')} type="button">
            <span className="portal-icon">{icons.chart}</span>
            <span><strong>Tableau de bord global</strong><small>Consulter toutes les saisies</small></span>
          </button>
        )}
      </div>
    </section>
  )
}

function History({ entries, title = 'Mon historique' }: { entries: EntryView[]; title?: string }) {
  return (
    <section className="history-card">
      <div className="section-heading">
        <span className="eyebrow">SUIVI</span>
        <h3>{title}</h3>
      </div>
      {entries.length === 0 ? (
        <p className="empty-state">Aucune saisie enregistrée pour le moment.</p>
      ) : (
        <div className="history-list">
          {entries.map((entry) => (
            <article className="history-row" key={entry.id}>
              <time dateTime={entry.date}>{new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(`${entry.date}T12:00:00`))}</time>
              <span>{entry.startTime} – {entry.endTime}</span>
              <strong>{formatMinutes(entry.totalMinutes)}</strong>
              <small>{entry.details.map((detail) => detail.client).join(', ')}</small>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

function WorkHours({ entries, onCreated }: { entries: EntryView[]; onCreated: () => void }) {
  const today = useMemo(todayValue, [])
  const [date, setDate] = useState(today)
  const [startTime, setStartTime] = useState('08:30')
  const [endTime, setEndTime] = useState('17:30')
  const [breakMinutes, setBreakMinutes] = useState('60')
  const [details, setDetails] = useState<ClientLine[]>([{ client: '', minutes: '' }])
  const [dayDetail, setDayDetail] = useState('')
  const [message, setMessage] = useState('')
  const [pending, startTransition] = useTransition()

  const netMinutes = useMemo(() => {
    const [startHour, startMinute] = startTime.split(':').map(Number)
    const [endHour, endMinute] = endTime.split(':').map(Number)
    const total = endHour * 60 + endMinute - (startHour * 60 + startMinute) - Number(breakMinutes)
    return Number.isFinite(total) ? Math.max(0, total) : 0
  }, [startTime, endTime, breakMinutes])
  const clientMinutes = details.reduce((sum, detail) => sum + (Number(detail.minutes) || 0), 0)
  const matches = netMinutes > 0 && netMinutes === clientMinutes

  function submit(event: FormEvent) {
    event.preventDefault()
    setMessage('')
    startTransition(async () => {
      const result = await createTimeEntryAction({
        date,
        startTime,
        endTime,
        breakMinutes: Number(breakMinutes),
        details: details.map((detail) => ({ client: detail.client, minutes: Number(detail.minutes) })),
        dayDetail,
      })
      if (!result.success) return setMessage(result.error)
      onCreated()
      setDetails([{ client: '', minutes: '' }])
      setDayDetail('')
      setMessage('Votre saisie a bien été enregistrée.')
    })
  }

  return (
    <div className="workspace-grid">
      <form className="work-form" onSubmit={submit}>
        <div className="section-heading"><span className="eyebrow">SAISIE</span><h2>Saisir mes heures</h2></div>
        <label className="field">
          Date
          <input required min={today} type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
        <fieldset className="schedule-section">
          <legend>Horaire de travail</legend>
          <div className="schedule-grid">
            <label className="field">Heure de début<input required type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} /></label>
            <label className="field">Heure de fin<input required type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} /></label>
            <label className="field">Temps de pause <span>(minutes)</span><input required min="0" step="1" type="number" value={breakMinutes} onChange={(event) => setBreakMinutes(event.target.value)} /></label>
          </div>
          <div className="net-total"><span>Total net calculé</span><strong>{formatMinutes(netMinutes)}</strong></div>
        </fieldset>
        <div className="client-section">
          <div className="client-heading"><span>Répartition par client</span><button aria-label="Ajouter un client" onClick={() => setDetails([...details, { client: '', minutes: '' }])} type="button">{icons.plus}</button></div>
          {details.map((detail, index) => (
            <div className="client-row" key={index}>
              <input required aria-label="Nom du client" placeholder="Nom du client" value={detail.client} onChange={(event) => setDetails(details.map((item, itemIndex) => itemIndex === index ? { ...item, client: event.target.value } : item))} />
              <input required aria-label="Temps en minutes" min="1" placeholder="Minutes" type="number" value={detail.minutes} onChange={(event) => setDetails(details.map((item, itemIndex) => itemIndex === index ? { ...item, minutes: event.target.value } : item))} />
              <button aria-label="Supprimer ce client" disabled={details.length === 1} onClick={() => setDetails(details.filter((_, itemIndex) => itemIndex !== index))} type="button">{icons.close}</button>
            </div>
          ))}
          <p className={`time-check ${matches ? 'valid' : ''}`}>
            {matches ? `Répartition complète : ${clientMinutes} min.` : `${clientMinutes} min réparties sur ${netMinutes} min travaillées.`}
          </p>
        </div>
        <label className="field">Détail de la journée <span>(facultatif)</span><textarea placeholder="Travaux réalisés, déplacements, informations utiles…" rows={4} value={dayDetail} onChange={(event) => setDayDetail(event.target.value)} /></label>
        {message && <p className={message.includes('enregistrée') ? 'form-success' : 'form-error'} role="status">{message}</p>}
        <button className="primary-button" disabled={!matches || pending} type="submit">{pending ? 'Enregistrement…' : 'Enregistrer ma journée'}</button>
      </form>
      <History entries={entries} />
    </div>
  )
}

function DayDetail({ onGoToHours }: { onGoToHours: () => void }) {
  return (
    <section className="detail-card">
      <span className="eyebrow">DÉTAIL DE LA JOURNÉE</span>
      <h2>Ajoutez vos activités à votre saisie d’heures</h2>
      <p>Le détail de la journée est maintenant enregistré avec les horaires, la pause et la répartition client afin de conserver une seule fiche complète.</p>
      <button className="primary-button" onClick={onGoToHours} type="button">Ouvrir le formulaire de saisie</button>
    </section>
  )
}

function AdminDashboard({ entries }: { entries: EntryView[] }) {
  const [employee, setEmployee] = useState('')
  const [date, setDate] = useState('')
  const filtered = entries.filter((entry) => (!employee || entry.employeeName === employee) && (!date || entry.date === date))
  const total = filtered.reduce((sum, entry) => sum + entry.totalMinutes, 0)

  return (
    <section className="admin-dashboard">
      <div className="section-heading"><span className="eyebrow">ADMINISTRATION</span><h2>Tableau de bord global</h2></div>
      <div className="admin-summary"><span>Total filtré<strong>{formatMinutes(total)}</strong></span><span>Saisies<strong>{filtered.length}</strong></span></div>
      <div className="filter-bar">
        <label className="field">Employé<select value={employee} onChange={(event) => setEmployee(event.target.value)}><option value="">Tous les employés</option>{EMPLOYEE_NAMES.map((name) => <option key={name}>{name}</option>)}</select></label>
        <label className="field">Date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
        <button onClick={() => { setEmployee(''); setDate('') }} type="button">Effacer les filtres</button>
      </div>
      <div className="admin-table-wrap">
        <table>
          <thead><tr><th>Employé</th><th>Date</th><th>Horaire</th><th>Pause</th><th>Total net</th><th>Détail</th></tr></thead>
          <tbody>
            {filtered.map((entry) => (
              <tr key={entry.id}><td><strong>{entry.employeeName}</strong></td><td>{new Intl.DateTimeFormat('fr-FR').format(new Date(`${entry.date}T12:00:00`))}</td><td>{entry.startTime} – {entry.endTime}</td><td>{entry.breakMinutes} min</td><td><strong>{formatMinutes(entry.totalMinutes)}</strong></td><td>{entry.dayDetail || entry.details.map((detail) => `${detail.client} (${detail.minutes} min)`).join(', ')}</td></tr>
            ))}
            {filtered.length === 0 && <tr><td className="table-empty" colSpan={6}>Aucune saisie ne correspond aux filtres.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  )
}
export default function MassolApp({
  initialUser,
  initialEntries: entries,
  historyWarning,
}: {
  initialUser: AppUser | null
  initialEntries: EntryView[]
  historyWarning?: string
}) {
  const router = useRouter()
  const [page, setPage] = useState<Page>('home')
  const [pending, startTransition] = useTransition()

  if (!initialUser) return <LoginPage onSuccess={() => router.refresh()} />

  function logout() {
    startTransition(async () => {
      await logoutAction()
      router.refresh()
    })
  }

  return (
    <main className="app-shell">
      <AppHeader user={initialUser} onHome={() => setPage('home')} onLogout={logout} />
      <div className="app-content">
        {page !== 'home' && (
          <button className="back-button" onClick={() => setPage('home')} type="button">
            ← Retour à l’accueil
          </button>
        )}
        {historyWarning && (page === 'hours' || page === 'admin') && (
          <p className="form-error" role="status">
            {historyWarning}
          </p>
        )}
        {page === 'home' && <Home user={initialUser} onNavigate={setPage} />}
        {page === 'hours' && (
          <WorkHours
            entries={entries.filter((entry) => entry.employeeId === initialUser.id)}
            onCreated={() => router.refresh()}
          />
        )}
        {page === 'detail' && <DayDetail onGoToHours={() => setPage('hours')} />}
        {page === 'admin' && initialUser.role === 'administrator' && <AdminDashboard entries={entries} />}
      </div>
      {initialUser.mustChangePassword && <PasswordModal onSuccess={() => router.refresh()} />}
      {pending && <span className="sr-only">Déconnexion en cours</span>}
    </main>
  )
}

