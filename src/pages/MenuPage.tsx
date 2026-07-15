import { useMemo, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { ArrowRight, Check, Search, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CATEGORY_ORDER, type CatalogCategorySlug, type CatalogProduct } from '../data/catalog'
import { useCatalog } from '../hooks/useCatalog'
import { SiteChrome } from '../components/SiteChrome'
import { formatXaf, useCart } from '../store/cart'

const CATEGORY_LABELS: Record<string, string> = {
  'ice-creams': 'Ice Creams',
  gelatos: 'Gelatos',
  'quick-bites': 'Quick Bites',
  desserts: 'Desserts & Drinks',
}

type MenuCategoryFilter = CatalogCategorySlug | 'all'

const CATEGORY_CARDS: Record<CatalogCategorySlug, { label: string; image: string; description: string }> = {
  'ice-creams': {
    label: 'Ice Creams',
    image: '/optimized/products/product-ice-cream.webp',
    description: 'Custom scoops',
  },
  gelatos: {
    label: 'Gelatos',
    image: '/optimized/products/product-ice-cream.webp',
    description: 'Creamy sundaes',
  },
  'quick-bites': {
    label: 'Quick Bites',
    image: '/optimized/products/product-medium-crispy-chicken.webp',
    description: 'Burgers & crispy bites',
  },
  desserts: {
    label: 'Desserts & Drinks',
    image: '/optimized/products/product-milkshake.webp',
    description: 'Cakes & shakes',
  },
}

function ProductCard({ product }: { product: CatalogProduct }) {
  const add = useCart((state) => state.add)
  const [added, setAdded] = useState(false)

  const addToCart = () => {
    add({ id: product.id, name: product.name, priceXaf: product.priceXaf })
    setAdded(true)
    window.setTimeout(() => setAdded(false), 1400)
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-[0_10px_35px_rgba(26,26,26,0.06)] transition hover:-translate-y-1 hover:border-romz-red/30 hover:shadow-[0_16px_45px_rgba(190,17,44,0.12)]">
      <div className="relative aspect-square overflow-hidden bg-white p-3 sm:aspect-[4/3] sm:p-3 lg:p-2">
        <img
          src={product.imageUrl}
          alt={product.name}
          width="720"
          height="540"
          className="h-full w-full object-contain transition duration-500 sm:scale-[1.08] lg:scale-[1.14] group-hover:scale-[1.18]"
          loading={product.featured ? 'eager' : 'lazy'}
          decoding="async"
        />
        {product.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-romz-red shadow-sm">
            {product.badge}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-5">
        <h2 className="font-headline text-sm font-bold leading-tight text-romz-text-dark sm:text-lg">
          {product.name}
        </h2>
        <p className="mt-2 flex-1 text-xs leading-relaxed text-romz-text-gray sm:text-sm">
          {product.description}
        </p>

        <div className="mt-4 flex flex-col gap-3 border-t border-gray-100 pt-3 sm:mt-5 sm:flex-row sm:items-center sm:justify-between sm:pt-4">
          <div>
            {product.customisable && (
              <span className="block text-[10px] font-medium uppercase tracking-wider text-romz-text-gray">
                From
              </span>
            )}
            <span className="font-headline text-base font-bold text-romz-red sm:text-lg">
              {formatXaf(product.priceXaf)}
            </span>
          </div>

          {product.customisable ? (
            <Link to="/ice-creams" className="btn-blue justify-center gap-2 px-3 py-2 text-[11px] sm:px-4 sm:py-2.5 sm:text-xs">
              Customise <ArrowRight size={14} />
            </Link>
          ) : (
            <button
              type="button"
              onClick={addToCart}
              className={`btn justify-center gap-2 px-3 py-2 text-[11px] text-white sm:px-4 sm:py-2.5 sm:text-xs ${added ? 'bg-emerald-600' : 'bg-romz-red hover:bg-romz-red-dark'}`}
              aria-label={`Add ${product.name} to order`}
            >
              {added ? <Check size={14} /> : <ShoppingBag size={14} />}
              {added ? 'Added' : 'Add'}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

function CategoryCarousel({
  category,
  onSelect,
}: {
  category: MenuCategoryFilter
  onSelect: (category: MenuCategoryFilter) => void
}) {
  const cards = useMemo(
    () => [
      {
        slug: 'all' as const,
        label: 'All',
        image: '/optimized/products/product-milky-popcorn.webp',
      },
      ...CATEGORY_ORDER.map((slug) => ({
        slug,
        ...CATEGORY_CARDS[slug],
      })),
    ],
    [],
  )

  return (
    <section
      aria-labelledby="menu-category-carousel"
      className="mt-6 overflow-hidden rounded-[2rem] bg-white px-1 py-3 sm:px-2"
    >
      <h2 id="menu-category-carousel" className="sr-only">
        Menu categories
      </h2>

      <div
        className="flex snap-x gap-5 overflow-x-auto px-1 pb-2 pt-1 sm:gap-7"
        role="group"
        aria-label="Filter menu by category"
      >
        {cards.map((card) => {
          const active = category === card.slug

          return (
            <button
              type="button"
              key={card.slug}
              onClick={() => onSelect(card.slug)}
              aria-pressed={active}
              className={`group flex min-w-[6.75rem] snap-start flex-col items-center rounded-[1.5rem] px-2 py-2 text-center transition ${
                active
                  ? 'bg-romz-red/5 text-romz-red'
                  : 'text-romz-text-dark hover:bg-gray-50 hover:text-romz-red'
              }`}
            >
              <span
                className={`relative grid size-24 place-items-center overflow-hidden rounded-full bg-romz-red p-2 shadow-[0_12px_28px_rgba(250,1,43,0.22)] transition sm:size-28 ${
                  active ? 'ring-4 ring-romz-red/15' : 'group-hover:scale-[1.04]'
                }`}
              >
                <img
                  src={card.image}
                  alt=""
                  width="112"
                  height="112"
                  loading="lazy"
                  decoding="async"
                  className="size-20 rounded-full object-cover shadow-lg transition duration-500 group-hover:scale-110 sm:size-24"
                />
              </span>
              <span className="mt-3 max-w-28 font-headline text-sm font-bold leading-tight">
                {card.label}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

export function MenuPage() {
  const { products, loading, error } = useCatalog()
  const [category, setCategory] = useState<MenuCategoryFilter>('all')
  const [query, setQuery] = useState('')

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return products.filter((product) => {
      const categoryMatches = category === 'all' || product.categorySlug === category
      const queryMatches =
        normalizedQuery.length === 0 ||
        `${product.name} ${product.description} ${product.categoryName}`
          .toLowerCase()
          .includes(normalizedQuery)
      return categoryMatches && queryMatches
    })
  }, [category, products, query])

  const siteOrigin = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '')
  const canonicalUrl = `${siteOrigin}/menu`
  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'ROMZ Menu',
    numberOfItems: visibleProducts.length,
    itemListElement: visibleProducts.map((product, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: product.name,
    })),
  }

  return (
    <SiteChrome brandName="ROMZ">
      <Helmet>
        <title>ROMZ Menu | Ice Cream, Gelato & Fast Food in Bamenda</title>
        <meta
          name="description"
          content="Browse ROMZ ice cream, gelato, burgers, crispy chicken, wraps, milkshakes and desserts. Add your favourites and order on WhatsApp."
        />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:title" content="ROMZ Menu | Bamenda" />
        <meta property="og:description" content="Browse the full ROMZ menu and order your favourites in a few taps." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={canonicalUrl} />
        <script type="application/ld+json">{JSON.stringify(itemListSchema)}</script>
      </Helmet>

      <section className="overflow-hidden rounded-[2rem] border border-gray-200 bg-white shadow-[0_10px_35px_rgba(26,26,26,0.06)]">
        <Link to="/offers/world-cup-package" aria-label="View World Cup Package offer" className="block transition hover:opacity-95">
          <img
            src="/optimized/promo-world-cup-package-corrected.webp"
            alt="ROMZ World Cup Package offer with milky popcorn, milkshakes and ice cream"
            width="1600"
            height="382"
            className="w-full"
            fetchPriority="high"
          />
        </Link>
      </section>

      <CategoryCarousel category={category} onSelect={setCategory} />

      <section aria-label="Menu search" className="sticky top-[105px] z-30 -mx-4 mt-6 border-y border-gray-100 bg-white/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-romz-text-gray">
              Now browsing
            </p>
            <p className="truncate font-headline text-sm font-bold text-romz-text-dark">
              {category === 'all' ? 'Everything on the menu' : CATEGORY_LABELS[category]}
            </p>
          </div>

          <label className="relative block lg:w-72">
            <span className="sr-only">Search the ROMZ menu</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-romz-text-gray" size={16} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search burgers, gelato…"
              className="h-11 w-full rounded-full border border-gray-200 bg-white pl-11 pr-4 text-sm outline-none transition focus:border-romz-red focus:ring-2 focus:ring-romz-red/15"
            />
          </label>
        </div>
      </section>

      <div className="mt-8 flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-romz-text-gray">Current selection</p>
          <h2 className="mt-1 font-headline text-2xl font-bold text-romz-text-dark">
            {category === 'all' ? 'Everything on the menu' : CATEGORY_LABELS[category]}
          </h2>
        </div>
        <span className="font-mono text-xs text-romz-text-gray" aria-live="polite">
          {loading ? 'Updating…' : `${visibleProducts.length} item${visibleProducts.length === 1 ? '' : 's'}`}
        </span>
      </div>

      {error && (
        <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-xs text-amber-900" role="status">
          Live menu updates are temporarily unavailable; showing the saved ROMZ menu.
        </p>
      )}

      {visibleProducts.length > 0 ? (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {visibleProducts.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      ) : (
        <div className="mt-6 rounded-3xl border border-dashed border-gray-300 px-6 py-16 text-center">
          <h2 className="font-headline text-xl font-bold">No treats found</h2>
          <p className="mt-2 text-sm text-romz-text-gray">Try a different search or category.</p>
          <button type="button" onClick={() => { setQuery(''); setCategory('all') }} className="btn-outline-blue mt-5 px-5 py-2.5 text-xs">
            Reset filters
          </button>
        </div>
      )}
    </SiteChrome>
  )
}
