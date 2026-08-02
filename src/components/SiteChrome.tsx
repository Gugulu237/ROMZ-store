import { motion, AnimatePresence } from 'framer-motion'
import { LucideInstagram, Facebook, Menu, X, ShoppingBag, IceCreamBowl, IceCreamCone, Phone } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useCart } from '../store/cart'
import { useMemo } from 'react'
import { CartDrawer } from './CartDrawer'

const nav = [
  { to: '/', label: 'Home' },
  { to: '/menu', label: 'Full Menu' },
  { to: '/ice-creams', label: 'Build Ice Cream' },
  { to: '/experience', label: 'Experience' },
  { to: '/contact', label: 'Contact' },
] as const

const footerLinks = [
  { to: '/', label: 'Home' },
  { to: '/menu', label: 'Full Menu' },
  { to: '/ice-creams', label: 'Build Ice Cream' },
  { to: '/experience', label: 'Experience' },
  { to: '/contact', label: 'Contact' },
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

export function SiteChrome({
  children,
  brandName = 'Romz',
}: {
  children: React.ReactNode
  brandName?: string
}) {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const lines = useCart((s) => s.lines)
  const itemCount = useMemo(() => lines.reduce((s, l) => s + (l.qty || 0), 0), [lines])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  return (
    <div className="min-h-dvh overflow-x-hidden">
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/70 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2">
            <img
              src="/logoromz-removebg-preview.png"
              alt={brandName}
              width="307"
              height="131"
              className="h-20 w-auto object-contain"
            />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-1 md:flex">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  [
                    'tap-target inline-flex items-center rounded-full px-3 py-2 font-headline text-xs font-semibold tracking-tight transition-colors',
                    isActive
                      ? 'bg-romz-red text-white'
                      : 'text-romz-text-dark hover:text-romz-red',
                  ].join(' ')
                }
              >
                {n.label}
              </NavLink>
            ))}
            {/* Order button opens CartDrawer */}
            <button
              onClick={() => setCartOpen(true)}
              className="btn-blue relative ml-2 px-4 py-2 text-xs"
            >
              Order
              {itemCount > 0 && <CartBadge count={itemCount} />}
            </button>
          </nav>

          {/* Mobile: cart icon + hamburger */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              onClick={() => setCartOpen(true)}
              aria-label="Open cart"
              className="relative flex size-10 items-center justify-center rounded-full border border-gray-200"
            >
              <ShoppingBag size={17} />
              {itemCount > 0 && <CartBadge count={itemCount} />}
            </button>
            <button
              className="btn-ghost px-2 py-2"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? 'Close menu' : 'Open menu'}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile nav overlay */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="mobile-nav"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-white/90 backdrop-blur"
          >
            <div className="mx-auto flex h-full w-full max-w-6xl flex-col px-4 pb-10 pt-6 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between">
                <div className="font-headline text-lg font-bold text-romz-text-dark">
                  {brandName}
                </div>
                <button
                  className="btn-ghost px-3 py-2"
                  onClick={() => setOpen(false)}
                  aria-label="Close menu"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="mt-6 grid gap-2">
                {nav.map((n) => (
                  <NavLink
                    key={n.to}
                    to={n.to}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      [
                        'rounded-luxe border px-5 py-4 font-headline text-sm font-semibold transition-colors',
                        isActive
                          ? 'border-romz-red bg-romz-red text-white'
                          : 'border-romz-red/20 bg-white text-romz-text-dark hover:border-romz-red',
                      ].join(' ')
                    }
                  >
                    {n.label}
                  </NavLink>
                ))}
                {/* Order button in mobile nav */}
                <button
                  onClick={() => { setOpen(false); setCartOpen(true) }}
                  className="relative rounded-luxe border border-romz-red bg-romz-red px-5 py-4 text-left font-headline text-sm font-semibold text-white"
                >
                  Order
                  {itemCount > 0 && (
                    <span className="ml-2 inline-flex size-6 items-center justify-center rounded-full bg-white text-[11px] font-black text-romz-red">
                      {itemCount}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-8 sm:px-6 lg:px-8">
        {children}
      </div>

      <SiteFooter brandName={brandName} />

      <StickyCta
        activePath={pathname}
        itemCount={itemCount}
        onCartOpen={() => setCartOpen(true)}
      />

      {/* Global cart drawer */}
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  )
}

/* ── Cart Badge ── */
function CartBadge({ count }: { count: number }) {
  return (
    <AnimatePresence mode="wait">
      <motion.span
        key={count}
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.5, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 500, damping: 25 }}
        className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-white text-[11px] font-black text-romz-red shadow-lg border border-romz-red/10"
      >
        {count > 99 ? '99+' : count}
      </motion.span>
    </AnimatePresence>
  )
}

/* ── Footer ── */
function SiteFooter({ brandName }: { brandName: string }) {
  return (
    <footer className="pb-32" style={{ backgroundColor: '#FA012B' }}>
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-3">
          {/* Brand column */}
          <div>
            <img
              src="/optimized/romz-logo-marker.webp"
              alt={brandName}
              className="h-24 w-auto object-contain"
            />
            <p className="mt-3 text-sm leading-relaxed text-white/80">
              Bamenda's favourite spot for artisan ice cream, Italian gelato,
              shawarma, crispy bites, and handcrafted sweet treats. Come taste the difference.
            </p>
          </div>

          {/* Quick links */}
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.18em] text-white/60">
              Quick links
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {footerLinks.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  className="text-sm text-white/80 transition-colors hover:text-white"
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Socials */}
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.18em] text-white/60">
              Follow us
            </div>
            <div className="mt-4 flex gap-3">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={s.label}
                  className="flex size-10 items-center justify-center rounded-full border border-white/30 text-white/80 transition-colors hover:border-white hover:text-white"
                >
                  <s.icon size={16} />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-white/20 pt-6 text-center font-mono text-[11px] uppercase tracking-[0.18em] text-white/50">
          © {new Date().getFullYear()} Romz. All rights reserved.
        </div>
      </div>
    </footer>
  )
}

/* ── Sticky CTA ── */
function StickyCta({
  activePath,
  itemCount,
  onCartOpen,
}: {
  activePath: string
  itemCount: number
  onCartOpen: () => void
}) {
  const quickNav = [
    { to: '/', label: 'Home', brandIcon: '/favicon.png', active: activePath === '/' },
    { to: '/menu', label: 'Menu', icon: IceCreamBowl, active: activePath === '/menu' },
    { to: '/ice-creams', label: 'Build', icon: IceCreamCone, active: activePath === '/ice-creams' },
    { to: '/contact', label: 'Contact', icon: Phone, active: activePath === '/contact' },
  ] as const

  return (
    <motion.div
      initial={{ y: 24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="fixed bottom-3 left-0 right-0 z-40 mx-auto w-full max-w-6xl px-3 sm:bottom-4 sm:px-6 lg:px-8"
    >
      <div className="card overflow-hidden rounded-[2rem] border border-gray-200/80 bg-white/95 px-2 py-2 shadow-[0_18px_55px_rgba(26,26,26,0.14)] backdrop-blur-xl sm:px-3">
        <nav className="grid grid-cols-5 items-center gap-1" aria-label="Quick bottom navigation">
          {quickNav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              aria-label={item.label}
              className={[
                'group flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-2 font-headline text-[10px] font-semibold leading-none transition-all sm:text-[11px]',
                item.active
                  ? 'bg-romz-red text-white shadow-sm'
                  : 'text-romz-text-dark/55 hover:bg-romz-red/5 hover:text-romz-red',
              ].join(' ')}
            >
              {'brandIcon' in item ? (
                <span
                  className={[
                    'grid size-[22px] place-items-center rounded-full bg-white p-0.5 shadow-sm ring-1 transition-all',
                    item.active ? 'ring-white/80' : 'ring-romz-red/10 group-hover:ring-romz-red/30',
                  ].join(' ')}
                  aria-hidden="true"
                >
                  <img
                    src={item.brandIcon}
                    alt=""
                    className="size-full rounded-full object-contain"
                  />
                </span>
              ) : (
                <item.icon size={18} strokeWidth={2.4} />
              )}
              <span className="truncate">{item.label}</span>
            </Link>
          ))}

          <button
            onClick={onCartOpen}
            aria-label="Open order cart"
            className={[
              'group relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-2 font-headline text-[10px] font-semibold leading-none transition-all sm:text-[11px]',
              itemCount > 0
                ? 'bg-romz-red text-white shadow-sm'
                : 'text-romz-text-dark/55 hover:bg-romz-red/5 hover:text-romz-red',
            ].join(' ')}
          >
            <ShoppingBag size={18} strokeWidth={2.4} />
            Order
            {itemCount > 0 && <CartBadge count={itemCount} />}
          </button>
        </nav>
      </div>
    </motion.div>
  )
}
