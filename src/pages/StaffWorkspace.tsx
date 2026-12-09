import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Helmet } from 'react-helmet-async'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { BarChart3, CalendarDays, Inbox, List, LogOut, Pencil, Trash2 } from 'lucide-react'
import { PARTY_OFFERS } from '../data/offers'
import { buildWhatsAppLink } from '../lib/whatsapp'
import { useAdmin, useStaffAccess, type AdminEvent, type OfferSettings } from '../store/admin'
import './StaffWorkspace.css'

type Branch = { name: string }

const staffTabs = [
  { path: 'menu', label: 'Menu', icon: List },
  { path: 'events', label: 'Events', icon: CalendarDays },
  { path: 'vip', label: 'VIP Inbox', icon: Inbox },
  { path: 'analytics', label: 'Analytics', icon: BarChart3 },
]

export function StaffWorkspace({ branches }: { branches: readonly Branch[] }) {
  const authed = useStaffAccess((state) => state.authed)
  return (
    <div className="staff-workspace">
      <Helmet><meta name="robots" content="noindex,nofollow" /></Helmet>
      {authed ? (
        <>
          <Routes>
            <Route path="menu" element={<MenuManager />} />
            <Route path="events" element={<EventManager branches={branches} />} />
            <Route path="vip" element={<VipInbox />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="menu-manager" element={<Navigate to="/admin/menu" replace />} />
            <Route path="event-manager" element={<Navigate to="/admin/events" replace />} />
            <Route path="vip-inbox" element={<Navigate to="/admin/vip" replace />} />
            <Route path="*" element={<Navigate to="/admin/menu" replace />} />
          </Routes>
          <nav className="staff-tabs" aria-label="Staff">
            <div>{staffTabs.map(({ path, label, icon: Icon }) => (
              <NavLink to={'/admin/' + path} key={path}>
                <Icon size={22} aria-hidden="true" />{label}
              </NavLink>
            ))}</div>
          </nav>
        </>
      ) : <StaffSignIn />}
    </div>
  )
}

function Heading({ eyebrow, title, signOut = true }: { eyebrow: string; title: string; signOut?: boolean }) {
  const logout = useStaffAccess((state) => state.logout)
  return (
    <>
      <Helmet><title>{title} | ROMZ Staff</title></Helmet>
      <div className="staff-heading">
        <div><p className="staff-label">{eyebrow}</p><h1>{title}</h1></div>
        {signOut && <button className="staff-icon" type="button" aria-label="Sign out" title="Sign out" onClick={logout}>
          <LogOut size={20} aria-hidden="true" />
        </button>}
      </div>
    </>
  )
}

function staffAccessError(error: unknown) {
  if (error instanceof Error && !(error instanceof DOMException)) return error.message
  return 'Unable to access staff settings. Allow this site to use browser storage and try again.'
}

function StaffSignIn() {
  const { setupRequired, checkSetup, setup, login } = useStaffAccess()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let active = true
    checkSetup().catch((cause: unknown) => { if (active) setError(staffAccessError(cause)) })
    return () => { active = false }
  }, [checkSetup, retry])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || setupRequired === null) return
    const data = new FormData(event.currentTarget)
    const code = String(data.get('passcode') ?? '')
    if (setupRequired && code !== data.get('confirm')) {
      setError('The passcodes do not match.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const ok = await (setupRequired ? setup(code) : login(code))
      if (!ok) setError(setupRequired ? 'Choose a passcode of 6–12 digits.' : 'Incorrect passcode. Try again.')
    } catch (cause) {
      setError(staffAccessError(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="staff-screen staff-sign-in">
      <Heading eyebrow="Staff" title={setupRequired ? 'Set up staff access' : 'Staff sign-in'} signOut={false} />
      {setupRequired === null ? (
        <div className="staff-fields" role="status">
          <p>{error || 'Checking staff access…'}</p>
          {error && <button type="button" className="staff-button" onClick={() => { setError(''); setRetry(retry + 1) }}>Try again</button>}
        </div>
      ) : (
        <form key={String(setupRequired)} onSubmit={submit} className="staff-fields" aria-busy={busy}>
          {setupRequired && <p className="staff-muted">Choose a 6–12 digit passcode for the staff workspace in this browser on this device.</p>}
          <label className="staff-label">{setupRequired ? 'New passcode' : 'Passcode'}
            <input type="password" name="passcode" inputMode="numeric" autoComplete={setupRequired ? 'new-password' : 'current-password'}
              required pattern={setupRequired ? '[0-9]{6,12}' : undefined} maxLength={12}
              placeholder={setupRequired ? 'Enter 6–12 digits' : 'Enter passcode'} aria-invalid={Boolean(error)}
              aria-describedby={error ? 'passcode-error' : undefined} onChange={() => setError('')} />
          </label>
          {setupRequired && <label className="staff-label">Confirm passcode
            <input type="password" name="confirm" inputMode="numeric" autoComplete="new-password" required
              pattern="[0-9]{6,12}" maxLength={12} placeholder="Re-enter passcode" onChange={() => setError('')} />
          </label>}
          {error && <p role="alert" id="passcode-error" className="staff-error">{error}</p>}
          <button type="submit" className="staff-button" disabled={busy}>
            {busy ? 'Please wait…' : setupRequired ? 'Create passcode' : 'Sign in'}
          </button>
        </form>
      )}
    </section>
  )
}

function SaveBar({ children, form, action, message }: { children: ReactNode; form: string; action: string; message: string }) {
  return (
    <div className="staff-save-bar"><div>
      <span aria-live="polite">{message || children}</span>
      <button className="staff-button" form={form} type="submit">{action}</button>
    </div></div>
  )
}

function MenuManager() {
  const settings = useAdmin((state) => state.offerSettings)
  const save = useAdmin((state) => state.saveOfferSettings)
  const [feedback, setFeedback] = useState('')
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const changes: OfferSettings = {}
    for (const pack of PARTY_OFFERS) {
      const priceXaf = Number(data.get(pack.slug + '-price'))
      if (!Number.isSafeInteger(priceXaf) || priceXaf < 0) {
        setFeedback('Enter a whole XAF price for each item.')
        return
      }
      const enabled = data.has(pack.slug + '-enabled')
      if (priceXaf !== (settings[pack.slug]?.priceXaf ?? pack.salePriceXaf) ||
          enabled !== (settings[pack.slug]?.enabled ?? true)) {
        changes[pack.slug] = { priceXaf, enabled }
      }
    }
    save(changes)
    setFeedback('Changes saved on this device.')
  }
  return (
    <section className="staff-screen staff-with-save">
      <Heading eyebrow="Menu items" title="Menu manager" />
      <form id="staff-menu" className="staff-content" onChange={() => setFeedback('')} onSubmit={submit}>
        <div className="staff-menu-row staff-menu-head staff-label" aria-hidden="true"><span>Item</span><span>Price (XAF)</span><span>On</span></div>
        {PARTY_OFFERS.map((pack) => (
          <div className="staff-menu-row" key={pack.slug}>
            <strong>{pack.title}</strong>
            <input type="number" name={pack.slug + '-price'} aria-label={pack.title + ' price'} required
              min="0" step="1" max={Number.MAX_SAFE_INTEGER} defaultValue={settings[pack.slug]?.priceXaf ?? pack.salePriceXaf} />
            <label className="staff-checkbox"><input type="checkbox" name={pack.slug + '-enabled'}
              aria-label={pack.title + ' available'} defaultChecked={settings[pack.slug]?.enabled ?? true} /></label>
          </div>
        ))}
      </form>
      <SaveBar form="staff-menu" action="Save changes" message={feedback}>{PARTY_OFFERS.length} menu items</SaveBar>
    </section>
  )
}

function EventManager({ branches }: { branches: readonly Branch[] }) {
  const events = useAdmin((state) => state.events)
  const upsert = useAdmin((state) => state.upsertEvent)
  const remove = useAdmin((state) => state.removeEvent)
  const [editing, setEditing] = useState<AdminEvent | null>(null)
  const [feedback, setFeedback] = useState('')
  const titleRef = useRef<HTMLInputElement>(null)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const title = String(data.get('title') ?? '').trim()
    if (!title) {
      titleRef.current?.focus()
      setFeedback('Enter an event name.')
      return
    }
    upsert({
      ...editing,
      id: editing?.id ?? (typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : 'event-' + Date.now()),
      title,
      dateISO: String(data.get('date')),
      branch: String(data.get('branch')),
      note: String(data.get('details') ?? '').trim(),
    })
    form.reset()
    setEditing(null)
    setFeedback('Event saved on this device.')
  }
  return (
    <section className="staff-screen staff-with-save">
      <Heading eyebrow="Events" title="Event manager" />
      <section className="staff-content">
        <h2 className="staff-label">Events list</h2>
        {events.length === 0 ? <p className="staff-muted staff-event-empty">No events yet.</p> : (
          <ul className="staff-records">{events.map((item) => <li key={item.id}>
            <div><strong>{item.title}</strong><p>{[item.dateISO, item.branch].filter(Boolean).join(' · ')}</p>{item.note && <p>{item.note}</p>}</div>
            <div className="staff-actions">
              <button type="button" className="staff-icon" aria-label={'Edit ' + item.title} onClick={() => { setEditing(item); setFeedback(''); requestAnimationFrame(() => titleRef.current?.focus()) }}><Pencil size={18}/></button>
              <button type="button" className="staff-icon" aria-label={'Remove ' + item.title} onClick={() => { remove(item.id); if (editing?.id === item.id) setEditing(null); setFeedback('Event removed.') }}><Trash2 size={18}/></button>
            </div>
          </li>)}</ul>
        )}
      </section>
      <form id="staff-event" className="staff-content staff-fields" key={editing?.id ?? 'new'} onSubmit={submit}
        onChange={() => setFeedback('')}>
        <h2 className="staff-label">{editing ? 'Edit event' : 'New event'}</h2>
        <label className="staff-label">Event name<input ref={titleRef} name="title" type="text" required placeholder="Event name" defaultValue={editing?.title} /></label>
        <label className="staff-label">Date<input name="date" type="date" required defaultValue={editing?.dateISO} /></label>
        <label className="staff-label">Branch<select name="branch" aria-label="Branch" defaultValue={editing?.branch || branches[0]?.name}>{branches.map((b) => <option key={b.name}>{b.name}</option>)}</select></label>
        <label className="staff-label">Details<textarea name="details" rows={3} placeholder="Short details" defaultValue={editing?.note} /></label>
        {editing && <button type="button" className="staff-link" onClick={() => setEditing(null)}>Cancel edit</button>}
      </form>
      <SaveBar form="staff-event" message={feedback} action="Save event">{events.length} {events.length === 1 ? 'event' : 'events'}</SaveBar>
    </section>
  )
}

function VipInbox() {
  const requests = useAdmin((state) => state.vipInbox)
  const update = useAdmin((state) => state.setVipStatus)
  return (
    <section className="staff-screen">
      <Heading eyebrow="Demo inbox" title="VIP inbox" />
      {!requests.length ? <div className="staff-empty">
        <Inbox size={40} strokeWidth={1.5} aria-hidden="true" /><strong>No messages</strong>
        <p>VIP messages will appear here.</p>
      </div> : (
        <ul className="staff-records staff-content">{requests.map((request) => (
          <li key={request.id}><div>
            <strong>{request.fullName}</strong><p>{[request.dateISO, request.event, request.table, request.bottle].filter(Boolean).join(' · ')}</p>
            {request.notes && <p>{request.notes}</p>}
            <div className="staff-actions">
              <label className="staff-label">Status<select aria-label={"Status for " + request.fullName} value={request.status} onChange={(event) => update(request.id, event.target.value as typeof request.status)}>
                <option value="new">New</option><option value="confirmed">Confirmed</option><option value="closed">Closed</option>
              </select></label>
              <a className="staff-link" target="_blank" rel="noreferrer" href={buildWhatsAppLink({phoneE164: '237620914886', message: `Confirm VIP booking for ${request.fullName} (${request.phone}) — ${request.bottle} on ${request.dateISO}`})}>WhatsApp</a>
            </div>
          </div></li>
        ))}</ul>
      )}
    </section>
  )
}

function Analytics() {
  return (
    <section className="staff-screen">
      <Heading eyebrow="Placeholder" title="Analytics" />
      <div className="staff-content staff-stats">
        {['Orders', 'Sales (XAF)', 'Top item'].map((label) => <div key={label} className="staff-stat">
          <h2 className="staff-label">{label}</h2><p aria-label="No recorded data">—</p>
        </div>)}
        <p className="staff-muted">Figures appear here once orders are recorded.</p>
      </div>
    </section>
  )
}
