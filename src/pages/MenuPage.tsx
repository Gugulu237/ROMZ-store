import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Helmet } from 'react-helmet-async'
import { useAdmin } from '../store/admin'
import { useCart, formatXaf } from '../store/cart'
import type { AdminMenuItem } from '../store/admin'
import type { MenuItem } from '../store/cart'
import { ComboSheet } from '../components/ComboSheet'
import { SiteChrome } from '../components/SiteChrome'

type Category = 'All' | 'Ice Creams' | 'Gelatos' | 'Fast Food' | 'Wraps' | 'Drinks' | 'Snacks' | 'Combos'

const CATEGORIES: Category[] = [
  'All', 'Ice Creams', 'Gelatos', 'Fast Food', 'Wraps', 'Drinks', 'Snacks', 'Combos',
]

const PREFIX_MAP: Record<Category, string> = {
  All: '',
  'Ice Creams': 'ic-',
  Gelatos: 'gl-',
  'Fast Food': 'ff-',
  Wraps: 'wr-',
  Drinks: 'dr-',
  Snacks: 'sn-',
  Combos: 'cm-',
}

const IMG_MAP: Record<string, string> = {
  'ic-choux': '/choux.jpg',
  'ic-brownies': '/brownies for romz.jpeg',
  'ic-cone': '/cones Romz.jpeg',
  'gl-jungle': '/assets/Gelato Banner 1.png',
  'gl-tropical': '/assets/Gelato Banner 2.png',
  'gl-sweet': '/assets/Gelato Banner 1.png',
  'gl-choco': '/assets/Gelato Banner 2.png',
  'gl-coffee': '/assets/Gelato Banner 1.png',
  'ff-chicken-s': '/crispy chicken and fries romz.jpg',
  'ff-chicken-m': '/crispy chicken and fries romz.jpg',
  'ff-chicken-b': '/crispy chicken and fries romz.jpg',
  'ff-popcorn': '/popcorn romz.jpg',
  'wr-chicken': '/wraps romz.jpg',
  'wr-beef': '/wraps romz.jpg',
  'dr-milkshake': '/assets/Gelato Banner 1.png',
  'dr-slush': '/assets/Gelato Banner 2.png',
  'dr-water': '/assets/Gelato Banner 2.png',
  'dr-sweet': '/assets/Gelato Banner 1.png',
  'sn-popcorn': '/popcorn romz.jpg',
  'sn-swiss': '/swiss roll.jpg',
  'cm-thomas': '/crispy chicken and fries romz.jpg',
  'cm-nkwame': '/popcorn romz.jpg',
  'cm-ghadaffi': '/crispy chicken and fries romz.jpg',
  'cm-patrice': '/wraps romz.jpg',
}

const NOTES_MAP: Record<string, string> = {
  'ic-choux': 'Pick your flavors & toppings',
  'ic-brownies': 'Pick your flavors & toppings',
  'ic-cone': 'Pick your flavors & toppings',
  'gl-jungle': 'Coconut • Caramelized pineapple',
  'gl-tropical': 'Pineapple • Passion fruit coulis',
  'gl-sweet': 'Vanilla • Sprinkles • Vanilla sauce',
  'gl-choco': 'Chocolate • Brownie bites • Fudge',
  'gl-coffee': 'Coffee • Honey crumbs • Caramel syrup',
  'ff-chicken-b': 'Big / Family bucket',
  'dr-milkshake': 'Cookies, chocolate, or fruit',
  'dr-sweet': 'Soda or malt',
  'cm-thomas': 'Crispy chicken & fries · slush · ice cream',
  'cm-nkwame': 'Popcorn chicken · milkshake · fries',
  'cm-ghadaffi': 'Family bucket · fries · double milkshake · ice cream',
  'cm-patrice': 'Chicken wrap · ice cream · take-home popcorn',
}

function itemToMenuItem(item: AdminMenuItem): MenuItem {
  return { id: item.id, name: item.name, priceXaf: item.priceXaf }
}

function MenuCard({
  item,
  isIceCream,
  onCustomize,
}: {
  item: AdminMenuItem
  isIceCream: boolean
  onCustomize: (item: MenuItem) => void
}) {
  const add = useCart((s) => s.add)
  const [flash, setFlash] = useState(false)

  const handleAdd = () => {
    if (isIceCream) {
      onCustomize(itemToMenuItem(item))
      return
    }
    add(itemToMenuItem(item))
    setFlash(true)
    setTimeout(() => setFlash(false), 1200)
  }

  const img = IMG_MAP[item.id]

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="relative h-36 overflow-hidden bg-romz-gray-bg/60 sm:h-44">
        {img ? (
          <img
            src={img}
            alt={item.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-romz-red/10 to-romz-red/5" />
        )}
        {item.tag && (
          <span className="absolute left-2 top-2 rounded-full bg-romz-red px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider text-white shadow">
            {item.tag}
          </span>
        )}
        {isIceCream && (
          <span className="absolute right-2 top-2 rounded-full bg-white/90 px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider text-romz-red shadow">
            Custom
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex-1">
          <div className="font-headline text-sm font-bold leading-tight text-romz-text-dark">
            {item.name}
          </div>
          {NOTES_MAP[item.id] && (
            <p className="mt-1 text-[11px] leading-relaxed text-romz-text-dark/50 line-clamp-2">
              {NOTES_MAP[item.id]}
            </p>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="font-headline text-sm font-bold text-romz-red">
            {formatXaf(item.priceXaf)}
          </span>
          <button
            onClick={handleAdd}
            className={[
              'flex size-9 items-center justify-center rounded-full text-sm font-bold transition-all',
              flash
                ? 'bg-green-500 text-white scale-110'
                : 'bg-romz-red text-white hover:bg-romz-red-dark active:scale-95',
            ].join(' ')}
            aria-label={isIceCream ? `Customize ${item.name}` : `Add ${item.name}`}
          >
            {flash ? '✓' : '+'}
          </button>
        </div>
      </div>
    </motion.div>
  )
}

function SectionBanner({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="mb-6 h-28 overflow-hidden rounded-2xl sm:h-36">
      <img src={src} alt={alt} className="h-full w-full object-cover" loading="lazy" />
    </div>
  )
}

function MenuSection({
  id,
  title,
  items,
  isIceCream,
  bannerSrc,
  onCustomize,
}: {
  id: string
  title: string
  items: AdminMenuItem[]
  isIceCream: boolean
  bannerSrc?: string
  onCustomize: (item: MenuItem) => void
}) {
  if (items.length === 0) return null

  return (
    <section id={id} className="scroll-mt-28">
      {bannerSrc && <SectionBanner src={bannerSrc} alt={title} />}
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="font-headline text-xl font-bold tracking-tight text-romz-text-dark">
          {title}
        </h2>
        <span className="font-mono text-[10px] uppercase tracking-widest text-romz-text-dark/40">
          {items.length} items
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => (
          <MenuCard
            key={item.id}
            item={item}
            isIceCream={isIceCream}
            onCustomize={onCustomize}
          />
        ))}
      </div>
    </section>
  )
}

export function MenuPage() {
  const allItems = useAdmin((s) => s.menu).filter((m) => m.enabled)
  const [activeTab, setActiveTab] = useState<Category>('All')
  const [comboBase, setComboBase] = useState<MenuItem | null>(null)
  const tabBarRef = useRef<HTMLDivElement>(null)
  // Prevents the IntersectionObserver from overwriting the tab while the user
  // explicitly tapped a tab and the page is still scrolling to that section.
  const userScrollingRef = useRef(false)

  const scrollToSection = (cat: Category) => {
    setActiveTab(cat)
    userScrollingRef.current = true
    clearTimeout((scrollToSection as any)._t)
    ;(scrollToSection as any)._t = setTimeout(() => {
      userScrollingRef.current = false
    }, 1000)

    if (cat === 'All') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const el = document.getElementById(`section-${cat.toLowerCase().replace(/ /g, '-')}`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // Update active tab on scroll via IntersectionObserver
  useEffect(() => {
    const sections = CATEGORIES.filter((c) => c !== 'All').map((c) => ({
      id: `section-${c.toLowerCase().replace(/ /g, '-')}`,
      cat: c,
    }))

    const observers: IntersectionObserver[] = []

    sections.forEach(({ id, cat }) => {
      const el = document.getElementById(id)
      if (!el) return
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting && !userScrollingRef.current) setActiveTab(cat)
        },
        { rootMargin: '-20% 0px -70% 0px' },
      )
      obs.observe(el)
      observers.push(obs)
    })

    return () => observers.forEach((o) => o.disconnect())
  }, [allItems])

  // Scroll the active tab chip horizontally within the tab bar — never touch
  // page scroll (avoids the "page jumps back up" bug from scrollIntoView).
  useEffect(() => {
    const bar = tabBarRef.current
    if (!bar) return
    const activeEl = bar.querySelector(`[data-tab="${activeTab}"]`) as HTMLElement
    if (!activeEl) return
    const center = activeEl.offsetLeft - bar.offsetWidth / 2 + activeEl.offsetWidth / 2
    bar.scrollTo({ left: center, behavior: 'smooth' })
  }, [activeTab])

  const sections: { cat: Category; bannerSrc?: string }[] = [
    { cat: 'Ice Creams', bannerSrc: '/assets/Ice Cream banner 1.png' },
    { cat: 'Gelatos', bannerSrc: '/assets/Gelato Banner 1.png' },
    { cat: 'Fast Food' },
    { cat: 'Wraps' },
    { cat: 'Drinks' },
    { cat: 'Snacks' },
    { cat: 'Combos' },
  ]

  return (
    <SiteChrome brandName="Romz" phoneLabel="Call: +237 620 914 886">
      <Helmet>
        <title>Menu | ROMZ</title>
        <meta
          name="description"
          content="Browse the full ROMZ menu. Ice creams, gelatos, fast food, wraps, drinks, snacks, and combos. Order in seconds."
        />
      </Helmet>

      {/* Hero banner */}
      <div className="mb-6 overflow-hidden rounded-2xl sm:rounded-3xl">
        <picture>
          <source media="(max-width: 767px)" srcSet="/assets/Ice Cream banner 2.png" />
          <img
            src="/assets/Ice Cream banner 1.png"
            alt="ROMZ Menu"
            className="h-40 w-full object-cover sm:h-52"
            fetchPriority="high"
          />
        </picture>
      </div>

      <div className="mb-6">
        <h1 className="font-headline text-3xl font-bold tracking-tight text-romz-text-dark sm:text-4xl">
          Our Menu
        </h1>
        <p className="mt-1 text-sm text-romz-text-dark/55">
          Tap <span className="font-bold text-romz-red">+</span> to add · Ice creams open a customizer
        </p>
      </div>

      {/* Sticky category tabs */}
      <div className="sticky top-[88px] z-30 -mx-4 mb-6 bg-white/90 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div
          ref={tabBarRef}
          className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide"
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              data-tab={cat}
              onClick={() => scrollToSection(cat)}
              className={[
                'shrink-0 rounded-full px-4 py-2 font-headline text-xs font-semibold transition-all',
                activeTab === cat
                  ? 'bg-romz-red text-white shadow-sm'
                  : 'bg-gray-100 text-romz-text-dark/70 hover:bg-gray-200',
              ].join(' ')}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Menu sections */}
      <div className="space-y-12">
        {sections.map(({ cat, bannerSrc }) => {
          const prefix = PREFIX_MAP[cat]
          const items = allItems.filter((m) => m.id.startsWith(prefix))
          return (
            <MenuSection
              key={cat}
              id={`section-${cat.toLowerCase().replace(/ /g, '-')}`}
              title={cat}
              items={items}
              isIceCream={cat === 'Ice Creams'}
              bannerSrc={bannerSrc}
              onCustomize={setComboBase}
            />
          )
        })}
      </div>

      <ComboSheet base={comboBase} onClose={() => setComboBase(null)} />
    </SiteChrome>
  )
}
