import type React from 'react'
import { Helmet, HelmetProvider } from 'react-helmet-async'
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { SiteChrome } from './components/SiteChrome'
import { OrderPage, CheckoutPage } from './components/CartDrawer'
import { useCatalog } from './hooks/useCatalog'
import './pages/OrderingSteps.css'
import { PARTY_OFFERS } from './data/offers'
import './pages/ComboPacks.css'
import { usePartyOffers } from './store/admin'
import { formatXaf, useCart } from './store/cart'
import { lazy, Suspense, useState, useRef, useEffect } from 'react'
import { loadGoogleMaps } from './lib/gmaps'
import { StaffWorkspace } from './pages/StaffWorkspace'
import { ChevronRight, MapPin } from 'lucide-react'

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
        <SiteChrome>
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
            <Route path="/order" element={<OrderPage />} />
            <Route path="/pickup" element={<PickupBranchPage />} />
            <Route path="/delivery-address" element={<DeliveryAddressPage />} />
            <Route path="/checkout/pickup" element={<CheckoutPage mode="venue" />} />
            <Route path="/checkout/delivery" element={<CheckoutPage mode="delivery" />} />
            <Route path="/ice-creams" element={<IceCreamsPage />} />
            <Route path="/offers" element={<OffersPage />} />
            <Route path="/offers/:offerSlug" element={<OfferPage />} />
            <Route path="/experience" element={<Experience />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/admin/*" element={<StaffWorkspace branches={ROMZ_BRANCHES} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </SiteChrome>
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
    <>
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
    </>
  )
}



const homeDepartments = [
  { slug: 'gelatos', path: '/gelatos', label: 'Gelatos', photo: 'mixed-flavours-gelato-sundae' },
  { slug: 'quick-bites', path: '/quickbites', label: 'Quick bites', photo: 'chicken-pops-and-fries' },
  { slug: 'desserts', path: '/desserts', label: 'Desserts & drinks', photo: 'milkshake' },
] as const

function Home() {
  const { products } = useCatalog()
  const offers = usePartyOffers()
  const offerPrices = offers.map((offer) => offer.salePriceXaf)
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
        <div className="store-width store-hero-inner">
          <div className="store-hero-copy">
            <p className="store-kicker">Bamenda · {ROMZ_BRANCHES.map((branch) => branch.name).join(' · ')}</p>
            <h1 id="store-hero-title" className="store-title font-headline">Build your own ice cream</h1>
            <p className="store-hero-price">From {formatXaf(1500)}</p>
            <div className="store-hero-actions">
              <Link className="store-button store-button-outline-light" to="/menu">Browse menu</Link>
              <Link className="store-button store-button-light" to="/ice-creams">Build my cup</Link>
            </div>
          </div>
          <img className="store-hero-image" src="/optimized/products/product-ice-cream.webp" alt="ROMZ ice cream cup" width="900" height="900" fetchPriority="high" />
        </div>
      </section>

      <section className="store-width store-home-menu" aria-labelledby="home-menu-title">
        <h2 id="home-menu-title" className="store-kicker">Menu</h2>
        <div className="store-departments">
          {homeDepartments.map(({ slug, path, label, photo }) => {
            const items = products.filter((item) => item.categorySlug === slug)
            const pictured = items.find((item) => item.slug === photo) ?? items[0]
            return (
              <Link className="store-tile" key={slug} to={path}>
                {pictured && <img src={pictured.imageUrl} alt="" width="240" height="240" loading="lazy" />}
                <div><h3 className="font-headline">{label}</h3>{items.length > 0 && <p>From {formatXaf(Math.min(...items.map((item) => item.priceXaf)))}</p>}</div>
              </Link>
            )
          })}
        </div>
        <Link to="/offers" className="store-offers-link">
          <span><strong>Combo packs</strong>{offers.length > 0 && <small>{offers.length} {offers.length === 1 ? 'pack' : 'packs'} · {formatXaf(Math.min(...offerPrices))}{Math.min(...offerPrices) < Math.max(...offerPrices) && ' – ' + formatXaf(Math.max(...offerPrices))}</small>}</span>
          <ChevronRight size={20} aria-hidden="true" />
        </Link>
        <div className="store-fulfilment-links"><Link to="/pickup">Choose pickup branch</Link><Link to="/delivery-address">Order delivery</Link></div>
      </section>
    </PageShell>
  )
}

function useComboPacks() {
  return usePartyOffers().map((offer) => {
    const printedOffer = PARTY_OFFERS.find((entry) => entry.slug === offer.slug)
    if (!printedOffer || offer.salePriceXaf === printedOffer.salePriceXaf) return offer
    // The campaign poster includes a printed price. Use its food photo when a staff price differs.
    return { ...offer, image: printedOffer.foodPhoto, alt: printedOffer.foodPhotoAlt, width: 900, height: 900 }
  })
}

function OffersPage() {
  const offers = useComboPacks()
  return (
    <PageShell
      title="Combo packs | ROMZ Bamenda"
      description="Compare ROMZ combo offers in Bamenda, from ice cream and milkshake deals to crispy chicken, burgers and family packs."
    >
      <section className="combo-directory" aria-labelledby="combo-directory-heading">
        <div className="combo-heading">
          <p className="combo-kicker">{offers.length === 7 ? 'Seven' : offers.length} {offers.length === 1 ? 'pack' : 'packs'} · Bamenda</p>
          <h1 className="combo-title font-headline" id="combo-directory-heading">Combo packs</h1>
        </div>
        <ul className="combo-list">
          {offers.map((offer, index) => (
            <li key={offer.slug} className={offer.width / offer.height > 2 ? 'combo-list-banner' : undefined}>
              <Link className="combo-card" to={`/offers/${offer.slug}`}>
                <img
                  src={offer.image}
                  alt=""
                  width={offer.width}
                  height={offer.height}
                  loading={index < 2 ? 'eager' : 'lazy'}
                />
                <div className="combo-caption">
                  <h2>{offer.title}</h2>
                  <strong>{formatXaf(offer.salePriceXaf)}</strong>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        {offers.length === 0 && (
          <div className="combo-empty">
            <p>There are no combo packs available right now.</p>
            <Link className="combo-back" to="/menu">Browse the menu</Link>
          </div>
        )}
      </section>
    </PageShell>
  )
}

function OfferPage() {
  const { offerSlug } = useParams()
  const add = useCart((s) => s.add)
  const [added, setAdded] = useState(false)
  const offer = useComboPacks().find((item) => item.slug === offerSlug)

  if (!offer) {
    return (
      <PageShell title="Pack unavailable | ROMZ" description="Browse the currently available ROMZ combo packs.">
        <Helmet><meta name="robots" content="noindex,follow" /></Helmet>
        <section className="combo-detail">
          <div className="combo-heading">
            <p className="combo-kicker">Combo pack</p>
            <h1 className="combo-title font-headline">Pack unavailable</h1>
            <p className="combo-summary">This pack is currently unavailable.</p>
            <Link className="combo-back" to="/offers">Back to combo packs</Link>
          </div>
        </section>
      </PageShell>
    )
  }

  const siteOrigin = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '')
  const offerUrl = `${siteOrigin}/offers/${offer.slug}`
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
      badge: offer.savingsXaf > 0 ? `Save ${formatXaf(offer.savingsXaf)}` : undefined,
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

      <article className="combo-detail">
        <header className="combo-heading">
          <p className="combo-kicker">Combo pack</p>
          <h1 className="combo-title font-headline">{offer.title}</h1>
          <p className="combo-summary">{offer.shortDescription}</p>
        </header>
        <div className="combo-layout">
          <img
            className="combo-poster"
            src={offer.image}
            alt={offer.alt}
            width={offer.width}
            height={offer.height}
            fetchPriority="high"
          />
          <div className="combo-info">
            <p className="combo-price">
              <span className="sr-only">Offer price</span>
              <strong>{formatXaf(offer.salePriceXaf)}</strong>
              {offer.savingsXaf > 0 && <><span className="sr-only">Regular price</span><s>{formatXaf(offer.originalPriceXaf)}</s></>}
            </p>
            {offer.savingsXaf > 0 && <p className="combo-saving">Save {formatXaf(offer.savingsXaf)}</p>}
            <h2 className="combo-kicker">Included</h2>
            <ul className="combo-included">
              {offer.items.map((item) => <li key={item}>{item}</li>)}
            </ul>
            <Link className="combo-back" to="/offers">Back to combo packs</Link>
            <div className="combo-order">
              <strong>{formatXaf(offer.salePriceXaf)}</strong>
              <button type="button" onClick={addOfferToCart}>
                {added ? 'Added to order' : 'Add to order'}
              </button>
              <span className="sr-only" role="status">{added ? `${offer.title} added to your order` : ''}</span>
            </div>
          </div>
        </div>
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

function PickupBranchPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const ready = useAvailableMaps(true)
  const { lines, selectedBranchPhone, setSelectedBranchPhone, setOrderMode } = useCart()
  const [selected, setSelected] = useState(() =>
    ROMZ_BRANCHES.find(branch => branch.phone === selectedBranchPhone.replace(/^00/, '')) ?? ROMZ_BRANCHES[0],
  )
  const forDelivery = params.get('returnTo') === 'delivery'

  function confirmBranch() {
    setSelectedBranchPhone(selected.phone)
    setOrderMode(forDelivery ? 'delivery' : 'venue')
    navigate(lines.length ? `/checkout/${forDelivery ? 'delivery' : 'pickup'}` : '/menu')
  }

  return (
    <PageShell title={forDelivery ? 'Choose Delivery Branch | ROMZ' : 'Choose Pickup Branch | ROMZ'}
      description="Choose the ROMZ branch for your order in Bamenda.">
      <div className="romz-step">
        <p className="romz-step-tag">{forDelivery ? 'Delivery from Bamenda' : 'Pickup in Bamenda'}</p>
        <h1 className="font-headline">{forDelivery ? 'Choose dispatch branch' : 'Choose pickup branch'}</h1>
        <fieldset className="romz-step-section romz-step-list">
          <legend className="sr-only">Choose your branch</legend>
          {ROMZ_BRANCHES.map(branch => (
            <label key={branch.phone} className="romz-branch-choice">
              <input type="radio" name="branch" value={branch.phone} checked={selected.phone === branch.phone}
                onChange={() => setSelected(branch)} />
              <span><b>{branch.name}</b>
                <small>Bamenda · {branch.phone.replace(/^(\d{3})(\d{3})(\d{3})(\d{3})$/, '+$1 $2 $3 $4')}</small>
              </span>
            </label>
          ))}
        </fieldset>
        {ready && <BranchMap onMarkerClick={setSelected} />}
        <div className="romz-step-bar"><div className="romz-step-bar-inner">
          <span aria-live="polite">Selected: {selected.name}</span>
          <button type="button" onClick={confirmBranch}>Continue</button>
        </div></div>
      </div>
    </PageShell>
  )
}

function DeliveryAddressPage() {
  const navigate = useNavigate()
  const { lines, prefilledAddress, deliveryDetails, setDeliveryDetails, setOrderMode } = useCart()
  const ready = useAvailableMaps(true)
  const [failed, setFailed] = useState(false)
  const [address, setAddress] = useState(deliveryDetails?.street ?? prefilledAddress)
  const [quarter, setQuarter] = useState(deliveryDetails?.quarter ?? '')
  const [landmark, setLandmark] = useState(deliveryDetails?.landmark ?? '')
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

function confirmAddress(event: React.FormEvent) {
    event.preventDefault()
    const details = { quarter: quarter.trim(), street: address.trim(), landmark: landmark.trim() }
    if (!details.quarter && !details.street && !details.landmark) return
    setDeliveryDetails(details)
    setOrderMode('delivery')
    navigate(lines.length ? '/checkout/delivery' : '/menu')
  }

  return (
    <PageShell title="Delivery Address | ROMZ" description="Enter a quarter, street or local landmark for delivery in Bamenda.">
      <div className="romz-step">
        <p className="romz-step-tag">Bamenda delivery</p>
        <h1 className="font-headline">Delivery address</h1>
        <form onSubmit={confirmAddress}>
          <div className="romz-step-section romz-address-fields">
            <label className="romz-step-tag">Quarter
              <input name="quarter" value={quarter} autoComplete="address-level3" placeholder="e.g. Mile 3"
                onChange={event => setQuarter(event.target.value)} />
            </label>
            <label className="romz-step-tag">Street
              <input ref={input} name="street" value={address} autoComplete="street-address" placeholder="Street name"
                onChange={(event) => { request.current += 1; setAddress(event.target.value); setEta(''); setGeoStatus(''); setLocating(false) }} />
            </label>
            <label className="romz-step-tag">Landmark
              <input name="landmark" value={landmark} placeholder="Near the nearest landmark"
                onChange={event => setLandmark(event.target.value)} />
            </label>
          </div>
          {ready && !failed && navigator.geolocation &&
            <button type="button" disabled={locating} onClick={useLocation}
              className="mt-3 flex min-h-11 items-center gap-2 font-semibold text-romz-red"><MapPin size={16} />{locating ? 'Finding your location.' : 'Use my location'}</button>}
          {(geoStatus || eta) && <p role="status" className="text-sm text-romz-text-gray">{geoStatus || `Estimated drive: ${eta}`}</p>}
          {ready && !failed && <div ref={mapContainer} className="mt-3 h-44 w-full rounded-xl" />}
          <div className="romz-step-bar"><div className="romz-step-bar-inner">
            <span>Delivery in Bamenda</span>
            <button type="submit" disabled={!quarter.trim() && !address.trim() && !landmark.trim()}>Continue</button>
          </div></div>
        </form>
      </div>
    </PageShell>
  )
}

const cupFlavours = [
  'Vanilla', 'Chocolate', 'Coffee', 'Mango', 'Banana', 'Coconut', 'Strawberry', 'Pistachio Nuts',
  'Almond Nuts', 'Hazelnuts', 'Peanuts', 'Pineapple', 'Biscoff Cookies', 'Chocolate Cookies', 'Cookies & Cream', 'Salted Caramel',
]

const cupToppings = [
  '🎉 Sprinkles', '🍯 Caramel syrup', '🧁 Brownies bites', '🍫 Chocolate chips/crumble',
  '🍦 Vanilla crunches', '🥥 Coconut sweet', '🍍 Caramelized pineapple', '🍯 Honey crumbs',
  '🍫 Chocolate fudge/syrup', '🤍 Creamy vanilla sauce', '🍪 Dark cookies crunchy', '🥜 Peanut butter crumble',
]

function CupOptions({ title, options, visibleCount, selected, limit, onChange }: {
  title: string
  options: string[]
  visibleCount: number
  selected: string[]
  limit: number
  onChange: (items: string[]) => void
}) {
  const name = title === 'Flavours' ? 'flavours' : 'toppings'
  function option(value: string) {
    const pressed = selected.includes(value)
    const label = title === 'Toppings' ? value.slice(value.indexOf(' ') + 1).replace('/', ' / ') : value
    return (
      <button type="button" key={value} aria-pressed={pressed} disabled={!pressed && selected.length === limit}
        onClick={() => onChange(pressed ? selected.filter(item => item !== value) : [...selected, value])}>
        {label}
      </button>
    )
  }
  return (
    <section className="romz-step-section" aria-label={title}>
      <h2 className="romz-step-tag">{title} · {title === 'Flavours' ? 'choose 2 or 3' : 'up to 2'}</h2>
      <div className="romz-option-grid">{options.slice(0, visibleCount).map(option)}</div>
      <details className="romz-step-more">
        <summary>More {name}</summary>
        <div className="romz-option-grid">{options.slice(visibleCount).map(option)}</div>
      </details>
    </section>
  )
}

function IceCreamsPage() {
  const navigate = useNavigate()
  const addCustom = useCart(state => state.addCustom)
  const [flavours, setFlavours] = useState<string[]>([])
  const [toppings, setToppings] = useState<string[]>([])
  const price = flavours.length === 3 ? 2000 : 1500
  const ready = flavours.length >= 2

  function addToBag() {
    if (!ready) return
    const name = 'Custom Scoop Selection'
    addCustom(
      { id: 'custom-creation', name, priceXaf: price, imageUrl: '/optimized/products/product-ice-cream.webp' },
      { server: name, flavors: flavours, toppings },
    )
    navigate('/order')
  }

  return (
    <PageShell title="Build Your Own Ice Cream | ROMZ" description="Choose two or three ice cream flavours and up to two toppings at ROMZ.">
      <div className="romz-step romz-step-builder">
        <p className="romz-step-tag">Scoops · Build</p>
        <h1 className="font-headline">Build your cup</h1>
        <div className="romz-cup-summary">
          <img src="/optimized/products/product-ice-cream.webp" alt="ROMZ ice cream cup" width="104" height="104" />
          <div><strong>From {formatXaf(1500)}</strong><p>2 flavours {formatXaf(1500)}<br />3 flavours {formatXaf(2000)}</p></div>
        </div>
        <CupOptions title="Flavours" options={cupFlavours} visibleCount={8} selected={flavours} limit={3} onChange={setFlavours} />
        <CupOptions title="Toppings" options={cupToppings} visibleCount={4} selected={toppings} limit={2} onChange={setToppings} />
        {(flavours.length > 0 || toppings.length > 0) && (
          <button type="button" className="romz-step-clear" onClick={() => { setFlavours([]); setToppings([]) }}>Clear selections</button>
        )}
        <div className="romz-step-bar"><div className="romz-step-bar-inner">
          <span aria-live="polite">{ready ? `${flavours.length} flavours · ${formatXaf(price)}` : 'Choose 2 or 3 flavours'}</span>
          <button type="button" disabled={!ready} onClick={addToBag}>Add to bag</button>
        </div></div>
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
  const reviews = allReviews ? REVIEWS : [REVIEWS[2], REVIEWS[0]]

  return (
    <PageShell title="The ROMZ Experience | Bamenda" description="Read guest reviews and review the ROMZ branch you visited in Bamenda.">
      <p className="store-kicker">Bamenda</p>
      <h1 className="store-title store-experience-title font-headline">The ROMZ experience</h1>
      <section className="store-review-section" aria-labelledby="review-title">
        <p className="store-kicker">Reviews</p>
        <h2 id="review-title" className="store-subtitle font-headline">What guests say</h2>
        <div id="customer-reviews" className="store-review-list">
          {reviews.map((review) => <blockquote key={review.id}>“{review.text}”</blockquote>)}
        </div>
      </section>
      <section className="store-review-section" aria-labelledby="review-branches">
        <h2 id="review-branches" className="store-kicker">Google reviews</h2>
        <div className="store-review-links">{ROMZ_BRANCHES.map((branch) => (
          <a key={branch.phone} className="store-button store-button-outline" href={branch.googleBusinessUrl} target="_blank" rel="noreferrer">Review {branch.name}</a>
        ))}</div>
      </section>
      <button className="store-text-action" type="button" aria-expanded={allReviews} aria-controls="customer-reviews"
        onClick={() => setAllReviews(!allReviews)}>{allReviews ? 'Show fewer reviews' : `Show all ${REVIEWS.length} reviews`}</button>
    </PageShell>
  )
}

function Contact() {
  return (
    <PageShell
      title="Contact ROMZ | Bamenda Branches & Directions"
      description="Find ROMZ at S-Bend Mile 3 or Sonac Street in Bamenda. Get directions or call your branch."
    >
      <p className="store-kicker">Two branches · Bamenda</p>
      <h1 className="store-title font-headline">Find us</h1>
      <ContactBlock />
    </PageShell>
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
      <div className={`grid gap-3 ${showMap ? '' : 'md:grid-cols-2'}`}>
        {ROMZ_BRANCHES.map((branch, index) => (
          <article key={branch.phone} className="store-location-card">
            <p className="store-kicker">Branch {index + 1}</p>
            <h2 className="store-subtitle font-headline">{branch.name}</h2>
            <p>{branch.area}</p>
            <strong>+{branch.phone.match(/.{1,3}/g)?.join(' ')}</strong>
            <div className="store-location-actions">
              <a className="store-button store-button-outline" href={`tel:+${branch.phone}`} aria-label={`Call ${branch.name}`}>Call</a>
              <a className="store-button store-button-red" href={`https://www.google.com/maps/dir/?api=1&destination=${branch.lat},${branch.lng}`} target="_blank" rel="noreferrer" aria-label={`Directions to ${branch.name}`}>Directions</a>
            </div>
            {showMap && <button type="button" className="store-text-action" aria-pressed={activeBranch === branch} onClick={() => setActiveBranch(branch)}>Show on map</button>}
          </article>
        ))}
      </div>
      {showMap && <div className="overflow-hidden rounded-2xl border border-gray-200">
        <div ref={mapContainer} aria-label="ROMZ branch map" className="h-64 w-full lg:h-full lg:min-h-80" />
      </div>}
    </div>
  )
}
