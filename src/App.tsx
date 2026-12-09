import type React from 'react'
import { Helmet, HelmetProvider } from 'react-helmet-async'
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { SiteChrome } from './components/SiteChrome'
import { PARTY_OFFERS } from './data/offers'
import { buildWhatsAppLink } from './lib/whatsapp'
import { formatXaf, useCart } from './store/cart'
import { lazy, Suspense, useState, useRef, useEffect } from 'react'
import { loadGoogleMaps } from './lib/gmaps'
import { useForm } from 'react-hook-form'
import { useAdmin } from './store/admin'
import { ArrowRight, CakeSlice, ChevronDown, IceCreamBowl, IceCreamCone, MapPin, Sandwich, ShoppingBag, Scooter, X } from 'lucide-react'

const MenuPage = lazy(() => import('./pages/MenuPage').then((module) => ({ default: module.MenuPage })))

const ROMZ_BRANCHES = [
  {
    name: 'S-Bend Mile 3',
    area: 'Mile 3, Nkwen · Bamenda',
    phone: '237682299735',
    googleBusinessUrl: 'https://share.google/PQLIMIWZViqbU3kl3',
    lng: 10.1757678,
    lat: 5.9732822,
  },
  {
    name: 'Sonac Street',
    area: 'Sonac Street · Bamenda',
    phone: '237650381612',
    googleBusinessUrl: 'https://share.google/qVKe3YRqcK56VjmOZ',
    lng: 10.1533575,
    lat: 5.9611921,
  },
]

function getDeliveryEta(dest: google.maps.LatLng, cb: (text: string) => void) {
  new google.maps.DistanceMatrixService().getDistanceMatrix(
    {
      origins: ROMZ_BRANCHES.map(b => new google.maps.LatLng(b.lat, b.lng)),
      destinations: [dest],
      travelMode: google.maps.TravelMode.DRIVING,
    },
    (res, status) => {
      if (status !== 'OK' || !res) return
      let bestSecs = Infinity
      let bestText = ''
      res.rows.forEach(row => {
        const el = row.elements[0]
        if (el.status === 'OK' && el.duration.value < bestSecs) {
          bestSecs = el.duration.value
          bestText = `~${el.duration.text} · ${el.distance.text}`
        }
      })
      if (bestText) cb(bestText)
    }
  ).catch(() => { /* ETA is optional when routing is unavailable. */ })
}



export default function App() {
  return (
    <HelmetProvider>
      <Helmet
        defaultTitle="ROMZ | Ice Cream, Gelato & Fast Food in Bamenda"
        htmlAttributes={{ lang: 'en' }}
      >
        <link rel="icon" type="image/svg+xml" href="/brand/logomark-red.svg" />
      </Helmet>
      <BrowserRouter>
        <div className="min-h-dvh bg-white font-sans text-romz-text-dark">
          <Routes>
            <Route index element={<Home />} />
            <Route element={(
              <Suspense fallback={<div role="status" className="grid min-h-dvh place-items-center text-sm text-romz-text-gray">Loading menu...</div>}>
                <Outlet />
              </Suspense>
            )}>
              <Route path="/menu" element={<MenuPage key="all" />} />
              <Route path="/gelatos" element={<MenuPage key="gelatos" page="gelatos" />} />
              <Route path="/quickbites" element={<MenuPage key="quick-bites" page="quick-bites" />} />
              <Route path="/desserts" element={<MenuPage key="desserts" page="desserts" />} />
            </Route>
            <Route path="/ice-creams" element={<IceCreamsPage />} />
            <Route path="/offers" element={<OffersPage />} />
            <Route path="/offers/:offerSlug" element={<OfferPage />} />
            <Route path="/experience" element={<Experience />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/admin/*" element={<AdminShell />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </BrowserRouter>
    </HelmetProvider>
  )
}

function PageShell({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  const siteOrigin = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '')
  const canonicalUrl = `${siteOrigin}${window.location.pathname}`

  return (
    <SiteChrome brandName="Romz">
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:image" content={`${siteOrigin}/optimized/promo-crispy-feast-pack-corrected.webp`} />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>
      {children}
    </SiteChrome>
  )
}

function LuxeH1({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="font-headline text-4xl font-bold tracking-tight text-romz-text-dark sm:text-5xl">
      {children}
    </h1>
  )
}

function LuxeH2({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-3 font-alternate text-xl italic tracking-tight text-romz-red sm:text-2xl">
      {children}
    </p>
  )
}

const featuredPackPhotos: Partial<Record<string, string>> = {
  'crispy-feast-pack': 'product-medium-crispy-chicken',
  'friends-combo': 'product-beef-burger',
  'family-pack': 'product-chicken-pops-fries',
}

const homeCategories = [
  { path: '/ice-creams', label: 'Ice creams', icon: IceCreamCone },
  { path: '/gelatos', label: 'Gelatos', icon: IceCreamBowl },
  { path: '/quickbites', label: 'Quick bites', icon: Sandwich },
  { path: '/desserts', label: 'Desserts & drinks', icon: CakeSlice },
] as const

function Home() {
  const navigate = useNavigate()
  const setOrderMode = useCart((s) => s.setOrderMode)
  const setPrefilledAddress = useCart((s) => s.setPrefilledAddress)
  const setSelectedBranchPhone = useCart((s) => s.setSelectedBranchPhone)
  const [pickupOpen, setPickupOpen] = useState(false)
  const [deliveryOpen, setDeliveryOpen] = useState(false)
  function startPickup(branch: typeof ROMZ_BRANCHES[number]) {
    setSelectedBranchPhone(branch.phone)
    setOrderMode('venue')
    setPickupOpen(false)
    navigate('/menu')
  }

  const localBusinessSchema = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: 'ROMZ Ice Cream Paradise',
    description: "Bamenda's destination for artisan ice cream, gelato, burgers, crispy chicken, wraps and desserts.",
    image: `${(import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '')}/optimized/promo-crispy-feast-pack-corrected.webp`,
    servesCuisine: ['Ice cream', 'Gelato', 'Fast food', 'Desserts'],
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Bamenda',
      addressRegion: 'North West',
      addressCountry: 'CM',
    },
    telephone: ['+237682299735', '+237650381612'],
    sameAs: [
      'https://www.instagram.com/romz_icp',
      'https://www.facebook.com/people/Romz-icecream-paradise/100027584606468/',
      'https://www.tiktok.com/@icecreamparadise1',
    ],
  }

  return (
    <PageShell
      title="ROMZ | Ice Cream, Gelato & Fast Food in Bamenda"
      description="Order artisan ice cream, gelato, burgers, crispy chicken, wraps, milkshakes and desserts from ROMZ in Bamenda for delivery or takeaway."
    >
      <Helmet>
        <script type="application/ld+json">{JSON.stringify(localBusinessSchema)}</script>
      </Helmet>

      <section className="store-hero" aria-labelledby="store-hero-title">
        <div className="store-hero-copy">
          <h1 id="store-hero-title" className="font-headline">Build your own<br />ice cream.</h1>
          <p>Choose 2 or 3 flavours and up to 2 toppings.</p>
          <p className="store-hero-price">From {formatXaf(1500)}</p>
          <div className="store-hero-actions">
            <Link className="store-primary" to="/menu">Browse menu <ArrowRight size={18} /></Link>
            <Link className="store-secondary" to="/ice-creams">Build my cup</Link>
          </div>
        </div>
        <div className="store-hero-photo">
          <img src="/optimized/products/product-ice-cream.webp" alt="ROMZ ice cream cup with scoops, cookies and sprinkles" width="900" height="900" fetchPriority="high" />
        </div>
      </section>

      <section className="store-section" aria-labelledby="category-title">
        <h2 id="category-title" className="store-title font-headline">Shop by craving</h2>
        <div className="store-categories">
          {homeCategories.map(({ path, label, icon: Icon }) => (
            <Link key={path} to={path}><Icon size={22} aria-hidden="true" /><span>{label}</span><ArrowRight size={16} aria-hidden="true" /></Link>
          ))}
        </div>
      </section>

      <section className="store-section" aria-labelledby="packs-title">
        <div className="store-section-top"><h2 id="packs-title" className="store-title font-headline">Combo packs</h2><Link to="/offers">View all packs <ArrowRight size={16} /></Link></div>
        <div className="store-packs">
          {PARTY_OFFERS.filter((offer) => featuredPackPhotos[offer.slug]).map((offer) => (
            <Link key={offer.slug} className="store-pack" to={'/offers/' + offer.slug}>
              <img src={'/optimized/products/' + featuredPackPhotos[offer.slug] + '.webp'} alt="" loading="lazy" width="96" height="96" />
              <div><h3>{offer.title}</h3><span>{formatXaf(offer.salePriceXaf)}</span></div><ArrowRight size={18} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <section className="store-section store-locations" aria-labelledby="locations-title">
        <div className="store-section-top"><h2 id="locations-title" className="store-title font-headline">Pickup in Bamenda</h2><button type="button" onClick={() => setPickupOpen(true)}><MapPin size={16} /> Choose branch</button></div>
        <div className="store-branches">{ROMZ_BRANCHES.map((branch) => (
          <button type="button" key={branch.phone} onClick={() => startPickup(branch)}>
            <MapPin size={22} aria-hidden="true" /><span><strong>{branch.name}</strong><small>Pick up here</small></span><ArrowRight size={17} aria-hidden="true" />
          </button>
        ))}</div>
        <button type="button" className="store-delivery" onClick={() => setDeliveryOpen(true)}><Scooter size={19} /> Order delivery <ArrowRight size={16} /></button>
      </section>

      <BranchPickerModal open={pickupOpen} onClose={() => setPickupOpen(false)} onSelect={startPickup} />
      <DeliveryAddressModal open={deliveryOpen} onClose={() => setDeliveryOpen(false)} onConfirm={(address) => {
        setPrefilledAddress(address)
        setOrderMode('delivery')
        setDeliveryOpen(false)
        navigate('/menu')
      }} />
    </PageShell>
  )
}

function OffersPage() {
  return (
    <PageShell
      title="Combo offers | ROMZ Bamenda"
      description="Compare ROMZ combo offers in Bamenda, from ice cream and milkshake deals to crispy chicken, burgers and family packs."
    >
      <h1 className="font-headline text-5xl font-extrabold uppercase leading-none sm:text-6xl">Combo offers</h1>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 sm:gap-5">
        {PARTY_OFFERS.map((offer, index) => (
          <li key={offer.slug} className="min-w-0">
            <Link
              to={`/offers/${offer.slug}`}
              className="group flex h-full items-center gap-3 rounded-2xl border border-gray-200 p-3 transition-colors hover:border-romz-red focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-romz-red sm:gap-4 sm:p-4"
            >
              <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-gray-50 sm:size-24">
                <img
                  src={offer.image}
                  alt=""
                  width={offer.width}
                  height={offer.height}
                  loading={index < 2 ? 'eager' : 'lazy'}
                  className={`size-full object-cover ${offer.width / offer.height < 2 ? 'scale-[2.6]' : ''}`}
                />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-headline text-2xl font-extrabold leading-none sm:text-3xl">{offer.title}</h2>
                <p className="mt-1.5 text-sm leading-snug text-romz-text-gray">{offer.shortDescription}</p>
                <p className="mt-2 flex flex-wrap items-baseline gap-x-2 text-sm">
                  <strong className="text-romz-red">{formatXaf(offer.salePriceXaf)}</strong>
                  <span className="sr-only">Regular price</span>
                  <s className="text-romz-text-gray">{formatXaf(offer.originalPriceXaf)}</s>
                </p>
              </div>
              <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-romz-red" />
            </Link>
          </li>
        ))}
      </ul>
    </PageShell>
  )
}

function OfferPage() {
  const { offerSlug } = useParams()
  const add = useCart((s) => s.add)
  const [added, setAdded] = useState(false)
  const offer = PARTY_OFFERS.find((item) => item.slug === offerSlug)

  if (!offer) return <Navigate to="/offers" replace />

  const siteOrigin = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '')
  const offerUrl = `${siteOrigin}/offers/${offer.slug}`
  const savingsPercent = Math.round((offer.savingsXaf / offer.originalPriceXaf) * 100)
  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: offer.title,
    description: `${offer.shortDescription} Includes ${offer.items.join(', ')}.`,
    image: `${siteOrigin}${offer.image}`,
    url: offerUrl,
    brand: {
      '@type': 'Brand',
      name: 'ROMZ',
    },
    offers: {
      '@type': 'Offer',
      price: offer.salePriceXaf,
      priceCurrency: 'XAF',
      availability: 'https://schema.org/InStock',
      url: offerUrl,
    },
  }

  const addOfferToCart = () => {
    add({
      id: `offer-${offer.slug}`,
      name: offer.title,
      priceXaf: offer.salePriceXaf,
      imageUrl: offer.image,
      badge: `Save ${formatXaf(offer.savingsXaf)}`,
    })
    setAdded(true)
    window.setTimeout(() => setAdded(false), 1800)
  }

  return (
    <PageShell
      title={`${offer.title} | ROMZ Offers`}
      description={`${offer.title}: ${offer.shortDescription} Now ${formatXaf(offer.salePriceXaf)} instead of ${formatXaf(offer.originalPriceXaf)}.`}
    >
      <Helmet>
        <script type="application/ld+json">{JSON.stringify(productSchema)}</script>
      </Helmet>

      <article className="mx-auto max-w-5xl">
        <Link
          to="/offers"
          className="mb-5 inline-flex min-h-11 items-center rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-romz-text-dark transition hover:border-romz-red hover:text-romz-red"
        >
          Back to offers
        </Link>

        <section className="overflow-hidden rounded-[2rem] border border-gray-200 bg-white shadow-[0_16px_55px_rgba(26,26,26,0.08)]">
          <img
            src={offer.image}
            alt={offer.alt}
            width={offer.width}
            height={offer.height}
            className="w-full"
            fetchPriority="high"
          />

          <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[1.05fr_0.95fr] lg:p-10">
            <div>
              <div className="inline-flex rounded-full bg-romz-red px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-white">
                Group offer · Save {savingsPercent}%
              </div>
              <h1 className="mt-4 font-headline text-4xl font-bold leading-none text-romz-text-dark sm:text-5xl">
                {offer.title}
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-romz-text-gray sm:text-base">
                {offer.shortDescription}
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-3xl bg-romz-red px-5 py-4 text-white">
                  <div className="font-mono text-[10px] uppercase tracking-widest text-white/70">Offer price</div>
                  <div className="mt-1 font-headline text-3xl font-bold">{formatXaf(offer.salePriceXaf)}</div>
                </div>
                <div className="rounded-3xl border border-gray-200 bg-gray-50 px-5 py-4">
                  <div className="font-mono text-[10px] uppercase tracking-widest text-romz-text-gray">Normal price</div>
                  <div className="mt-1 font-headline text-2xl font-bold text-romz-text-dark line-through decoration-romz-red decoration-2">
                    {formatXaf(offer.originalPriceXaf)}
                  </div>
                </div>
                <div className="rounded-3xl border border-yellow-200 bg-yellow-50 px-5 py-4">
                  <div className="font-mono text-[10px] uppercase tracking-widest text-yellow-700">You save</div>
                  <div className="mt-1 font-headline text-2xl font-bold text-romz-text-dark">{formatXaf(offer.savingsXaf)}</div>
                </div>
              </div>
            </div>

            <aside className="rounded-[1.75rem] border border-gray-100 bg-gray-50 p-5">
              <h2 className="font-headline text-2xl font-bold text-romz-text-dark">What’s inside</h2>
              <ul className="mt-4 space-y-3">
                {offer.items.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-romz-text-gray">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-romz-red text-[11px] font-bold text-white">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 rounded-2xl bg-white p-4 text-sm leading-relaxed text-romz-text-gray">
                Discount is applied automatically. Add this pack to your cart and it will use the offer price of{' '}
                <span className="font-bold text-romz-red">{formatXaf(offer.salePriceXaf)}</span>.
              </div>

              <button
                type="button"
                onClick={addOfferToCart}
                className={`btn-blue mt-5 w-full justify-center gap-2 py-4 text-sm transition ${added ? 'scale-[1.02] bg-emerald-600' : ''}`}
              >
                <ShoppingBag size={17} />
                {added ? 'Offer added to cart' : `Add offer to cart · ${formatXaf(offer.salePriceXaf)}`}
              </button>
              <Link
                to="/menu"
                className="mt-3 flex justify-center rounded-full px-4 py-3 text-sm font-semibold text-romz-text-gray transition hover:text-romz-red"
              >
                Keep browsing menu
              </Link>
            </aside>
          </div>
        </section>
      </article>
    </PageShell>
  )
}


/* ── Interactive Google Map (branch picker) ── */
const DARK_MAP_STYLE: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#1a1a2e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1a1a2e' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#9e9e9e' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2d2d44' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#8a8a8a' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0d1b2a' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#1e1e32' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#757575' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#1a2e1a' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#2a2a3e' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#3a3a5c' }] },
]

function BranchMap({ onMarkerClick }: { onMarkerClick: (branch: typeof ROMZ_BRANCHES[0]) => void }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const cbRef = useRef(onMarkerClick)
  const [failed, setFailed] = useState(false)
  useEffect(() => { cbRef.current = onMarkerClick }, [onMarkerClick])

  useEffect(() => {
    if (!containerRef.current) return
    let mounted = true
    const overlays: google.maps.OverlayView[] = []
    let dirRenderer: google.maps.DirectionsRenderer

    loadGoogleMaps().then(() => {
      if (!mounted || !containerRef.current) return

      // Defined here so google.maps.OverlayView is available
      class RomzPinOverlay extends google.maps.OverlayView {
        private pos: google.maps.LatLng
        private el: HTMLDivElement | null = null
        private cb: () => void
        constructor(pos: google.maps.LatLng, cb: () => void) { super(); this.pos = pos; this.cb = cb }
        onAdd() {
          const el = document.createElement('div')
          el.style.cssText = 'position:absolute;cursor:pointer;transform:translate(-50%,-100%);user-select:none;'
          el.innerHTML = `
            <div style="display:flex;flex-direction:column;align-items:center;">
              <div style="width:54px;height:54px;background:#fff;border-radius:50%;border:3px solid #BE112C;display:flex;align-items:center;justify-content:center;overflow:hidden;box-shadow:0 4px 20px rgba(190,17,44,0.6);">
                <img src="/brand/logomark-red.svg" alt="" style="width:38px;height:38px;object-fit:contain;" draggable="false" />
              </div>
              <div style="width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-top:13px solid #BE112C;margin-top:-1px;filter:drop-shadow(0 3px 3px rgba(190,17,44,0.35));"></div>
            </div>`
          el.addEventListener('click', (e) => { e.stopPropagation(); this.cb() })
          el.addEventListener('pointerdown', (e) => e.stopPropagation())
          el.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true })
          this.el = el
          this.getPanes()!.overlayMouseTarget.appendChild(el)
        }
        draw() {
          if (!this.el) return
          const pt = this.getProjection().fromLatLngToDivPixel(this.pos)
          if (pt) { this.el.style.left = `${pt.x}px`; this.el.style.top = `${pt.y}px` }
        }
        onRemove() { this.el?.parentNode?.removeChild(this.el); this.el = null }
      }

      const bounds = new google.maps.LatLngBounds()
      ROMZ_BRANCHES.forEach(b => bounds.extend({ lat: b.lat, lng: b.lng }))

      const map = new google.maps.Map(containerRef.current, {
        center: bounds.getCenter(),
        zoom: 13,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        styles: DARK_MAP_STYLE,
      })

      map.fitBounds(bounds, { top: 80, bottom: 80, left: 60, right: 60 })

      dirRenderer = new google.maps.DirectionsRenderer({
        map,
        suppressMarkers: true,
        polylineOptions: { strokeColor: '#BE112C', strokeWeight: 4, strokeOpacity: 0.9 },
      })

      ROMZ_BRANCHES.forEach((branch) => {
        const info = new google.maps.InfoWindow({
          content: `<div style="font-family:system-ui;padding:2px 4px;min-width:120px;">
            <div style="font-weight:700;font-size:13px;color:#111;">${branch.name}</div>
            <div style="font-size:11px;color:#666;margin-top:2px;">${branch.area}</div>
          </div>`,
        })

        const overlay = new RomzPinOverlay(
          new google.maps.LatLng(branch.lat, branch.lng),
          () => {
            info.setPosition({ lat: branch.lat, lng: branch.lng })
            info.open(map)
            cbRef.current(branch)
          }
        )
        overlay.setMap(map)
        overlays.push(overlay)
      })

      // Geolocation + Google Directions routing
      if (navigator.geolocation) {
        const geoBtn = document.createElement('button')
        geoBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#555" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/><circle cx="12" cy="12" r="8" opacity=".25"/></svg>`
        geoBtn.style.cssText = 'background:#fff;border:none;border-radius:6px;padding:8px 9px;margin:0 10px 10px 0;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;'
        geoBtn.title = 'My location'
        geoBtn.addEventListener('click', () => {
          navigator.geolocation.getCurrentPosition((pos) => {
            if (!mounted) return
            const me = { lat: pos.coords.latitude, lng: pos.coords.longitude }
            const nearest = ROMZ_BRANCHES.reduce((a, b) =>
              Math.hypot(a.lat - me.lat, a.lng - me.lng) < Math.hypot(b.lat - me.lat, b.lng - me.lng) ? a : b
            )
            new google.maps.DirectionsService().route(
              { origin: me, destination: { lat: nearest.lat, lng: nearest.lng }, travelMode: google.maps.TravelMode.DRIVING },
              (result, status) => {
                if (mounted && status === google.maps.DirectionsStatus.OK && result) {
                  dirRenderer.setDirections(result)
                }
              }
            ).catch(() => { /* Directions are optional. */ })
          })
        })
        map.controls[google.maps.ControlPosition.RIGHT_BOTTOM].push(geoBtn)
      }
    }).catch(() => { if (mounted) setFailed(true) })

    return () => {
      mounted = false
      overlays.forEach(o => o.setMap(null))
      dirRenderer?.setMap(null)
    }
  }, [])

  return failed ? null : <div ref={containerRef} aria-label="Pickup branch map" className="mt-4 h-48 w-full overflow-hidden rounded-xl" />
}

function useAvailableMaps(open: boolean) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!open || !import.meta.env.VITE_GOOGLE_MAPS_API_KEY) return
    let active = true
    const mapsWindow = window as Window & { gm_authFailure?: () => void }
    const previousAuthFailure = mapsWindow.gm_authFailure
    const handleAuthFailure = () => {
      active = false
      setReady(false)
      previousAuthFailure?.()
    }
    mapsWindow.gm_authFailure = handleAuthFailure
    loadGoogleMaps().then(() => {
      if (active) setReady(typeof google !== 'undefined' && typeof google.maps?.Map === 'function')
    }).catch(() => { if (active) setReady(false) })
    return () => {
      active = false
      if (mapsWindow.gm_authFailure === handleAuthFailure) mapsWindow.gm_authFailure = previousAuthFailure
    }
  }, [open])
  return ready
}

function LocationSheet({ title, onClose, children }: {
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panel.current?.focus()
    return () => {
      document.body.style.overflow = overflow
      previousFocus?.focus({ preventScroll: true })
    }
  }, [])
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end bg-black/45 md:items-stretch"
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={panel}
        onKeyDown={(event) => {
          if (event.key === 'Escape') { event.preventDefault(); onClose() }
          if (event.key !== 'Tab') return
          const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
            'button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"]',
          )).filter((element) => element.getClientRects().length > 0)
          const first = controls[0]
          const last = controls[controls.length - 1]
          if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
            event.preventDefault()
            last?.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first?.focus()
          }
        }}
        className="flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl outline-none md:max-h-[100dvh] md:w-[460px] md:rounded-l-3xl md:rounded-tr-none">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-200 px-5 py-3">
          <h2 className="font-headline text-3xl font-bold text-romz-text-dark">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close"
            className="flex size-11 items-center justify-center rounded-full bg-gray-100"><X size={19} /></button>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>
  )
}

function BranchPickerModal({ open, onClose, onSelect }: {
  open: boolean
  onClose: () => void
  onSelect: (branch: typeof ROMZ_BRANCHES[0]) => void
}) {
  const ready = useAvailableMaps(open)
  const [highlight, setHighlight] = useState('')
  if (!open) return null
  return (
    <LocationSheet title="Choose a pickup branch" onClose={onClose}>
      <div className="grid gap-2">
        {ROMZ_BRANCHES.map((branch) => (
          <button key={branch.phone} type="button" onClick={() => onSelect(branch)}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-left hover:border-romz-red focus-visible:outline-romz-red ${highlight === branch.phone ? 'border-romz-red bg-romz-red/5' : 'border-gray-200'}`}>
            <MapPin size={19} className="shrink-0 text-romz-red" />
            <span className="min-w-0 flex-1"><strong className="block">{branch.name}</strong><span className="text-sm text-romz-text-gray">{branch.area}</span></span>
            <span aria-hidden="true" className="text-romz-red">→</span>
          </button>
        ))}
      </div>
      {ready && <BranchMap onMarkerClick={(branch) => setHighlight(branch.phone)} />}
    </LocationSheet>
  )
}

function DeliveryAddressModal({ open, onClose, onConfirm }: {
  open: boolean
  onClose: () => void
  onConfirm: (address: string) => void
}) {
  if (!open) return null
  return <LocationSheet title="Delivery address" onClose={onClose}><DeliveryAddressForm onConfirm={onConfirm} /></LocationSheet>
}

function DeliveryAddressForm({ onConfirm }: { onConfirm: (address: string) => void }) {
  const ready = useAvailableMaps(true)
  const [failed, setFailed] = useState(false)
  const [address, setAddress] = useState('')
  const [eta, setEta] = useState('')
  const [geoStatus, setGeoStatus] = useState('')
  const [locating, setLocating] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<google.maps.Map | null>(null)
  const marker = useRef<google.maps.Marker | null>(null)
  const request = useRef(0)

  function showLocation(position: google.maps.LatLng, label: string) {
    const current = ++request.current
    setAddress(label)
    setEta('')
    setLocating(false)
    setGeoStatus('')
    map.current?.panTo(position)
    map.current?.setZoom(16)
    marker.current?.setPosition(position)
    marker.current?.setVisible(true)
    getDeliveryEta(position, (text) => { if (current === request.current) setEta(text) })
  }

  useEffect(() => {
    if (!ready || !input.current || !mapContainer.current) return
    let listener: google.maps.MapsEventListener | undefined
    let mounted = true
    loadGoogleMaps().then(() => {
      if (!mounted || !mapContainer.current || !input.current) return
      map.current = new google.maps.Map(mapContainer.current, {
        center: { lat: 5.9634, lng: 10.1416 }, zoom: 13, mapTypeControl: false, streetViewControl: false, fullscreenControl: false,
      })
      marker.current = new google.maps.Marker({ map: map.current, visible: false })
      const autocomplete = new google.maps.places.Autocomplete(input.current, {
        componentRestrictions: { country: 'cm' }, fields: ['geometry', 'formatted_address', 'name'],
      })
      listener = autocomplete.addListener('place_changed', () => {
        const place = autocomplete.getPlace()
        if (place.geometry?.location) showLocation(place.geometry.location, place.formatted_address || place.name || input.current?.value || '')
      })
    }).catch(() => { if (mounted) setFailed(true) })
    return () => {
      mounted = false
      request.current += 1
      listener?.remove()
      marker.current?.setMap(null)
      map.current = null
    }
  }, [ready])

  function useLocation() {
    if (!navigator.geolocation) return
    const current = ++request.current
    setGeoStatus('')
    setLocating(true)
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      if (current !== request.current) return
      const position = new google.maps.LatLng(coords.latitude, coords.longitude)
      let label = `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`
      try {
        const { results } = await new google.maps.Geocoder().geocode({ location: position })
        label = results[0]?.formatted_address || label
      } catch { /* Coordinates remain usable for delivery. */ }
      if (current === request.current) showLocation(position, label)
    }, () => {
      if (current !== request.current) return
      setLocating(false)
      setGeoStatus('Type your address or a nearby landmark to continue.')
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 })
  }

  return (
    <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); if (address.trim()) onConfirm(address.trim()) }}>
      <label className="text-sm font-semibold">Address in Bamenda
        <input ref={input} required value={address} autoComplete="street-address" placeholder="Quarter, street or nearby landmark"
          onChange={(event) => { request.current += 1; setAddress(event.target.value); setEta(''); setGeoStatus(''); setLocating(false) }}
          className="mt-2 min-h-12 w-full rounded-xl border border-gray-300 px-3 text-base font-normal" />
      </label>
      {ready && !failed && navigator.geolocation &&
        <button type="button" disabled={locating} onClick={useLocation}
          className="flex min-h-11 w-fit items-center gap-2 font-semibold text-romz-red"><MapPin size={16} />{locating ? 'Finding your location…' : 'Use my location'}</button>}
      {(geoStatus || eta) && <p role="status" className="text-sm text-romz-text-gray">{geoStatus || `Estimated drive: ${eta}`}</p>}
      <button type="submit" disabled={!address.trim()} className="btn-blue w-full disabled:opacity-45">Continue</button>
      {ready && !failed && <div ref={mapContainer} className="mt-2 h-44 w-full rounded-xl" />}
    </form>
  )
}


const CONFIGURATOR_DATA = {
  flavors: {
    Nuts: [
      { name: 'Almond Nuts', image: '/optimized/flavors/flavor-almond-nuts.webp' },
      { name: 'Hazelnuts', image: '/optimized/flavors/flavor-hazelnuts.webp' },
      { name: 'Peanuts', image: '/optimized/flavors/flavor-peanut-ice-cream.webp' },
      { name: 'Pistachio Nuts', image: '/optimized/flavors/flavor-pistachio-ice-cream.webp' },
    ],
    Fruits: [
      { name: 'Banana', image: '/optimized/flavors/flavor-banana-ice-cream.webp' },
      { name: 'Coconut', image: '/optimized/flavors/flavor-coconut-ice-cream.webp' },
      { name: 'Mango', image: '/optimized/flavors/flavor-mango-ice-cream.webp' },
      { name: 'Pineapple', image: '/optimized/flavors/flavor-pineapple-ice-cream.webp' },
      { name: 'Strawberry', image: '/optimized/flavors/flavor-strawberry-ice-cream.webp' },
    ],
    Beans: [
      { name: 'Coffee', image: '/optimized/flavors/flavor-coffee-ice-cream.webp' },
      { name: 'Chocolate', image: '/optimized/flavors/flavor-chocolate-ice-cream.webp' },
      { name: 'Vanilla', image: '/optimized/flavors/flavor-vanilla-ice-cream.jpg' },
    ],
    Assorted: [
      { name: 'Biscoff Cookies', image: '/optimized/flavors/flavor-biscoff-cookies.webp' },
      { name: 'Chocolate Cookies', image: '/optimized/flavors/flavor-chocolate-cookies.webp' },
      { name: 'Cookies & Cream', image: '/optimized/flavors/flavor-cookies-and-cream.webp' },
      { name: 'Salted Caramel', image: '/optimized/flavors/flavor-salted-caramel.webp' },
    ],
  },
  toppings: [
    '🧁 Brownies bites', '🍦 Vanilla crunches', '🥥 Coconut sweet', '🍍 Caramelized pineapple',
    '🎉 Sprinkles', '🍯 Caramel syrup', '🍯 Honey crumbs', '🍫 Chocolate fudge/syrup',
    '🤍 Creamy vanilla sauce', '🍫 Chocolate chips/crumble', '🍪 Dark cookies crunchy',
    '🥜 Peanut butter crumble',
  ],
}

type FlavourFamily = keyof typeof CONFIGURATOR_DATA.flavors

const flavourFamilies: { id: FlavourFamily; label: string }[] = [
  { id: 'Beans', label: 'Classics' },
  { id: 'Fruits', label: 'Fruit' },
  { id: 'Nuts', label: 'Nuts' },
  { id: 'Assorted', label: 'Specials' },
]

function toppingLabel(topping: string) {
  return topping.slice(topping.indexOf(' ') + 1)
}

function IceCreamsPage() {
  const addCustom = useCart((state) => state.addCustom)
  const [family, setFamily] = useState<FlavourFamily>('Beans')
  const [flavours, setFlavours] = useState<string[]>([])
  const [toppings, setToppings] = useState<string[]>([])
  const [added, setAdded] = useState(false)
  const price = flavours.length === 3 ? 2000 : 1500

  function toggle(name: string, kind: 'flavour' | 'topping') {
    const update = kind === 'flavour' ? setFlavours : setToppings
    const limit = kind === 'flavour' ? 3 : 2
    setAdded(false)
    update(current => {
      if (current.includes(name)) return current.filter(item => item !== name)
      return current.length < limit ? [...current, name] : current
    })
  }

  function addToOrder() {
    if (flavours.length < 2) return
    const name = 'Custom Scoop Selection'
    addCustom(
      { id: 'custom-creation', name, priceXaf: price },
      { server: name, flavors: flavours, toppings },
    )
    setFlavours([])
    setToppings([])
    setAdded(true)
  }

  return (
    <PageShell
      title="Build Your Own Ice Cream | ROMZ"
      description="Choose two or three ice cream flavours and up to two toppings at ROMZ."
    >
      <header className="mb-6 flex items-center justify-between gap-2 overflow-hidden rounded-2xl bg-rose-50 pl-4 pr-1 sm:mb-8 sm:pl-8 sm:pr-4">
        <div className="min-w-0 py-5">
          <h1 className="max-w-[11ch] font-headline text-4xl font-extrabold uppercase leading-none sm:max-w-none sm:text-6xl">
            Build your own ice cream
          </h1>
          <p className="mt-2 text-sm text-romz-text-gray sm:text-base">
            Two flavours for {formatXaf(1500)} or three for {formatXaf(2000)}.
          </p>
        </div>
        <img
          src="/optimized/products/product-ice-cream.webp"
          alt="ROMZ ice cream cup with sprinkles and chocolate biscuits"
          width="900" height="900"
          className="w-[32%] max-w-48 shrink-0 object-contain"
        />
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.45fr)] lg:gap-10">
        <div className="min-w-0">
          <section aria-labelledby="flavour-title">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="flavour-title" className="font-headline text-2xl font-extrabold uppercase sm:text-3xl">Pick your flavours</h2>
              <span className="shrink-0 text-sm tabular-nums text-romz-text-gray" aria-live="polite">{flavours.length} of 3</span>
            </div>
            <div role="group" aria-label="Flavour families" className="mt-3 flex flex-wrap gap-1.5">
              {flavourFamilies.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={id === family}
                  onClick={() => setFamily(id)}
                  className={`min-h-11 rounded-full border px-3.5 text-sm font-semibold transition-colors ${id === family ? 'border-romz-red bg-romz-red text-white' : 'border-gray-200 bg-white hover:border-romz-red'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {CONFIGURATOR_DATA.flavors[family].map(flavour => {
                const selected = flavours.includes(flavour.name)
                return (
                  <button
                    type="button"
                    key={flavour.name}
                    aria-pressed={selected}
                    disabled={!selected && flavours.length >= 3}
                    onClick={() => toggle(flavour.name, 'flavour')}
                    className={`flex min-h-12 items-center gap-2 overflow-hidden rounded-2xl border p-1.5 text-left transition-colors disabled:opacity-50 ${selected ? 'border-romz-red bg-rose-50 text-romz-red ring-1 ring-romz-red' : 'border-gray-200 bg-white enabled:hover:border-romz-red'}`}
                  >
                    <span className="relative shrink-0">
                      <img src={flavour.image} alt="" width="420" height="420" className="size-9 rounded-xl object-cover" />
                      {selected && <span aria-hidden="true" className="absolute inset-0 grid place-items-center rounded-xl bg-romz-red/90 font-bold text-white">✓</span>}
                    </span>
                    <span className="min-w-0 break-words text-sm font-semibold leading-tight">{flavour.name}</span>
                  </button>
                )
              })}
            </div>
          </section>
          <details className="group mt-6 border-y border-gray-200">
            <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
              <span className="grow">
                <span className="block font-headline text-2xl font-extrabold uppercase leading-tight sm:text-3xl">Add toppings</span>
                <span className="block text-sm text-romz-text-gray">Choose up to two, if you like.</span>
              </span>
              <span className="text-sm tabular-nums text-romz-text-gray">{toppings.length} of 2</span>
              <span aria-hidden="true" className="mr-2 size-2.5 rotate-45 border-b-2 border-r-2 transition-transform group-open:rotate-[225deg]" />
            </summary>
            <div role="group" aria-label="Toppings" className="flex flex-wrap gap-2 pb-4">
              {CONFIGURATOR_DATA.toppings.map(topping => {
                const selected = toppings.includes(topping)
                return (
                  <button
                    type="button"
                    key={topping}
                    aria-pressed={selected}
                    disabled={!selected && toppings.length >= 2}
                    onClick={() => toggle(topping, 'topping')}
                    className={`min-h-11 rounded-full border px-3 text-sm font-medium disabled:opacity-50 ${selected ? 'border-romz-red bg-rose-50 text-romz-red' : 'border-gray-200 enabled:hover:border-romz-red'}`}
                  >
                    {selected && <span aria-hidden="true">✓ </span>}{toppingLabel(topping)}
                  </button>
                )
              })}
            </div>
          </details>
        </div>
        <section aria-labelledby="scoop-summary" className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 lg:sticky lg:top-24">
          <div className="flex items-center justify-between gap-3">
            <h2 id="scoop-summary" className="font-headline text-2xl font-extrabold uppercase">Your ice cream</h2>
            <strong className="whitespace-nowrap text-base tabular-nums">{formatXaf(price)}</strong>
          </div>
          <div className="my-3 min-h-6 text-sm text-romz-text-gray" aria-live="polite">
            {added && <span className="font-semibold text-romz-text-dark">Added to your order.</span>}
            {flavours.length === 0 && !added && 'Select at least two flavours.'}
            {flavours.length > 0 && flavours.join(' · ')}
            {toppings.length > 0 && <p className="mt-1">Toppings · {toppings.map(toppingLabel).join(', ')}</p>}
          </div>
          <div className="flex items-center gap-2">
            {(flavours.length > 0 || toppings.length > 0) && (
              <button
                type="button"
                onClick={() => { setFlavours([]); setToppings([]); setAdded(false) }}
                className="min-h-11 rounded-full border border-gray-200 px-4 text-sm font-semibold"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              disabled={flavours.length < 2}
              onClick={addToOrder}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-romz-red px-4 py-3 text-sm font-bold text-white enabled:hover:bg-romz-red-dark disabled:bg-gray-200 disabled:text-gray-600"
            >
              <ShoppingBag size={16} aria-hidden="true" /> Add to order
            </button>
          </div>
        </section>
      </div>
    </PageShell>
  )
}

const REVIEWS = [
  { id: 1, text: "The Jungle Shout gelato is a masterpiece. The coconut base with caramelized pineapple takes me straight to the tropics.", rotation: -1.2 },
  { id: 2, text: "I ordered the Ice Cream – Choux. Biting through that pastry into the cold, creamy gelato is an experience I won't forget.", rotation: 1.5 },
  { id: 3, text: "Crispy chicken and fries in Bamenda? ROMZ is the gold standard. The seasoning is spot on and it's always served hot.", rotation: -0.5 },
  { id: 4, text: "Choco, Choco...Choco lived up to the name. Brownie bites and chocolate fudge made it the most indulgent treat I've ever had.", rotation: 0.8 },
  { id: 5, text: "The Thomas Sankara combo is such a great deal. Chicken, fries, slush, and ice cream — everything you need for a perfect lunch.", rotation: -1.8 },
  { id: 6, text: "Beef shawarma at ROMZ is legendary. The wrap is toasted perfectly and the filling is so juicy. My favorite quick bite.", rotation: 1.1 },
  { id: 7, text: "Finally, real Italian-style gelato! The Sweet Tooth signature creation is pure vanilla heaven with that creamy sauce.", rotation: -0.2 },
  { id: 8, text: "The Coffee Lover gelato is essentially a liquid espresso in solid form. The honey crumbs add the perfect crunch.", rotation: 1.7 },
  { id: 9, text: "Their popcorn chicken is dangerously addictive. I grabbed a large bucket and it was gone before I even got home!", rotation: -1.0 },
  { id: 10, text: "The Ice Cream – Brownie base is a game changer. It's rich, fudgy, and paired with Biscoff gelato? Absolute perfection.", rotation: 0.4 },
  { id: 11, text: "I love that I can build my own. Flavors, toppings, and service in a glass — ROMZ makes dessert feel like an event.", rotation: -1.5 },
  { id: 12, text: "The Mo Ghadaffi combo is massive! Shared it with a friend — the family bucket and double milkshakes were incredible.", rotation: 1.2 },
  { id: 13, text: "Swiss rolls here are light and fluffy. A perfect snack to grab with a cold slush on a hot afternoon at Mile 2.", rotation: -0.8 },
  { id: 14, text: "Tropical Madness is the ultimate refresher. That passion fruit coulis has the perfect zing. Best sorbet-style vibes.", rotation: 1.9 },
  { id: 15, text: "The Nkwame Nkrumah combo is my go-to. Popcorn chicken and a thick milkshake — it's the ultimate comfort food.", rotation: -1.4 },
  { id: 16, text: "Ice cream in a crispy cone — simple but perfectly executed. The salted caramel gelato is impossibly smooth.", rotation: 0.5 },
  { id: 17, text: "I tried the chicken wrap today and it was so fresh. The balance of flavors is exactly what I was looking for.", rotation: -0.9 },
  { id: 18, text: "Patrice Lumumba combo is a sweet and savory dream. Taking home a bucket of popcorn after was the cherry on top.", rotation: 1.6 },
  { id: 19, text: "Best milkshake in town, hands down. The cookies and cream one is thick, cold, and packed with real cookie bits.", rotation: -0.3 },
  { id: 20, text: "ROMZ is the only place I trust for authentic gelato. The texture is Florence-grade, even right here in Bamenda.", rotation: 0.9 },
]

function Experience() {
  const [allReviews, setAllReviews] = useState(false)
  const visibleReviews = allReviews ? REVIEWS : REVIEWS.slice(0, 6)

  return (
    <PageShell
      title="ROMZ Customer Experiences"
      description="Read customer reviews of ROMZ ice cream, gelato and quick bites in Bamenda, or leave a review for the branch you visited."
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="font-headline text-5xl font-extrabold uppercase leading-none sm:text-6xl">Customer reviews</h1>
        <details className="w-full sm:w-auto">
          <summary className="btn-blue w-fit cursor-pointer list-none gap-2 [&::-webkit-details-marker]:hidden">
            Review a branch on Google <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <div className="mt-2 grid rounded-xl border border-gray-200 bg-white p-1">
            {ROMZ_BRANCHES.map((branch) => (
              <a key={branch.phone} href={branch.googleBusinessUrl} target="_blank" rel="noreferrer"
                className="flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 font-semibold hover:bg-romz-red/5">
                {branch.name}<ArrowRight className="-rotate-45 text-romz-red" size={16} aria-hidden="true" />
              </a>
            ))}
          </div>
        </details>
      </div>

      <ul id="customer-reviews" aria-label="Customer reviews" className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visibleReviews.map((review) => (
          <li key={review.id} className="rounded-2xl border border-gray-200 bg-white px-5 py-5 first:border-romz-red/25 first:bg-romz-red/5">
            <blockquote className="m-0 border-l-2 border-romz-red/65 pl-4 text-base leading-relaxed text-romz-text-dark">
              {review.text}
            </blockquote>
          </li>
        ))}
      </ul>
      <button type="button" aria-expanded={allReviews} aria-controls="customer-reviews" onClick={() => setAllReviews(!allReviews)}
        className="btn-outline-blue mt-4">
        {allReviews ? 'Show fewer reviews' : `Show all ${REVIEWS.length} reviews`}
      </button>
      <nav aria-label="Explore the menu" className="mt-8 flex flex-wrap gap-x-6 gap-y-1 border-t border-gray-200 pt-3">
        <Link to="/quickbites" className="inline-flex min-h-11 items-center gap-2 font-semibold text-romz-red">Browse quick bites <ArrowRight size={16} /></Link>
        <Link to="/ice-creams" className="inline-flex min-h-11 items-center gap-2 font-semibold text-romz-red">Build an ice cream <ArrowRight size={16} /></Link>
      </nav>
    </PageShell>
  )
}

function Contact() {
  return (
    <PageShell
      title="Contact ROMZ | Bamenda Branches & Directions"
      description="Find ROMZ at S-Bend Mile 3 or Sonac Street in Bamenda. Get directions or call your branch."
    >
      <h1 className="font-headline text-5xl font-extrabold uppercase leading-none sm:text-6xl">Find us in Bamenda</h1>
      <ContactBlock />
    </PageShell>
  )
}

function AdminShell() {
  return (
    <>
      <Helmet>
        <title>ROMZ Admin</title>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>
      <AdminDashboard />
    </>
  )
}

function AdminDashboard() {
  const authed = useAdmin((s) => s.authed)
  return (
    <PageShell
      title="Admin Dashboard"
      description="Owner dashboard: menu, events, VIP inbox, and analytics."
    >
      <LuxeH1>Admin Dashboard</LuxeH1>
      <LuxeH2>Owner access only</LuxeH2>
      {authed ? <AdminPanels /> : <AdminLogin />}
    </PageShell>
  )
}

function AdminLogin() {
  const login = useAdmin((s) => s.login)
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit } = useForm<{ passcode: string }>()

  const onSubmit = handleSubmit(({ passcode }) => {
    const ok = login(passcode)
    setError(ok ? null : 'Invalid passcode')
  })

  return (
    <div className="mt-10 max-w-lg">
      <div className="card p-6 sm:p-8">
        <div className="font-headline text-lg font-semibold tracking-tight text-romz-text-dark">
          Owner login
        </div>
        <div className="mt-2 text-sm text-romz-text-dark/70">
          Demo gate for now. Replace with real auth when backend is connected.
        </div>
        <form onSubmit={onSubmit} className="mt-6 grid gap-4">
          <Field label="Passcode" error={error ?? undefined}>
            <input
              type="password"
              className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-romz-text-dark outline-none focus:border-romz-red/50"
              {...register('passcode', { required: true })}
              placeholder="••••"
            />
          </Field>
          <button className="btn-blue w-full" type="submit">
            Sign in
          </button>
          <div className="font-mono text-xs uppercase tracking-[0.18em] text-romz-text-dark/55">
            Passcode hint (dev): 2023
          </div>
        </form>
      </div>
    </div>
  )
}

function AdminPanels() {
  const logout = useAdmin((s) => s.logout)
  const [tab, setTab] = useState<'menu' | 'events' | 'vip' | 'analytics'>('menu')
  return (
    <div className="mt-10 grid gap-6">
      <div className="card p-3 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {[
              ['menu', 'Menu Manager'],
              ['events', 'Event Manager'],
              ['vip', 'VIP Inbox'],
              ['analytics', 'Analytics'],
            ].map(([id, label]) => (
              <button
                key={id}
                className={[
                  'rounded-full px-4 py-2 font-headline text-sm font-semibold',
                  tab === id ? 'bg-romz-red text-romz-bg' : 'bg-white/5 text-romz-text-dark/80',
                ].join(' ')}
                onClick={() => setTab(id as typeof tab)}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
          <button className="btn-ghost px-4 py-2 text-xs" type="button" onClick={() => logout()}>
            Log out
          </button>
        </div>
      </div>

      {tab === 'menu' ? <AdminMenuManager /> : null}
      {tab === 'events' ? <AdminEventManager /> : null}
      {tab === 'vip' ? <AdminVipInbox /> : null}
      {tab === 'analytics' ? <AdminAnalytics /> : null}
    </div>
  )
}

function AdminMenuManager() {
  const menu = useAdmin((s) => s.menu)
  const setMenuItem = useAdmin((s) => s.setMenuItem)
  return (
    <div className="card p-6 sm:p-8">
      <div className="flex items-baseline justify-between gap-4">
        <div className="font-headline text-lg font-semibold tracking-tight text-romz-text-dark">
          Menu Manager
        </div>
        <div className="font-mono text-xs uppercase tracking-[0.18em] text-romz-text-dark/55">
          Toggle items • update prices
        </div>
      </div>
      <div className="mt-6 grid gap-3">
        {(menu || []).map((m) => (
          <div key={m.id} className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="font-headline text-sm font-semibold text-romz-text-dark">
                  {m.name}
                </div>
                <div className="mt-1 font-mono text-xs uppercase tracking-[0.18em] text-romz-text-dark/55">
                  {m.tag ?? '—'}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  className="w-36 rounded-2xl border border-gray-200 bg-white px-4 py-2 text-romz-text-dark outline-none focus:border-romz-red/50"
                  value={m.priceXaf}
                  onChange={(e) => setMenuItem(m.id, { priceXaf: Number(e.target.value || 0) })}
                />
                <button
                  type="button"
                  className={m.enabled ? 'btn-blue px-4 py-2 text-xs' : 'btn-ghost px-4 py-2 text-xs'}
                  onClick={() => setMenuItem(m.id, { enabled: !m.enabled })}
                >
                  {m.enabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function AdminEventManager() {
  const events = useAdmin((s) => s.events)
  const upsertEvent = useAdmin((s) => s.upsertEvent)
  const removeEvent = useAdmin((s) => s.removeEvent)
  const { register, handleSubmit, reset } = useForm<{ dateISO: string; title: string; note: string }>()

  const onAdd = handleSubmit((v) => {
    const safeTitle = v.title
      .trim()
      .toLowerCase()
      .replaceAll(/[^a-z0-9]+/g, '-')
      .replaceAll(/^-+|-+$/g, '')
      .slice(0, 32)
    const id = `ev-${v.dateISO.replaceAll('-', '')}-${safeTitle || 'event'}`
    upsertEvent({ id, dateISO: v.dateISO, title: v.title, note: v.note })
    reset()
  })

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="card p-6 lg:col-span-3 sm:p-8">
        <div className="font-headline text-lg font-semibold tracking-tight text-romz-text-dark">
          Event Manager
        </div>
        <div className="mt-6 grid gap-3">
          {(events || []).map((e) => (
            <div key={e.id} className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="font-headline text-sm font-semibold text-romz-text-dark">
                    {e.title}
                  </div>
                  <div className="mt-1 text-sm text-romz-text-dark/70">{e.note}</div>
                  <div className="mt-2 font-mono text-xs uppercase tracking-[0.18em] text-romz-text-dark/55">
                    {e.dateISO}
                  </div>
                </div>
                <button className="btn-ghost px-4 py-2 text-xs" type="button" onClick={() => removeEvent(e.id)}>
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={onAdd} className="card p-4 lg:col-span-2 sm:p-6 lg:p-8">
        <div className="font-headline text-lg font-semibold tracking-tight text-romz-text-dark">
          Add event
        </div>
        <div className="mt-5 grid gap-4">
          <Field label="Date">
            <input
              type="date"
              className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-romz-text-dark outline-none focus:border-romz-red/50"
              {...register('dateISO', { required: true })}
            />
          </Field>
          <Field label="Title">
            <input
              className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-romz-text-dark outline-none focus:border-romz-red/50"
              {...register('title', { required: true })}
              placeholder="Afrobeats Night…"
            />
          </Field>
          <Field label="Note">
            <input
              className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-romz-text-dark outline-none focus:border-romz-red/50"
              {...register('note')}
              placeholder="DJ set • free entry before 10…"
            />
          </Field>
          <button className="btn-blue w-full" type="submit">
            Add
          </button>
        </div>
      </form>
    </div>
  )
}

function AdminVipInbox() {
  const vip = useAdmin((s) => s.vipInbox)
  const setVipStatus = useAdmin((s) => s.setVipStatus)
  return (
    <div className="card p-6 sm:p-8">
      <div className="flex items-baseline justify-between gap-4">
        <div className="font-headline text-lg font-semibold tracking-tight text-romz-text-dark">
          VIP Booking Inbox
        </div>
        <div className="font-mono text-xs uppercase tracking-[0.18em] text-romz-text-dark/55">
          Confirm • message guest
        </div>
      </div>
      <div className="mt-6 grid gap-3">
        {(vip || []).length ? (
          vip.map((v) => (
            <div key={v.id} className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="font-headline text-sm font-semibold text-romz-text-dark">
                    {v.fullName} • {v.bottle}
                  </div>
                  <div className="mt-1 text-sm text-romz-text-dark/70">
                    {v.dateISO} • {v.table} • {v.event}
                  </div>
                  <div className="mt-2 font-mono text-xs uppercase tracking-[0.18em] text-romz-text-dark/55">
                    Status: {v.status}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    className="btn-outline-blue px-4 py-2 text-xs"
                    href={buildWhatsAppLink({
                      phoneE164: '237620914886',
                      message: `Confirm VIP booking for ${v.fullName} (${v.phone}) — ${v.bottle} on ${v.dateISO}`,
                    })}
                    target="_blank"
                    rel="noreferrer"
                  >
                    WhatsApp
                  </a>
                  <button className="btn-blue px-4 py-2 text-xs" type="button" onClick={() => setVipStatus(v.id, 'confirmed')}>
                    Confirm
                  </button>
                  <button className="btn-ghost px-4 py-2 text-xs" type="button" onClick={() => setVipStatus(v.id, 'closed')}>
                    Close
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-2xl border border-gray-200 bg-white/5 p-6 text-sm text-romz-text-dark/70">
            No VIP requests yet. (They will appear here when we wire form submissions into the inbox.)
          </div>
        )}
      </div>
    </div>
  )
}

function AdminAnalytics() {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {[
        ['Sales by hour', 'Peak hours heatmap placeholder'],
        ['Top selling drinks', 'Ranked list placeholder'],
        ['VIP revenue', 'Trendline placeholder'],
        ['Loyalty signups', 'Daily signups placeholder'],
        ['Inventory alerts', 'Low stock placeholder'],
        ['Popular this week', 'Up/down delta placeholder'],
      ].map(([title, sub]) => (
        <div key={title} className="card p-6">
          <div className="font-headline text-base font-semibold tracking-tight text-romz-text-dark">
            {title}
          </div>
          <div className="mt-2 text-sm text-romz-text-dark/70">{sub}</div>
          <div className="mt-6 h-24 rounded-2xl border border-gray-200 bg-gray-50" />
        </div>
      ))}
    </div>
  )
}

// Unused component - commented out for build
/*
function DessertsMenu() {
  const add = useCart((s) => s.add)
  const sections: Array<{ title: string; items: Array<MenuItem & { img: string }> }> = useMemo(() => {
    return [
      {
        title: 'Fast Food',
        items: [
          { id: 'ff-chicken-s', name: 'Crispy chicken & fries (Small)', priceXaf: 200, img: '/crispy chicken and fries romz.jpg' },
          { id: 'ff-chicken-m', name: 'Crispy chicken & fries (Medium)', priceXaf: 300, img: '/crispy chicken and fries romz.jpg' },
          { id: 'ff-chicken-b', name: 'Crispy chicken & fries (Big / Family bucket)', priceXaf: 1800, img: '/crispy chicken and fries romz.jpg' },
          { id: 'ff-popcorn', name: 'Popcorn chicken', priceXaf: 2000, img: '/popcorn romz.jpg' },
        ],
      },
      {
        title: 'Wraps',
        items: [
          { id: 'wr-chicken', name: 'Chicken wrap', priceXaf: 200, img: '/wraps romz.jpg' },
          { id: 'wr-beef', name: 'Beef wrap (shawarma)', priceXaf: 300, img: '/wraps romz.jpg' },
        ],
      },
      {
        title: 'Drinks',
        items: [
          { id: 'dr-milkshake', name: 'Milkshake (cookies, chocolate, fruits)', priceXaf: 200, img: UNSPLASH.iceCreamVanilla(600) },
          { id: 'dr-slush', name: 'Slush', priceXaf: 300, img: UNSPLASH.iceCreamSundae(600) },
          { id: 'dr-water', name: 'Water', priceXaf: 300, img: UNSPLASH.iceCreamColorful(600) },
          { id: 'dr-sweet', name: 'Sweet drinks (soda, malt)', priceXaf: 300, img: UNSPLASH.gelatoCups(600) },
        ],
      },
      {
        title: 'Others (Snacks)',
        items: [
          { id: 'sn-popcorn', name: 'Popcorn', priceXaf: 500, img: '/popcorn romz.jpg' },
          { id: 'sn-swiss', name: 'Swiss roll', priceXaf: 500, img: '/swiss roll.jpg' },
        ],
      },
      {
        title: 'Food Combos',
        items: [
          { id: 'cm-thomas', name: 'Thomas Sankara / Ibrahim Traore combo', priceXaf: 334, badge: 'Limited', img: UNSPLASH.gelatoDisplay(600) },
          { id: 'cm-nkwame', name: 'Nkwame Nkrumah combo', priceXaf: 457, img: UNSPLASH.galleryDessertPlating(600) },
          { id: 'cm-ghadaffi', name: 'Mo Ghadaffi combo', priceXaf: 230, img: UNSPLASH.galleryIceCreamClose(600) },
          { id: 'cm-patrice', name: 'Patrice Lumumba combo', priceXaf: 200, img: UNSPLASH.iceCreamSundae(600) },
        ],
      },
    ]
  }, [])

  return (
    <div className="mt-10">
      <div className="card overflow-hidden">
        <div className="relative bg-white">
          <img
            src={UNSPLASH.galleryDessertSpread(1800)}
            alt="Dessert spread"
            className="h-44 w-full object-cover opacity-85 sm:h-56"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-romz-bg/90 via-romz-bg/50 to-transparent" />
          <div className="absolute bottom-5 left-6">
            <div className="chip">
              <span className="inline-flex size-2 rounded-full bg-romz-red" />
              Baked Daily
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <div className="grid gap-8">
            {sections.map((s) => (
              <div key={s.title}>
                <div className="flex items-baseline justify-between gap-4">
                  <div className="font-headline text-lg font-semibold tracking-tight text-romz-text-dark">
                    {s.title}
                  </div>
                  <div className="font-mono text-xs uppercase tracking-[0.18em] text-romz-text-dark/55">
                    Tap to add
                  </div>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {s.items.map((i) => (
                    <button
                      key={i.id}
                      onClick={() => add(i)}
                      className="group text-left overflow-hidden rounded-2xl border border-gray-200 bg-white/5 transition-transform duration-200 ease-luxe hover:scale-[1.02]"
                    >
                      <div className="relative h-48 w-full overflow-hidden bg-black/40">
                        <img
                          src={i.img}
                          alt={i.name}
                          className="h-full w-full object-cover opacity-85 transition-transform duration-500 ease-luxe group-hover:scale-105 group-hover:opacity-100"
                          loading="lazy"
                        />
                      </div>
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="font-headline text-sm font-semibold text-romz-text-dark">
                            {i.name}
                          </div>
                          <div className="font-headline text-sm font-semibold text-romz-red">
                            {formatXaf(i.priceXaf)}
                          </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between">
                          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-romz-text-dark/55">
                            {i.badge ?? 'Signature'}
                          </div>
                          <div className="text-sm font-medium text-romz-red/60 transition-colors group-hover:text-romz-red">
                            Add +
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
*/

function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-mono text-xs uppercase tracking-[0.18em] text-romz-text-dark/55">
          {label}
        </span>
        {error ? <span className="text-xs text-romz-rose">{error}</span> : null}
      </div>
      <div className="mt-2">{children}</div>
    </label>
  )
}

const buildBranchInfo = (b: typeof ROMZ_BRANCHES[0]) => `
  <div style="font-family:system-ui;padding:4px 2px;min-width:170px;">
    <div style="font-weight:700;font-size:14px;color:#111;margin-bottom:3px;">${b.name}</div>
    <div style="font-size:12px;color:#666;margin-bottom:10px;">${b.area}</div>
    <a href="https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}"
       target="_blank" rel="noopener noreferrer"
       style="display:inline-block;background:#BE112C;color:#fff;font-size:11px;font-weight:600;padding:5px 14px;border-radius:20px;text-decoration:none;">
      Get Directions
    </a>
  </div>`

const BRANCH_PIN_ICON = {
  path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
  fillColor: '#BE112C',
  fillOpacity: 1,
  strokeColor: '#ffffff',
  strokeWeight: 1.5,
  scale: 2.4,
} as const

function ContactBlock() {
  const ready = useAvailableMaps(true)
  const [failed, setFailed] = useState(false)
  const [activeBranch, setActiveBranch] = useState(ROMZ_BRANCHES[0])
  const selectedBranch = useRef(activeBranch)
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<google.maps.Map | null>(null)
  const marker = useRef<google.maps.Marker | null>(null)
  const info = useRef<google.maps.InfoWindow | null>(null)

  useEffect(() => {
    if (!ready || !mapContainer.current) return
    let mounted = true
    loadGoogleMaps().then(() => {
      if (!mounted || !mapContainer.current) return
      const firstBranch = selectedBranch.current
      map.current = new google.maps.Map(mapContainer.current, {
        center: { lat: firstBranch.lat, lng: firstBranch.lng }, zoom: 17,
        mapTypeControl: false, streetViewControl: true, fullscreenControl: true,
      })
      marker.current = new google.maps.Marker({
        map: map.current, position: { lat: firstBranch.lat, lng: firstBranch.lng }, title: firstBranch.name,
        icon: { ...BRANCH_PIN_ICON, anchor: new google.maps.Point(12, 22) },
      })
      info.current = new google.maps.InfoWindow({ content: buildBranchInfo(firstBranch) })
      info.current.open({ anchor: marker.current, map: map.current })
      marker.current.addListener('click', () => info.current?.open({ anchor: marker.current, map: map.current }))
    }).catch(() => { if (mounted) setFailed(true) })
    return () => {
      mounted = false
      info.current?.close()
      marker.current?.setMap(null)
      map.current = null
    }
  }, [ready])

  useEffect(() => {
    selectedBranch.current = activeBranch
    if (!map.current || !marker.current || !info.current) return
    const position = { lat: activeBranch.lat, lng: activeBranch.lng }
    map.current.panTo(position)
    marker.current.setPosition(position)
    marker.current.setTitle(activeBranch.name)
    info.current.setContent(buildBranchInfo(activeBranch))
    info.current.open({ anchor: marker.current, map: map.current })
  }, [activeBranch, ready])

  const showMap = ready && !failed
  return (
    <div className={`mt-6 grid gap-5 ${showMap ? 'lg:grid-cols-2' : ''}`}>
      <div className={`grid gap-4 ${showMap ? '' : 'md:grid-cols-2'}`}>
        {ROMZ_BRANCHES.map((branch) => (
          <article key={branch.phone} className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-romz-red/5 text-romz-red"><MapPin size={20} aria-hidden="true" /></span>
              <h2 className="font-headline text-3xl font-extrabold leading-none">{branch.name}</h2>
            </div>
            <p className="mt-4 text-base text-romz-text-gray">{branch.area}</p>
            <a className="mt-1 inline-flex min-h-11 items-center underline underline-offset-4" href={`tel:+${branch.phone}`} aria-label={`Call ${branch.name}`}>+{branch.phone.match(/.{1,3}/g)?.join(' ')}</a>
            <div className="mt-2 flex flex-wrap gap-2">
              <a className="btn-blue gap-2" href={branch.googleBusinessUrl} target="_blank" rel="noreferrer">Directions<ArrowRight className="-rotate-45" size={16} aria-hidden="true" /></a>
              {showMap && <button type="button" className="btn-ghost" aria-pressed={activeBranch === branch} onClick={() => setActiveBranch(branch)}>Show on map</button>}
            </div>
          </article>
        ))}
      </div>
      {showMap && <div className="overflow-hidden rounded-2xl border border-gray-200">
        <div ref={mapContainer} aria-label="ROMZ branch map" className="h-64 w-full lg:h-full lg:min-h-80" />
      </div>}
    </div>
  )
}
