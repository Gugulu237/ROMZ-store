import type React from 'react'
import { Helmet, HelmetProvider } from 'react-helmet-async'
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { SiteChrome } from './components/SiteChrome'
import { buildWhatsAppLink } from './lib/whatsapp'
import { formatXaf, useCart } from './store/cart'
import { lazy, Suspense, useState, useRef, useEffect } from 'react'
import { loadGoogleMaps } from './lib/gmaps'
import { useForm } from 'react-hook-form'
import { useAdmin } from './store/admin'
import { X, MapPin, ShoppingBag, Scooter } from 'lucide-react'

const MenuPage = lazy(() => import('./pages/MenuPage').then((module) => ({ default: module.MenuPage })))

const ROMZ_BRANCHES = [
  {
    name: 'S-Bend Mile 3',
    area: 'Mile 3, Nkwen · Bamenda',
    phone: '00237682299735',
    googleBusinessUrl: 'https://share.google/PQLIMIWZViqbU3kl3',
    lng: 10.1757678,
    lat: 5.9732822,
  },
  {
    name: 'Sonac Street',
    area: 'Sonac Street · Bamenda',
    phone: '00237650381612',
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
  )
}

const fadeUp = {
  hidden: { opacity: 0, y: 32 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] as const } },
} as const

const HOME_PROMOS = [
  {
    title: 'Crispy Feast Pack',
    href: '/offers/crispy-feast-pack',
    src: '/optimized/promo-crispy-feast-pack-corrected.webp',
    alt: 'ROMZ Crispy Feast Pack with crispy chicken, fries, milkshakes and combo price',
    width: 1600,
    height: 301,
    featured: true,
  },
  {
    title: 'Create Your Ice Cream',
    href: '/ice-creams',
    src: '/optimized/home-create-ice-cream.webp',
    alt: 'Create your own ice cream at ROMZ',
    width: 1200,
    height: 560,
    featured: true,
  },
  {
    title: 'Family Pack',
    href: '/offers/family-pack',
    src: '/optimized/promo-family-pack-corrected.webp',
    alt: 'ROMZ Family Pack with burgers, crispy chicken, fries and milkshakes',
    width: 1600,
    height: 1248,
    featured: false,
  },
  {
    title: 'Friends Combo',
    href: '/offers/friends-combo',
    src: '/optimized/promo-friends-combo-corrected.webp',
    alt: 'ROMZ Friends Combo with burgers, fries and milkshakes',
    width: 1600,
    height: 1404,
    featured: false,
  },
  {
    title: 'Shawarma Party Pack',
    href: '/offers/shawarma-party-pack',
    src: '/optimized/promo-shawarma-party-pack-corrected.webp',
    alt: 'ROMZ Shawarma Party Pack with shawarma, fries and milkshakes',
    width: 1600,
    height: 1143,
    featured: false,
  },
  {
    title: 'Sweet Together Pack',
    href: '/offers/sweet-together-pack',
    src: '/optimized/promo-sweet-together-pack-corrected.webp',
    alt: 'ROMZ Sweet Together Pack with Swiss rolls and ice cream',
    width: 1600,
    height: 1143,
    featured: false,
  },
  {
    title: 'Ultimate ROMZ Party Pack',
    href: '/offers/ultimate-romz-party-pack',
    src: '/optimized/promo-ultimate-romz-party-pack-corrected.webp',
    alt: 'ROMZ Ultimate Party Pack with burgers, shawarma, crispy chicken, fries, milkshakes and ice cream',
    width: 1600,
    height: 1248,
    featured: true,
  },
] as const

const PARTY_OFFERS = [
  {
    slug: 'world-cup-package',
    title: 'World Cup Package',
    shortDescription: 'A match-day dessert deal with milky popcorn, milkshakes and ice cream for sharing.',
    image: '/optimized/promo-world-cup-package-corrected.webp',
    alt: 'ROMZ World Cup Package with milky popcorn, milkshakes and ice cream',
    width: 1600,
    height: 382,
    originalPriceXaf: 4500,
    salePriceXaf: 4050,
    savingsXaf: 450,
    items: ['2 milky popcorn', '2 milkshakes', '2 ice creams with 2 scoops each'],
  },
  {
    slug: 'crispy-feast-pack',
    title: 'Crispy Feast Pack',
    shortDescription: 'A crispy chicken, fries and milkshake pack built for a hungry group.',
    image: '/optimized/promo-crispy-feast-pack-corrected.webp',
    alt: 'ROMZ Crispy Feast Pack with crispy chicken, fries and milkshakes',
    width: 1600,
    height: 301,
    originalPriceXaf: 14250,
    salePriceXaf: 12800,
    savingsXaf: 1450,
    items: ['3 crispy chicken pieces', '3 fries', '3 milkshakes'],
  },
  {
    slug: 'friends-combo',
    title: 'Friends Combo',
    shortDescription: 'An easy shareable combo for two friends craving burgers, fries, shakes and ice cream.',
    image: '/optimized/promo-friends-combo-corrected.webp',
    alt: 'ROMZ Friends Combo with burgers, fries, milkshakes and ice cream',
    width: 1600,
    height: 1404,
    originalPriceXaf: 6500,
    salePriceXaf: 5900,
    savingsXaf: 600,
    items: ['2 burgers', '2 fries', '2 milkshakes', '1 ice cream with 2 scoops'],
  },
  {
    slug: 'shawarma-party-pack',
    title: 'Shawarma Party Pack',
    shortDescription: 'Beef shawarma and milkshakes for a quick, satisfying party order.',
    image: '/optimized/promo-shawarma-party-pack-corrected.webp',
    alt: 'ROMZ Shawarma Party Pack with beef shawarma and milkshakes',
    width: 1600,
    height: 1143,
    originalPriceXaf: 8250,
    salePriceXaf: 7400,
    savingsXaf: 850,
    items: ['3 beef shawarmas', '3 milkshakes'],
  },
  {
    slug: 'sweet-together-pack',
    title: 'Sweet Together Pack',
    shortDescription: 'A dessert-first pack for sharing swiss rolls and creamy ice cream.',
    image: '/optimized/promo-sweet-together-pack-corrected.webp',
    alt: 'ROMZ Sweet Together Pack with swiss roll cakes and ice cream',
    width: 1600,
    height: 1143,
    originalPriceXaf: 8000,
    salePriceXaf: 7200,
    savingsXaf: 800,
    items: ['4 swiss roll cakes', '4 ice creams with 2 scoops each'],
  },
  {
    slug: 'family-pack',
    title: 'Family Pack',
    shortDescription: 'A family-sized mix of burgers, crispy chicken, fries and milkshakes.',
    image: '/optimized/promo-family-pack-corrected.webp',
    alt: 'ROMZ Family Pack with burgers, crispy chicken, fries and milkshakes',
    width: 1600,
    height: 1248,
    originalPriceXaf: 16000,
    salePriceXaf: 14400,
    savingsXaf: 1600,
    items: ['4 burgers', '2 crispy chicken pieces', '4 fries', '4 milkshakes'],
  },
  {
    slug: 'ultimate-romz-party-pack',
    title: 'Ultimate ROMZ Party Pack',
    shortDescription: 'The full ROMZ party spread with burgers, shawarma, crispy chicken, fries, shakes and ice cream.',
    image: '/optimized/promo-ultimate-romz-party-pack-corrected.webp',
    alt: 'ROMZ Ultimate Party Pack with burgers, shawarma, crispy chicken, fries, milkshakes and ice cream',
    width: 1600,
    height: 1248,
    originalPriceXaf: 30500,
    salePriceXaf: 27000,
    savingsXaf: 3500,
    items: [
      '3 beef burgers',
      '3 beef shawarmas',
      '4 crispy chicken pieces',
      '4 fries',
      '4 milkshakes',
      '4 ice creams with 2 scoops each',
    ],
  },
] as const


export default function App() {
  return (
    <HelmetProvider>
      <Helmet
        defaultTitle="ROMZ | Ice Cream, Gelato & Fast Food in Bamenda"
        htmlAttributes={{ lang: 'en' }}
      >
        <link rel="icon" type="image/png" href="/favicon.png" />
      </Helmet>
      <BrowserRouter>
        <div className="min-h-dvh bg-white font-sans text-romz-text-dark">
          <Routes>
            <Route index element={<Home />} />
            <Route
              path="/menu"
              element={(
                <Suspense fallback={<div className="grid min-h-dvh place-items-center text-sm text-romz-text-gray">Loading menu…</div>}>
                  <MenuPage />
                </Suspense>
              )}
            />
            <Route path="/ice-creams" element={<IceCreamsPage />} />
            <Route path="/offers/:offerSlug" element={<OfferPage />} />
            <Route path="/gelatos" element={<GelatosPage />} />
            <Route path="/quickbites" element={<DessertsPage />} />
            <Route path="/desserts" element={<SweetsPage />} />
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

function Home() {
  const navigate = useNavigate()
  const setOrderMode = useCart((s) => s.setOrderMode)
  const setPrefilledAddress = useCart((s) => s.setPrefilledAddress)
  const setSelectedBranchPhone = useCart((s) => s.setSelectedBranchPhone)
  const [pickupOpen, setPickupOpen] = useState(false)
  const [deliveryOpen, setDeliveryOpen] = useState(false)
  const [chosenBranch, setChosenBranch] = useState<typeof ROMZ_BRANCHES[0] | null>(null)
  const [deliveryAddress, setDeliveryAddress] = useState<string | null>(null)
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

      <section className="mb-7 text-center">
        <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-romz-red">Two branches in Bamenda</div>
        <h1 className="mx-auto mt-3 max-w-3xl font-headline text-4xl font-bold leading-[0.95] text-romz-text-dark sm:text-6xl">
          Big cravings. Fresh flavour. Pure ROMZ.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-romz-text-gray sm:text-base">
          Build your own ice cream or order gelato, crispy bites, burgers, wraps and desserts in a few taps.
        </p>
        <Link to="/menu" className="btn-blue mt-5 gap-2 px-6 py-3">Browse the full menu</Link>
      </section>

      {/* Order mode toggle */}
      <div className="mb-6 flex flex-col items-center gap-3">
        <p className="font-alternate text-2xl italic text-romz-red">
          Pick Your Treat
        </p>
        <div className="flex w-full max-w-xs items-center gap-3 sm:max-w-sm">
          <button
            onClick={() => setDeliveryOpen(true)}
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-romz-red px-5 py-3 font-headline text-sm font-semibold tracking-tight text-white shadow-sm transition-all duration-200 hover:bg-romz-red-dark"
          >
            <Scooter size={16} />
            Order Delivery
          </button>
          <span className="shrink-0 font-mono text-xs font-semibold text-romz-text-dark/40">OR</span>
          <button
            onClick={() => setPickupOpen(true)}
            className="flex flex-1 items-center justify-center gap-2 rounded-full border border-gray-300 bg-white px-5 py-3 font-headline text-sm font-semibold tracking-tight text-romz-text-dark/70 shadow-sm transition-all duration-200 hover:border-romz-red/40 hover:text-romz-text-dark"
          >
            <ShoppingBag size={15} />
            Takeaway
          </button>
        </div>

        {/* Confirmation chips */}
        <AnimatePresence>
          {deliveryAddress && (
            <motion.div
              key="delivery-chip"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="flex max-w-xs items-center gap-1.5 rounded-full bg-romz-red/8 px-3 py-1.5"
            >
              <Scooter size={11} className="shrink-0 text-romz-red" />
              <span className="truncate font-mono text-[11px] uppercase tracking-widest text-romz-red">
                {deliveryAddress}
              </span>
            </motion.div>
          )}
          {chosenBranch && (
            <motion.div
              key="pickup-chip"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="flex items-center gap-1.5 rounded-full bg-romz-red/8 px-3 py-1.5"
            >
              <MapPin size={11} className="text-romz-red" />
              <span className="font-mono text-[11px] uppercase tracking-widest text-romz-red">
                {chosenBranch.name}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Pickup → branch map */}
      <BranchPickerModal
        open={pickupOpen}
        onClose={() => setPickupOpen(false)}
        onSelect={(branch) => { setChosenBranch(branch); setPickupOpen(false); setOrderMode('venue'); setSelectedBranchPhone(branch.phone); navigate('/menu') }}
      />

      {/* Delivery → address search */}
      <DeliveryAddressModal
        open={deliveryOpen}
        onClose={() => setDeliveryOpen(false)}
        onConfirm={(addr) => { setDeliveryAddress(addr); setPrefilledAddress(addr); setOrderMode('delivery'); setDeliveryOpen(false); navigate('/menu') }}
      />

      <HomePromoGrid />

      <HomeTestimonials />
    </PageShell>
  )
}


function HomePromoGrid() {
  const [
    crispyFeastPromo,
    createIceCreamPromo,
    familyPromo,
    friendsPromo,
    shawarmaPromo,
    sweetPromo,
    ultimatePromo,
  ] = HOME_PROMOS

  return (
    <section
      className="mt-8 space-y-3 sm:space-y-4"
      aria-label="ROMZ combo pack promotions"
    >
      <HomePromoTile promo={crispyFeastPromo} priority />

      <div className="grid gap-3 sm:gap-4 md:grid-cols-[1.65fr_1fr] md:items-start">
        <HomePromoTile promo={friendsPromo} />
        <div className="grid gap-3 sm:gap-4">
          <HomePromoTile promo={shawarmaPromo} />
          <HomePromoTile promo={sweetPromo} />
        </div>
      </div>

      <div className="grid gap-3 sm:gap-4 md:grid-cols-2 md:items-start">
        <HomePromoTile promo={familyPromo} />
        <HomePromoTile promo={ultimatePromo} />
      </div>

      <HomePromoTile promo={createIceCreamPromo} />
    </section>
  )
}


function HomePromoTile({
  promo,
  priority = false,
}: {
  promo: (typeof HOME_PROMOS)[number]
  priority?: boolean
}) {
  return (
    <Link
      to={promo.href}
      aria-label={`View ${promo.title}`}
      className="group block overflow-hidden rounded-[1.35rem] border border-gray-200 bg-white shadow-[0_10px_35px_rgba(26,26,26,0.06)] transition duration-300 hover:-translate-y-0.5 hover:border-romz-red/30 hover:shadow-[0_16px_45px_rgba(190,17,44,0.12)] sm:rounded-[1.75rem]"
    >
      <img
        src={promo.src}
        alt={promo.alt}
        width={promo.width}
        height={promo.height}
        className="block h-auto w-full"
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : undefined}
      />
    </Link>
  )
}


function OfferPage() {
  const { offerSlug } = useParams()
  const add = useCart((s) => s.add)
  const [added, setAdded] = useState(false)
  const offer = PARTY_OFFERS.find((item) => item.slug === offerSlug)

  if (!offer) return <Navigate to="/" replace />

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
          to="/"
          className="mb-5 inline-flex items-center rounded-full border border-gray-200 bg-white px-4 py-2 font-mono text-[10px] uppercase tracking-widest text-romz-text-gray transition hover:border-romz-red/30 hover:text-romz-red"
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


function HomeTestimonials() {
  return (
    <motion.section
      variants={fadeUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.2 }}
      className="mb-4 mt-6"
    >
      <div className="text-center">
        <Link to="/experience" className="chip mx-auto inline-flex cursor-pointer transition-colors duration-200 hover:bg-romz-red/80 hover:text-white">
          What guests say
        </Link>
      </div>
    </motion.section>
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
  cbRef.current = onMarkerClick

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
              <div style="width:54px;height:54px;background:#BE112C;border-radius:50%;border:3px solid #fff;display:flex;align-items:center;justify-content:center;overflow:hidden;box-shadow:0 4px 20px rgba(190,17,44,0.6);">
                <img src="/optimized/romz-logo-marker.webp" style="width:42px;height:42px;object-fit:contain;" draggable="false" />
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
            )
          })
        })
        map.controls[google.maps.ControlPosition.RIGHT_BOTTOM].push(geoBtn)
      }
    })

    return () => {
      mounted = false
      overlays.forEach(o => o.setMap(null))
    }
  }, [])

  return <div ref={containerRef} className="w-full h-full" />
}

/* ── Branch Picker Modal ── */
function BranchPickerModal({
  open,
  onClose,
  onSelect,
}: {
  open: boolean
  onClose: () => void
  onSelect: (branch: typeof ROMZ_BRANCHES[0]) => void
}) {
  const [activeBranch, setActiveBranch] = useState<typeof ROMZ_BRANCHES[0] | null>(null)
  const handleClose = () => {
    setActiveBranch(null)
    onClose()
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="branch-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            onClick={handleClose}
          />

          {/* Sheet */}
          <motion.div
            key="branch-sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[88vh] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl md:inset-y-0 md:right-0 md:left-auto md:bottom-0 md:w-[460px] md:max-h-none md:rounded-l-3xl md:rounded-tr-none"
          >
            {/* Header */}
            <div className="shrink-0 bg-romz-red px-5 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-white/60">
                    Takeaway
                  </p>
                  <h2 className="font-headline text-xl font-bold text-white">
                    Select Location
                  </h2>
                </div>
                <button
                  onClick={handleClose}
                  aria-label="Close"
                  className="flex size-9 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Location bar */}
              <div className="mt-3 flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-2.5">
                <MapPin size={14} className="shrink-0 text-white/70" />
                <span className="flex-1 font-sans text-sm text-white/90">Bamenda, Cameroon</span>
              </div>
            </div>

            {/* Interactive MapLibre map */}
            <div className="shrink-0 overflow-hidden" style={{ height: 240 }}>
              <BranchMap onMarkerClick={setActiveBranch} />
            </div>

            {/* Branch detail — shown only after a pin is tapped */}
            <div className="flex-1 overflow-y-auto">
              <AnimatePresence mode="wait">
                {!activeBranch ? (
                  <motion.div
                    key="hint"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center justify-center gap-2 px-5 py-10 text-center"
                  >
                    <MapPin size={28} className="text-romz-red/25" />
                    <p className="font-mono text-xs uppercase tracking-widest text-romz-text-dark/40">
                      Tap a pin on the map to select your branch
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key={activeBranch.name}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="flex flex-col"
                  >
                    {/* Branch details + CTA */}
                    <div className="flex items-center justify-between gap-4 px-5 py-5">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-romz-red/10">
                          <MapPin size={15} className="text-romz-red" />
                        </div>
                        <div>
                          <div className="font-headline text-base font-bold text-romz-text-dark">
                            {activeBranch.name}
                          </div>
                          <div className="mt-0.5 font-sans text-xs text-romz-text-dark/55">
                            {activeBranch.area}
                          </div>
                          <div className="mt-1.5 flex items-center gap-1.5">
                            {activeBranch === ROMZ_BRANCHES[0] && (
                              <span className="ml-1 rounded-full bg-romz-red/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-romz-red">
                                Flagship
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => onSelect(activeBranch)}
                        className="shrink-0 rounded-full bg-romz-red px-4 py-2 font-headline text-sm font-semibold text-white shadow-sm transition-all hover:bg-romz-red/90 active:scale-95"
                      >
                        Order Here
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

/* ── Delivery Address Modal (Google Maps JS API + Places Autocomplete) ── */
function DeliveryAddressModal({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean
  onClose: () => void
  onConfirm: (address: string) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<google.maps.Map | null>(null)
  const markerRef = useRef<google.maps.Marker | null>(null)
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null)
  const [address, setAddress] = useState('')
  const [etaText, setEtaText] = useState<string | null>(null)
  const [locating, setLocating] = useState(false)
  const [geoError, setGeoError] = useState<string | null>(null)
  const handleClose = () => {
    setAddress('')
    setEtaText(null)
    setLocating(false)
    setGeoError(null)
    if (inputRef.current) inputRef.current.value = ''
    mapInstanceRef.current = null
    markerRef.current = null
    autocompleteRef.current = null
    onClose()
  }

  const handleUseLocation = () => {
    if (!navigator.geolocation) return
    setLocating(true)
    setGeoError(null)

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await loadGoogleMaps()
          const latLng = new google.maps.LatLng(pos.coords.latitude, pos.coords.longitude)

          // Move map immediately — don't wait for geocoding
          mapInstanceRef.current?.panTo(latLng)
          mapInstanceRef.current?.setZoom(16)
          markerRef.current?.setPosition(latLng)
          markerRef.current?.setVisible(true)

          new google.maps.Geocoder().geocode({ location: latLng }, (results, status) => {
            setLocating(false)
            const label =
              status === 'OK' && results?.[0]
                ? results[0].formatted_address
                : `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`
            setAddress(label)
            if (inputRef.current) inputRef.current.value = label
            getDeliveryEta(latLng, setEtaText)
          })
        } catch {
          setLocating(false)
          setGeoError('Could not load map. Try searching manually.')
        }
      },
      (err) => {
        setLocating(false)
        setGeoError(
          err.code === 1
            ? 'Location access denied — allow it in your browser (lock icon in address bar).'
            : err.code === 2
            ? 'Location unavailable — check Windows Settings → Privacy → Location is enabled.'
            : 'Location timed out — check your connection or search manually.'
        )
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 }
    )
  }

  // Init map + Places Autocomplete once the DOM is ready
  useEffect(() => {
    if (!open) return
    let mounted = true
    const timer = setTimeout(() => {
      if (!mounted || !mapContainerRef.current || !inputRef.current) return
      loadGoogleMaps().then(() => {
        if (!mounted || !mapContainerRef.current || !inputRef.current) return

        const map = new google.maps.Map(mapContainerRef.current, {
          center: { lat: 5.9634, lng: 10.1416 },
          zoom: 13,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        })
        mapInstanceRef.current = map

        const marker = new google.maps.Marker({ map, visible: false })
        markerRef.current = marker

        const ac = new google.maps.places.Autocomplete(inputRef.current, {
          componentRestrictions: { country: 'cm' },
          fields: ['geometry', 'formatted_address', 'name'],
        })
        autocompleteRef.current = ac

        ac.addListener('place_changed', () => {
          const place = ac.getPlace()
          if (!place.geometry?.location) return
          const label = place.formatted_address ?? place.name ?? ''
          setAddress(label)
          map.panTo(place.geometry.location)
          map.setZoom(16)
          marker.setPosition(place.geometry.location)
          marker.setVisible(true)
          getDeliveryEta(place.geometry.location, setEtaText)
        })
      })
    }, 100)
    return () => { mounted = false; clearTimeout(timer) }
  }, [open])

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="delivery-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            onClick={handleClose}
          />

          <motion.div
            key="delivery-sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[92vh] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl md:inset-y-0 md:right-0 md:left-auto md:bottom-0 md:w-[460px] md:max-h-none md:rounded-l-3xl md:rounded-tr-none"
          >
            {/* Header */}
            <div className="shrink-0 bg-romz-red px-5 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-white/60">Order Delivery</p>
                  <h2 className="font-headline text-xl font-bold text-white">Add Delivery Address</h2>
                </div>
                <button onClick={handleClose} aria-label="Close"
                  className="flex size-9 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25">
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Search input — Google Places Autocomplete attaches here */}
            <div className="shrink-0 px-5 pt-5 pb-3">
              <div className="mb-2 flex items-center justify-between">
                <label className="font-headline text-sm font-semibold text-romz-text-dark">
                  Search location <span className="text-romz-red">*</span>
                </label>
                {typeof navigator !== 'undefined' && navigator.geolocation && (
                  <button
                    onClick={handleUseLocation}
                    disabled={locating}
                    className="flex items-center gap-1.5 rounded-full border border-romz-red/25 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-romz-red transition-all hover:bg-romz-red/5 disabled:opacity-50"
                  >
                    {locating ? (
                      <svg className="animate-spin" xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/></svg>
                    )}
                    Use my location
                  </button>
                )}
              </div>
              {geoError && (
                <p className="mb-2 rounded-xl bg-red-50 px-3 py-2 font-mono text-[11px] text-red-600">{geoError}</p>
              )}
              <div className="relative">
                <input
                  ref={inputRef}
                  onChange={() => { setAddress(''); setEtaText(null); setGeoError(null) }}
                  placeholder="Quarter, street or landmark in Bamenda…"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50 py-3.5 pl-4 pr-11 text-sm text-romz-text-dark outline-none placeholder:text-romz-text-dark/35 focus:border-romz-red/50 focus:bg-white"
                />
                <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-romz-text-dark/35">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
                </div>
              </div>
            </div>

            {/* Scrollable body: Google Map + ETA chip + manual address field */}
            <div className="flex-1 overflow-y-auto">
              <div ref={mapContainerRef} className="w-full" style={{ height: 300 }} />

              {etaText && (
                <div className="mx-5 mt-4 flex items-center gap-2.5 rounded-2xl bg-green-50 px-4 py-3">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                  <span className="font-mono text-xs text-green-700">{etaText} estimated delivery</span>
                </div>
              )}

              <div className="space-y-3 px-5 py-5">
                <p className="text-xs text-romz-text-dark/50">
                  Can't find your address?{' '}
                  <span className="font-semibold text-romz-red">Enter below.</span>
                </p>
                <div>
                  <label className="mb-1.5 block font-headline text-xs font-semibold text-romz-text-dark">
                    Address <span className="text-romz-red">*</span>
                  </label>
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Quarter, street or landmark…"
                    className="w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-romz-text-dark outline-none placeholder:text-romz-text-dark/35 focus:border-romz-red/50 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Footer CTA */}
            <div className="shrink-0 border-t border-gray-100 bg-white px-5 py-4">
              <button
                disabled={!address.trim()}
                onClick={() => { onConfirm(address.trim()); handleClose() }}
                className="btn-blue w-full py-3.5 text-sm disabled:opacity-40"
              >
                Continue
              </button>
              <p className="mt-2 text-center font-mono text-[10px] uppercase tracking-widest text-romz-text-dark/35">
                Delivering within Bamenda area
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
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

function IceCreamsPage() {
  const addCustom = useCart((s) => s.addCustom)
  const defaultServer = { id: 'custom-creation', name: 'Custom Scoop Selection', priceXaf: 1500 }
  const [selectedServer] = useState<{ id: string; name: string; priceXaf: number }>(defaultServer)
  const [selectedFlavors, setSelectedFlavors] = useState<string[]>([])
  const iceCreamPrice = selectedFlavors.length === 3 ? 2000 : 1500
  const [selectedToppings, setSelectedToppings] = useState<string[]>([])
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isSuccess, setIsSuccess] = useState(false)

  const toggleItem = (list: string[], item: string, limit: number, setter: (val: string[]) => void) => {
    if (list.includes(item)) {
      setter(list.filter((x) => x !== item))
      setErrorMsg(null)
    } else {
      if (list.length < limit) {
        setter([...list, item])
        setErrorMsg(null)
      } else {
        setErrorMsg(`You can only choose up to ${limit} items.`)
        setTimeout(() => setErrorMsg(null), 2500)
      }
    }
  }

  const handleAdd = () => {
    if (!selectedServer || selectedFlavors.length < 2) {
      setErrorMsg('Choose at least 2 flavours to continue.')
      return
    }
    addCustom({ ...selectedServer, priceXaf: iceCreamPrice }, {
      server: selectedServer.name,
      flavors: selectedFlavors,
      toppings: selectedToppings,
    })
    setSelectedFlavors([])
    setSelectedToppings([])
    setIsSuccess(true)
    setTimeout(() => setIsSuccess(false), 2000)
  }

  return (
    <PageShell
      title="Build Your Own Ice Cream | ROMZ"
      description="Create your perfect artisan ice cream. Pick two flavors and two toppings."
    >
      <section className="overflow-hidden rounded-luxeLg border border-gray-200">
        <img
          src="/optimized/home-create-ice-cream.webp"
          alt="Create your own ice cream at ROMZ"
          width="1200"
          height="560"
          className="w-full"
          fetchPriority="high"
        />
      </section>

      <div className="relative mx-auto max-w-4xl py-12 px-4">
        {/* Faint background illustrations */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {/* Ice cream cone with top hat — top right */}
          <svg className="absolute -right-4 top-0 w-48 opacity-[0.06] text-romz-red" viewBox="0 0 100 170" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="33" y="8" width="34" height="24" rx="2"/>
            <ellipse cx="50" cy="32" rx="22" ry="5"/>
            <line x1="33" y1="24" x2="67" y2="24"/>
            <circle cx="50" cy="60" r="22"/>
            <path d="M28 72 L50 155 L72 72"/>
            <line x1="34" y1="90" x2="66" y2="90"/>
            <line x1="38" y1="108" x2="63" y2="108"/>
            <line x1="43" y1="126" x2="58" y2="126"/>
          </svg>

          {/* Burger with sunglasses — middle left */}
          <svg className="absolute -left-6 top-1/3 w-52 opacity-[0.06] text-romz-red" viewBox="0 0 120 110" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 50 Q18 14 60 14 Q102 14 102 50"/>
            <line x1="18" y1="50" x2="102" y2="50"/>
            <rect x="28" y="26" width="22" height="14" rx="7"/>
            <rect x="70" y="26" width="22" height="14" rx="7"/>
            <line x1="50" y1="33" x2="70" y2="33"/>
            <line x1="18" y1="33" x2="28" y2="33"/>
            <line x1="92" y1="33" x2="102" y2="33"/>
            <path d="M14 60 Q30 52 46 60 Q62 52 78 60 Q94 52 106 60"/>
            <rect x="16" y="63" width="88" height="13" rx="5"/>
            <path d="M16 76 L16 88 Q16 100 60 100 Q104 100 104 88 L104 76"/>
          </svg>

          {/* Scissors — bottom right */}
          <svg className="absolute right-4 bottom-32 w-36 opacity-[0.06] text-romz-red" viewBox="0 0 100 130" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="28" cy="95" r="16"/>
            <circle cx="72" cy="95" r="16"/>
            <line x1="28" y1="79" x2="50" y2="48"/>
            <line x1="72" y1="79" x2="50" y2="48"/>
            <line x1="50" y1="48" x2="20" y2="8"/>
            <line x1="50" y1="48" x2="80" y2="8"/>
            <circle cx="50" cy="48" r="4" fill="currentColor"/>
          </svg>

          {/* Popped soda can — bottom left */}
          <svg className="absolute left-8 bottom-16 w-32 opacity-[0.06] text-romz-red" viewBox="0 0 80 140" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 45 L14 118 Q14 132 40 132 Q66 132 66 118 L66 45"/>
            <ellipse cx="40" cy="45" rx="26" ry="9"/>
            <path d="M36 40 L34 26 Q33 20 40 21 Q47 22 46 28 L44 40"/>
            <circle cx="40" cy="14" r="3.5"/>
            <circle cx="28" cy="6" r="2.5"/>
            <circle cx="52" cy="9" r="2.5"/>
            <circle cx="33" cy="1" r="2"/>
            <circle cx="48" cy="3" r="1.5"/>
            <line x1="14" y1="58" x2="66" y2="58"/>
            <line x1="14" y1="108" x2="66" y2="108"/>
          </svg>
        </div>

        <div className="mt-12 space-y-16">
          {/* Step 1: Flavors */}
          <section>
            <div className="mb-6 flex items-center gap-3">
              <span className="flex size-8 items-center justify-center rounded-full bg-romz-red text-white font-mono text-sm">1</span>
              <h3 className="font-headline text-xl font-bold">Pick 2 – 3 Flavors</h3>
            </div>
            <div className="space-y-6">
              {Object.entries(CONFIGURATOR_DATA.flavors).map(([cat, list]) => (
                <div key={cat}>
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="inline-flex rounded-full bg-romz-red px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-white">
                      {cat} flavors
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                    {list.map((flavor, flavorIndex) => {
                      const active = selectedFlavors.includes(flavor.name)
                      const shouldLoadImmediately = cat === 'Nuts' && flavorIndex < 4

                      return (
                      <button
                        key={flavor.name}
                        onClick={() => toggleItem(selectedFlavors, flavor.name, 3, setSelectedFlavors)}
                        aria-pressed={active}
                        className={`group overflow-hidden rounded-[1.5rem] border bg-white text-left transition-all ${
                          active
                            ? 'border-romz-red text-romz-red shadow-[0_14px_32px_rgba(250,1,43,0.16)]'
                            : 'border-gray-100 text-romz-text-dark shadow-[0_8px_24px_rgba(26,26,26,0.05)] hover:-translate-y-0.5 hover:border-romz-red/30 hover:shadow-[0_14px_32px_rgba(250,1,43,0.09)]'
                        }`}
                      >
                        <span
                          className={`relative block aspect-square w-full overflow-hidden ${
                            active
                              ? 'ring-4 ring-inset ring-romz-red'
                              : ''
                          }`}
                        >
                          <img
                            src={flavor.image}
                            alt={`${flavor.name} ice cream flavor`}
                            width="420"
                            height="420"
                            loading={shouldLoadImmediately ? 'eager' : 'lazy'}
                            decoding="async"
                            className="size-full object-cover transition duration-500 group-hover:scale-[1.06]"
                          />
                          <span className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/45 to-transparent" />
                          {active && (
                            <span className="absolute right-2 top-2 grid size-7 place-items-center rounded-full border-2 border-white bg-romz-red text-xs font-bold text-white shadow-lg">
                              ✓
                            </span>
                          )}
                        </span>
                        <span className="block min-h-12 px-3 py-3 text-center font-headline text-sm font-bold leading-tight">
                          {flavor.name}
                        </span>
                      </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Step 2: Toppings */}
          <section>
            <div className="mb-6 flex items-center gap-3">
              <span className="flex size-8 items-center justify-center rounded-full bg-romz-red text-white font-mono text-sm">2</span>
              <h3 className="font-headline text-xl font-bold">Any 2 toppings</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {CONFIGURATOR_DATA.toppings.map((t) => (
                <button
                  key={t}
                  onClick={() => toggleItem(selectedToppings, t, 2, setSelectedToppings)}
                  aria-pressed={selectedToppings.includes(t)}
                  className={`rounded-full border px-4 py-2 text-sm md:px-8 md:py-4 md:text-lg font-medium transition-all ${
                    selectedToppings.includes(t)
                      ? 'bg-romz-red border-romz-red text-white shadow-md'
                      : 'bg-white border-gray-200 text-romz-text-dark hover:border-romz-red/30'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </section>

          {/* Action bar */}
          <div className="sticky bottom-24 z-30 flex flex-col items-center gap-4 rounded-3xl border border-gray-100 bg-white/95 p-4 shadow-2xl backdrop-blur-md sm:p-6">
            {errorMsg && (
              <div className="animate-bounce rounded-full bg-romz-red px-4 py-1 text-xs text-white">
                {errorMsg}
              </div>
            )}
            <div className="flex w-full max-w-lg items-center justify-between gap-3 text-xs text-romz-text-gray">
              <span>{selectedFlavors.length}/3 flavours</span>
              <span>{selectedToppings.length}/2 toppings</span>
            </div>
            <div className="flex w-full max-w-lg items-center gap-3">
              <button
                onClick={() => { setSelectedFlavors([]); setSelectedToppings([]) }}
                className="btn-ghost flex-none border border-gray-100 px-6 py-4"
              >
                Clear
              </button>
              <button
                disabled={selectedFlavors.length < 2}
                onClick={handleAdd}
                className={`btn-blue flex-1 py-4 text-center transition-all disabled:opacity-40 disabled:grayscale ${isSuccess ? 'scale-105 bg-green-600' : ''}`}
              >
                {isSuccess ? 'Added to Cart! ✓' : `Add Custom Ice Cream — ${formatXaf(iceCreamPrice)}`}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4">
        <img
          src="/optimized/ice-cream-secondary.webp"
          alt="ROMZ Ice Cream"
          width="1400"
          height="653"
          className="w-full overflow-hidden rounded-luxeLg border border-gray-200"
          loading="lazy"
        />
      </div>
    </PageShell>
  )
}

function GelatoSundaeCard() {
  const add = useCart((s) => s.add)
  const [added, setAdded] = useState(false)
  const item = { id: 'gl-sundae-mix', name: 'Mix Flavors Gelato Sundae', priceXaf: 2000 }

  const handleAdd = () => {
    add(item)
    setAdded(true)
    setTimeout(() => setAdded(false), 1200)
  }

  return (
    <button
      onClick={handleAdd}
      className="group relative mx-auto w-full max-w-lg overflow-hidden rounded-2xl border border-gray-100 bg-white active:scale-[0.98] transition-transform duration-150"
    >
      <img
        src="/optimized/products/product-ice-cream.webp"
        alt="Mix Flavors Gelato Sundae"
        width="960"
        height="720"
        className="w-full object-contain p-6"
        loading="eager"
      />
      {added && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 transition-opacity duration-300">
          <div className="flex size-16 items-center justify-center rounded-full bg-green-500 text-white text-2xl font-bold shadow-lg">
            ✓
          </div>
        </div>
      )}
    </button>
  )
}

function GelatosPage() {
  return (
    <PageShell title="Signature Gelatos | ROMZ" description="Ready-to-order pre-made signature gelato creations.">
      <section className="overflow-hidden rounded-luxeLg border border-gray-200">
        <img
          src="/optimized/legacy-gelato-banner.webp"
          alt="ROMZ Signature Gelatos"
          className="w-full"
          fetchPriority="high"
        />
      </section>
      <div className="relative mx-auto max-w-7xl py-8 px-4 sm:px-6 lg:px-8">
        {/* Faint background illustrations */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {/* Ice cream cone with top hat — top right */}
          <svg className="absolute -right-4 top-0 w-48 opacity-[0.06] text-romz-red" viewBox="0 0 100 170" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="33" y="8" width="34" height="24" rx="2"/>
            <ellipse cx="50" cy="32" rx="22" ry="5"/>
            <line x1="33" y1="24" x2="67" y2="24"/>
            <circle cx="50" cy="60" r="22"/>
            <path d="M28 72 L50 155 L72 72"/>
            <line x1="34" y1="90" x2="66" y2="90"/>
            <line x1="38" y1="108" x2="63" y2="108"/>
            <line x1="43" y1="126" x2="58" y2="126"/>
          </svg>

          {/* Burger with sunglasses — top left */}
          <svg className="absolute -left-6 top-10 w-52 opacity-[0.06] text-romz-red" viewBox="0 0 120 110" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 50 Q18 14 60 14 Q102 14 102 50"/>
            <line x1="18" y1="50" x2="102" y2="50"/>
            <rect x="28" y="26" width="22" height="14" rx="7"/>
            <rect x="70" y="26" width="22" height="14" rx="7"/>
            <line x1="50" y1="33" x2="70" y2="33"/>
            <line x1="18" y1="33" x2="28" y2="33"/>
            <line x1="92" y1="33" x2="102" y2="33"/>
            <path d="M14 60 Q30 52 46 60 Q62 52 78 60 Q94 52 106 60"/>
            <rect x="16" y="63" width="88" height="13" rx="5"/>
            <path d="M16 76 L16 88 Q16 100 60 100 Q104 100 104 88 L104 76"/>
          </svg>

          {/* Scissors — center right */}
          <svg className="absolute right-8 top-1/2 w-36 opacity-[0.06] text-romz-red" viewBox="0 0 100 130" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="28" cy="95" r="16"/>
            <circle cx="72" cy="95" r="16"/>
            <line x1="28" y1="79" x2="50" y2="48"/>
            <line x1="72" y1="79" x2="50" y2="48"/>
            <line x1="50" y1="48" x2="20" y2="8"/>
            <line x1="50" y1="48" x2="80" y2="8"/>
            <circle cx="50" cy="48" r="4" fill="currentColor"/>
          </svg>

          {/* Popped soda can — bottom left */}
          <svg className="absolute left-10 bottom-10 w-32 opacity-[0.06] text-romz-red" viewBox="0 0 80 140" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 45 L14 118 Q14 132 40 132 Q66 132 66 118 L66 45"/>
            <ellipse cx="40" cy="45" rx="26" ry="9"/>
            <path d="M36 40 L34 26 Q33 20 40 21 Q47 22 46 28 L44 40"/>
            <circle cx="40" cy="14" r="3.5"/>
            <circle cx="28" cy="6" r="2.5"/>
            <circle cx="52" cy="9" r="2.5"/>
            <circle cx="33" cy="1" r="2"/>
            <circle cx="48" cy="3" r="1.5"/>
            <line x1="14" y1="58" x2="66" y2="58"/>
            <line x1="14" y1="108" x2="66" y2="108"/>
          </svg>

          {/* Extra cone — bottom right for more litter */}
          <svg className="absolute right-16 bottom-8 w-28 opacity-[0.05] text-romz-red" viewBox="0 0 100 170" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="33" y="8" width="34" height="24" rx="2"/>
            <ellipse cx="50" cy="32" rx="22" ry="5"/>
            <circle cx="50" cy="60" r="22"/>
            <path d="M28 72 L50 155 L72 72"/>
            <line x1="34" y1="90" x2="66" y2="90"/>
            <line x1="38" y1="108" x2="63" y2="108"/>
          </svg>
        </div>

        <LuxeH1>Gelatos</LuxeH1>
        <LuxeH2>Pre-made signature creations</LuxeH2>
        <div className="mt-12 flex justify-center">
          <GelatoSundaeCard />
        </div>

        <div className="mt-10 overflow-hidden rounded-luxeLg border border-gray-200">
          <img
            src="/optimized/legacy-known-for-banner-2.webp"
            alt="ROMZ — What we are known for"
            className="w-full"
            loading="lazy"
          />
        </div>
      </div>
    </PageShell>
  )
}

function DessertCard({ id, name, priceXaf, images }: { id: string; name: string; priceXaf: number; images: string[] }) {
  const add = useCart((s) => s.add)
  const [added, setAdded] = useState(false)
  const item = { id, name, priceXaf }

  const handleAdd = () => {
    add(item)
    setAdded(true)
    setTimeout(() => setAdded(false), 1200)
  }

  return (
    <button
      onClick={handleAdd}
      className="group relative w-full overflow-hidden rounded-2xl border border-gray-100 bg-white active:scale-[0.98] transition-transform duration-150"
    >
      <img
        src={images[0]}
        alt={name}
        className="w-full object-contain p-6"
        loading="lazy"
      />
      {added && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 transition-opacity duration-300">
          <div className="flex size-16 items-center justify-center rounded-full bg-green-500 text-white text-2xl font-bold shadow-lg">
            ✓
          </div>
        </div>
      )}
    </button>
  )
}

const DESSERT_PRODUCTS = [
  { id: 'ds-2', name: 'Beef Burger', priceXaf: 1000, images: ['/optimized/products/product-beef-burger.webp'] },
  { id: 'ds-chicken-burger', name: 'Chicken Burger', priceXaf: 1000, images: ['/optimized/products/product-chicken-burger.webp'] },
  { id: 'ds-3', name: 'Chicken Pops & Fries', priceXaf: 3000, images: ['/optimized/products/product-chicken-pops-fries.webp'] },
  { id: 'ds-4', name: 'Medium Size Crispy', priceXaf: 3500, images: ['/optimized/products/product-medium-crispy-chicken.webp'] },
  { id: 'ds-potato-fries', name: 'Potato Fries', priceXaf: 1000, images: ['/optimized/products/product-potato-fries.webp'] },
  { id: 'ds-beef-shawarma', name: 'Beef Shawarma Wraps', priceXaf: 1500, images: ['/optimized/products/product-beef-shawarma-wrap.webp'] },
  { id: 'ds-chicken-shawarma', name: 'Chicken Shawarma Wraps', priceXaf: 1500, images: ['/optimized/products/product-chicken-shawarma-wrap.webp'] },
]

function DessertsPage() {
  return (
    <PageShell title="Desserts & Savory | ROMZ" description="Everything from crispy chicken and wraps to combos and snacks.">
      <section className="overflow-hidden rounded-luxeLg border border-gray-200">
        <img
          src="/optimized/legacy-dessert-hero.webp"
          alt="ROMZ Desserts & Savory"
          className="w-full"
          fetchPriority="high"
        />
      </section>
      <div className="relative mx-auto max-w-7xl py-8 px-4 sm:px-6 lg:px-8">
        {/* Background art */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <svg className="absolute -right-4 top-0 w-48 opacity-[0.06] text-romz-red" viewBox="0 0 100 170" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="33" y="8" width="34" height="24" rx="2"/><ellipse cx="50" cy="32" rx="22" ry="5"/><line x1="33" y1="24" x2="67" y2="24"/><circle cx="50" cy="60" r="22"/><path d="M28 72 L50 155 L72 72"/><line x1="34" y1="90" x2="66" y2="90"/><line x1="38" y1="108" x2="63" y2="108"/>
          </svg>
          <svg className="absolute -left-6 top-1/3 w-52 opacity-[0.06] text-romz-red" viewBox="0 0 120 110" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 50 Q18 14 60 14 Q102 14 102 50"/><line x1="18" y1="50" x2="102" y2="50"/><rect x="28" y="26" width="22" height="14" rx="7"/><rect x="70" y="26" width="22" height="14" rx="7"/><line x1="50" y1="33" x2="70" y2="33"/><line x1="18" y1="33" x2="28" y2="33"/><line x1="92" y1="33" x2="102" y2="33"/><path d="M14 60 Q30 52 46 60 Q62 52 78 60 Q94 52 106 60"/><rect x="16" y="63" width="88" height="13" rx="5"/><path d="M16 76 L16 88 Q16 100 60 100 Q104 100 104 88 L104 76"/>
          </svg>
          <svg className="absolute right-4 bottom-32 w-36 opacity-[0.06] text-romz-red" viewBox="0 0 100 130" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="28" cy="95" r="16"/><circle cx="72" cy="95" r="16"/><line x1="28" y1="79" x2="50" y2="48"/><line x1="72" y1="79" x2="50" y2="48"/><line x1="50" y1="48" x2="20" y2="8"/><line x1="50" y1="48" x2="80" y2="8"/><circle cx="50" cy="48" r="4" fill="currentColor"/>
          </svg>
          <svg className="absolute left-8 bottom-16 w-32 opacity-[0.06] text-romz-red" viewBox="0 0 80 140" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 45 L14 118 Q14 132 40 132 Q66 132 66 118 L66 45"/><ellipse cx="40" cy="45" rx="26" ry="9"/><path d="M36 40 L34 26 Q33 20 40 21 Q47 22 46 28 L44 40"/><circle cx="40" cy="14" r="3.5"/><circle cx="28" cy="6" r="2.5"/><circle cx="52" cy="9" r="2.5"/><line x1="14" y1="58" x2="66" y2="58"/><line x1="14" y1="108" x2="66" y2="108"/>
          </svg>
        </div>

        <LuxeH2>Sweet and savory favorites for every craving</LuxeH2>

        <div id="food-combos" className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2">
          {DESSERT_PRODUCTS.map((p, i) => (
            <div
              key={p.id}
              className={
                DESSERT_PRODUCTS.length % 2 !== 0 && i === DESSERT_PRODUCTS.length - 1
                  ? 'sm:col-span-2 sm:mx-auto sm:w-[calc(50%-1rem)]'
                  : ''
              }
            >
              <DessertCard {...p} />
            </div>
          ))}
        </div>
      </div>
    </PageShell>
  )
}

const SWEETS_PRODUCTS = [
  { id: 'sw-milkshake', name: 'Milk Shake', priceXaf: 1500, images: ['/optimized/products/product-milkshake.webp'] },
  { id: 'sw-ice-cream', name: 'Ice Cream Cup (2 Scoops)', priceXaf: 1000, images: ['/optimized/products/product-ice-cream.webp'] },
  { id: 'sw-milky-popcorn', name: 'Milky Popcorn', priceXaf: 500, images: ['/optimized/products/product-milky-popcorn.webp'] },
  { id: 'sw-slush-drink', name: 'Slush Drink', priceXaf: 1000, images: ['/optimized/products/product-slush-drink.webp'] },
  { id: 'sw-cake', name: 'Swiss Roll Cake', priceXaf: 1000, images: ['/optimized/products/product-swiss-roll-cake.webp'] },
]

function SweetsPage() {
  return (
    <PageShell title="Desserts | ROMZ" description="Milkshakes and cakes — sweet treats from ROMZ.">
      <div className="relative mx-auto max-w-7xl py-8 px-4 sm:px-6 lg:px-8">
        <LuxeH1>Desserts</LuxeH1>
        <LuxeH2>Milkshakes and cakes to satisfy your sweet tooth</LuxeH2>

        <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2">
          {SWEETS_PRODUCTS.map((p, i) => (
            <div
              key={p.id}
              className={
                SWEETS_PRODUCTS.length % 2 !== 0 && i === SWEETS_PRODUCTS.length - 1
                  ? 'sm:col-span-2 sm:mx-auto sm:w-[calc(50%-1rem)]'
                  : ''
              }
            >
              <DessertCard {...p} />
            </div>
          ))}
        </div>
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

function ReviewCard({ id, text }: { id: number; text: string; rotation: number }) {
  // Mostly 5 stars, occasionally 4 stars for authenticity
  const starsCount = id % 4 === 0 ? 4 : 5;

  return (
    <div className="paper-grain group relative break-inside-avoid overflow-hidden rounded-md border border-gray-200 bg-white p-6 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md mb-6">
      <div className="absolute bottom-0 left-0 top-0 w-1 bg-romz-red transition-all duration-300 group-hover:w-1.5" />
      
      <div className="mb-3 flex items-center gap-1 text-[#C6A15B]">
        {Array.from({ length: 5 }).map((_, i) => (
          <svg 
            key={i} 
            className={`h-4 w-4 drop-shadow-sm ${i < starsCount ? 'fill-current' : 'fill-transparent stroke-current stroke-2 opacity-40'}`} 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
          </svg>
        ))}
      </div>

      <p className="font-sans text-sm leading-relaxed text-romz-text-dark sm:text-base">
        “{text}”
      </p>
    </div>
  )
}

const GOOGLE_BRANCHES = [
  { name: 'ROMZ S-Bend Mile 3', url: 'https://share.google/PQLIMIWZViqbU3kl3' },
  { name: 'ROMZ Sonac Street', url: 'https://share.google/qVKe3YRqcK56VjmOZ' },
]

function GoogleReviewDropdown() {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative inline-block">
      <button
        onClick={() => setOpen((v) => !v)}
        className="btn-blue drop-shadow-md px-6 py-4 flex items-center gap-2"
      >
        Leave a Review on Google
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          className={`w-4 h-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute left-1/2 z-20 mt-2 w-64 -translate-x-1/2 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl">
            <div className="border-b border-gray-100 px-4 py-2.5 font-mono text-[10px] uppercase tracking-widest text-romz-text-dark/50">
              Select your branch
            </div>
            {GOOGLE_BRANCHES.map((b) => (
              <a
                key={b.name}
                href={b.url}
                target="_blank"
                rel="noreferrer"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between px-4 py-3.5 text-sm font-semibold text-romz-text-dark transition-colors hover:bg-romz-red/5 hover:text-romz-red"
              >
                {b.name}
                <span className="font-mono text-[10px] text-romz-red/50">→</span>
              </a>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function Experience() {
  return (
    <PageShell
      title="ROMZ Customer Experiences"
      description="Read what food lovers say about ROMZ’s ice creams, gelatos, and savory treats. Pure testimonials – a wall of sweet satisfaction."
    >
      <Link to="/quickbites" className="block overflow-hidden rounded-luxeLg border border-gray-200 transition-opacity duration-300 hover:opacity-90">
        <img
          src="/optimized/legacy-shawarma-wraps-banner.webp"
          alt="ROMZ Experience"
          className="w-full"
          fetchPriority="high"
        />
      </Link>
      <div className="mx-auto max-w-7xl pt-8 sm:pt-12">
        <div className="mb-12 text-center md:mb-16">
          <div className="mt-8 flex justify-center">
            <GoogleReviewDropdown />
          </div>
        </div>
        
        <div className="columns-1 gap-6 sm:columns-2 lg:columns-3 xl:columns-4">
          {REVIEWS.map((r) => (
            <ReviewCard key={r.id} {...r} />
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4">
        <Link to="/ice-creams" className="block transition-opacity duration-300 hover:opacity-90">
          <img
            src="/optimized/legacy-home-page-banner-2.webp"
            alt="ROMZ"
            className="w-full overflow-hidden rounded-luxeLg border border-gray-200"
            loading="lazy"
          />
        </Link>
      </div>
    </PageShell>
  )
}

function Contact() {
  return (
    <PageShell
      title="Contact ROMZ | Bamenda Branches & Directions"
      description="Find ROMZ at S-Bend Mile 3 or Sonac Street in Bamenda. Get directions, call a branch, or order through WhatsApp."
    >
      <LuxeH1>Visit Us</LuxeH1>
      <LuxeH2>We’re always here</LuxeH2>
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
  const [activeBranch, setActiveBranch] = useState(ROMZ_BRANCHES[0])
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<google.maps.Map | null>(null)
  const markerRef = useRef<google.maps.Marker | null>(null)
  const infoRef = useRef<google.maps.InfoWindow | null>(null)

  useEffect(() => {
    let mounted = true
    loadGoogleMaps().then(() => {
      if (!mounted || !mapContainerRef.current) return
      const branch = ROMZ_BRANCHES[0]
      const map = new google.maps.Map(mapContainerRef.current, {
        center: { lat: branch.lat, lng: branch.lng },
        zoom: 17,
        mapTypeControl: false,
        streetViewControl: true,
        fullscreenControl: true,
      })
      mapRef.current = map

      const marker = new google.maps.Marker({
        map,
        position: { lat: branch.lat, lng: branch.lng },
        title: branch.name,
        icon: { ...BRANCH_PIN_ICON, anchor: new google.maps.Point(12, 22) },
      })
      markerRef.current = marker

      const info = new google.maps.InfoWindow({ content: buildBranchInfo(branch) })
      infoRef.current = info
      marker.addListener('click', () => info.open({ anchor: marker, map }))
      info.open({ anchor: marker, map })
    })
    return () => { mounted = false }
  }, [])

  useEffect(() => {
    if (!mapRef.current || !markerRef.current || !infoRef.current) return
    const pos = { lat: activeBranch.lat, lng: activeBranch.lng }
    mapRef.current.panTo(pos)
    markerRef.current.setPosition(pos)
    markerRef.current.setTitle(activeBranch.name)
    infoRef.current.setContent(buildBranchInfo(activeBranch))
    infoRef.current.open({ anchor: markerRef.current, map: mapRef.current })
  }, [activeBranch])

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-5">
      {/* Branch list */}
      <div className="card p-4 lg:col-span-2 sm:p-6 lg:p-8">
        <div className="font-headline text-lg font-semibold tracking-tight text-romz-text-dark">
          Our Branches
        </div>

        <div className="mt-6 grid gap-0">
          {/* Sonac Street */}
          <div className="grid gap-3 text-sm text-romz-text-dark/80 pb-6">
            <button
              onClick={() => setActiveBranch(ROMZ_BRANCHES[1])}
              className={[
                'inline-flex w-fit items-center rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] transition-all',
                activeBranch === ROMZ_BRANCHES[1]
                  ? 'bg-romz-red text-white'
                  : 'border border-romz-red/30 text-romz-red hover:bg-romz-red/5',
              ].join(' ')}
            >
              Sonac Street Branch
            </button>
            <div className="font-headline font-semibold text-romz-text-dark">Sonac Street, Bamenda</div>
            <a
              href={ROMZ_BRANCHES[1].googleBusinessUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-fit items-center rounded-full bg-romz-red px-4 py-2 font-headline text-xs font-semibold text-white shadow-sm transition hover:bg-romz-red-dark"
            >
              View Sonac on Google
            </a>
          </div>

          <div className="h-px bg-gray-100" />

          {/* S-Bend */}
          <div className="grid gap-3 text-sm text-romz-text-dark/80 pt-6">
            <button
              onClick={() => setActiveBranch(ROMZ_BRANCHES[0])}
              className={[
                'inline-flex w-fit items-center rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] transition-all',
                activeBranch === ROMZ_BRANCHES[0]
                  ? 'bg-romz-red text-white'
                  : 'border border-romz-red/30 text-romz-red hover:bg-romz-red/5',
              ].join(' ')}
            >
              S-Bend Branch
            </button>
            <div className="font-headline font-semibold text-romz-text-dark">S-Bend Mile 3 Nkwen</div>
            <a
              href={ROMZ_BRANCHES[0].googleBusinessUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-fit items-center rounded-full bg-romz-red px-4 py-2 font-headline text-xs font-semibold text-white shadow-sm transition hover:bg-romz-red-dark"
            >
              View S-Bend on Google
            </a>
          </div>
        </div>
      </div>

      {/* Google Maps JS API — pans to branch on button click */}
      <div className="card overflow-hidden lg:col-span-3">
        <div ref={mapContainerRef} className="h-[450px] w-full" />
      </div>
    </div>
  )
}
