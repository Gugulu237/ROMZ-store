import { Facebook, Instagram as LucideInstagram, Menu, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { cartTotalXaf, formatXaf, useCart } from '../store/cart'
import './Storefront.css'

const nav = [
  { to: '/', label: 'Home' },
  { to: '/menu', label: 'Menu' },
  { to: '/ice-creams', label: 'Build ice cream' },
  { to: '/offers', label: 'Combo packs' },
  { to: '/experience', label: 'Experience' },
  { to: '/contact', label: 'Find us' },
] as const

function TikTokIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.75a4.85 4.85 0 0 1-1.01-.06z"/>
    </svg>
  )
}

const socials = [
  { href: 'https://www.instagram.com/romz_icp?igsh=aGhkYWF1d3pvcWNo', label: 'Instagram', icon: LucideInstagram },
  { href: 'https://www.facebook.com/people/Romz-icecream-paradise/100027584606468/', label: 'Facebook', icon: Facebook },
  { href: 'https://www.tiktok.com/@icecreamparadise1', label: 'TikTok', icon: TikTokIcon },
] as const

export function SiteChrome({ children, brandName = 'ROMZ' }: { children: ReactNode; brandName?: string }) {
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const count = useCart((state) => state.lines.reduce((total, line) => total + line.qty, 0))
  const total = useCart((state) => cartTotalXaf(state.lines))
  const staff = pathname === '/admin' || pathname.startsWith('/admin/')
  const home = pathname === '/'
  const menuPage = ['/menu', '/gelatos', '/quickbites', '/desserts'].includes(pathname)
  const showMobileMenu = home || menuPage
  const showBagBar = count > 0 && (menuPage || home || pathname === '/experience')
  const header = useRef<HTMLElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [pathname])

  useEffect(() => {
    if (!menuOpen) return
    function outside(event: PointerEvent) {
      if (!header.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        menuButton.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [menuOpen])

  const links = nav.map(({ to, label }) => (
    <NavLink key={to} to={to} end onClick={() => setMenuOpen(false)}>{label}</NavLink>
  ))

  return (
    <div className={'store-shell' + (showBagBar ? ' store-has-bag-bar' : '')}>
      <a className="store-skip" href="#store-content" onClick={(event) => {
        event.preventDefault()
        document.getElementById('store-content')?.focus()
      }}>Skip to content</a>
      <header ref={header} className="store-header">
        <div className="store-width store-header-row">
          <Link to="/" aria-label={brandName + ' home'} onClick={() => setMenuOpen(false)}>
            <img className="store-wordmark" src="/brand/wordmark-red.svg" alt={brandName} width="116" height="48" />
          </Link>
          {staff ? <span className="store-staff-label">Staff only</span> : <>
            <nav className="store-nav" aria-label="Main navigation">{links}</nav>
            <div className="store-header-actions">
              <Link to="/order" className="store-bag" aria-label={`View bag, ${count} ${count === 1 ? 'item' : 'items'}`} onClick={() => setMenuOpen(false)}>
                <svg aria-hidden="true" width="26" height="26" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round">
                  <circle r="6" cx="18" cy="16" /><circle r="6" cx="30" cy="16" /><path d="M14 22 L24 44 L34 22 Z" />
                </svg>
                {count > 0 && <span className="store-count" aria-hidden="true">{count > 99 ? '99+' : count}</span>}
              </Link>
              {showMobileMenu && <button ref={menuButton} type="button" className="store-menu-toggle" aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={menuOpen} aria-controls="store-mobile-nav" onClick={() => setMenuOpen(!menuOpen)}>
                {menuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>}
            </div>
          </>}
        </div>
        <nav id="store-mobile-nav" className="store-mobile-nav" aria-label="Mobile navigation" hidden={!showMobileMenu || !menuOpen}>
          {links}
          <div className="store-mobile-categories">
            <NavLink to="/gelatos" onClick={() => setMenuOpen(false)}>Gelatos</NavLink>
            <NavLink to="/quickbites" onClick={() => setMenuOpen(false)}>Quick bites</NavLink>
            <NavLink to="/desserts" onClick={() => setMenuOpen(false)}>Desserts &amp; drinks</NavLink>
          </div>
        </nav>
      </header>
      <main id="store-content" tabIndex={-1} className={home ? 'store-content store-content-home' : 'store-content store-width'}>{children}</main>
      {home && <footer className="store-footer">
        <div className="store-width store-footer-row">
          <nav aria-label="Footer navigation"><Link to="/experience">Experience</Link><Link to="/contact">Find us</Link><Link to="/admin">Staff sign-in</Link></nav>
          <div className="store-socials">{socials.map((s) => <a key={s.label} href={s.href} target="_blank" rel="noreferrer" aria-label={s.label}><s.icon size={18} /></a>)}</div>
        </div>
      </footer>}
      {showBagBar && <aside className="store-bag-bar" aria-label="Current bag">
        <div className="store-bar-inner"><span>Your bag · {formatXaf(total)}</span><Link to="/order">View bag</Link></div>
      </aside>}
    </div>
  )
}
