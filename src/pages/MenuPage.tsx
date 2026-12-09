import { useEffect, useMemo, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Check, ChevronRight, Plus, Search, X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { CATEGORY_ORDER, type CatalogCategorySlug, type CatalogProduct } from '../data/catalog'
import { useCatalog } from '../hooks/useCatalog'
import './MenuPage.css'
import { formatXaf, useCart } from '../store/cart'

type MenuCategory = CatalogCategorySlug | 'all'
type CategoryPage = Exclude<CatalogCategorySlug, 'ice-creams'>

const categories: Record<MenuCategory, string> = {
  all: 'All',
  'ice-creams': 'Ice creams',
  gelatos: 'Gelatos',
  'quick-bites': 'Quick bites',
  desserts: 'Desserts & drinks',
}

const categoryPaths: Record<MenuCategory, string> = {
  all: '/menu',
  'ice-creams': '/menu?category=ice-creams',
  gelatos: '/gelatos',
  'quick-bites': '/quickbites',
  desserts: '/desserts',
}

const browseLinks = [
  { label: categories.gelatos, to: categoryPaths.gelatos },
  { label: categories['quick-bites'], to: categoryPaths['quick-bites'] },
  { label: categories.desserts, to: categoryPaths.desserts },
  { label: 'Combo packs', to: '/offers' },
  { label: 'Experience', to: '/experience' },
  { label: 'Find us', to: '/contact' },
]

const categoryDetails = {
  gelatos: {
    section: 'Gelato',
    title: 'Signature Gelatos | ROMZ Bamenda',
    description: 'Choose a ready-made ROMZ gelato sundae, with mixed scoops and toppings.',
  },
  'quick-bites': {
    section: 'Savoury',
    title: 'Quick Bites, Burgers & Wraps | ROMZ Bamenda',
    description: 'Order burgers, crispy chicken, fries and shawarma wraps from ROMZ.',
  },
  desserts: {
    section: 'Sweet & cold',
    title: 'Desserts & Drinks | ROMZ Bamenda',
    description: 'Find milkshakes, ice cream cups, popcorn, fruit slush and Swiss roll cake.',
  },
}

// Preserve the cart IDs used by the original standalone category pages.
const categoryCartIds: Record<string, string> = {
  'mixed-flavours-gelato-sundae': 'gl-sundae-mix',
  'beef-burger': 'ds-2',
  'chicken-burger': 'ds-chicken-burger',
  'chicken-pops-and-fries': 'ds-3',
  'medium-crispy-chicken': 'ds-4',
  'potato-fries': 'ds-potato-fries',
  'beef-shawarma-wraps': 'ds-beef-shawarma',
  'chicken-shawarma-wraps': 'ds-chicken-shawarma',
  milkshake: 'sw-milkshake',
  'ice-cream-two-scoops': 'sw-ice-cream',
  'milky-popcorn': 'sw-milky-popcorn',
  'slush-drink': 'sw-slush-drink',
  'swiss-roll-cake': 'sw-cake',
}

function ProductRow({ product, priority, showDescription, cartId = product.id }: {
  product: CatalogProduct
  priority: boolean
  showDescription: boolean
  cartId?: string
}) {
  const add = useCart((state) => state.add)
  const [added, setAdded] = useState(false)
  const resetTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(resetTimer.current), [])

  function addToCart() {
    add({ id: cartId, name: product.name, priceXaf: product.priceXaf, imageUrl: product.imageUrl })
    setAdded(true)
    window.clearTimeout(resetTimer.current)
    resetTimer.current = window.setTimeout(() => setAdded(false), 1400)
  }

  return (
    <article className="romz-menu-card">
      <img
        src={product.imageUrl} alt="" width={64} height={64} className="romz-menu-photo"
        loading={priority ? 'eager' : 'lazy'} decoding="async"
      />
      <div className="romz-menu-card-body">
        <h2>{product.name}</h2>
        <p className="romz-menu-price">{product.customisable && 'From '}{formatXaf(product.priceXaf)}</p>
        {showDescription && product.description && <p className="romz-menu-description">{product.description}</p>}
      </div>
      {product.customisable ? (
        <Link to="/ice-creams" className="romz-menu-action" aria-label={`Customise ${product.name}`}>
          <ChevronRight aria-hidden="true" size={20} />
        </Link>
      ) : (
        <button type="button" className="romz-menu-action" onClick={addToCart} aria-label={`Add ${product.name} to order`}>
          {added ? <Check size={20} aria-hidden="true" /> : <Plus size={20} aria-hidden="true" />}
        </button>
      )}
      <span className="sr-only" role="status">{added ? `${product.name} added to order` : ''}</span>
    </article>
  )
}

export function MenuPage({ page }: { page?: CategoryPage }) {
  const { products, loading, error } = useCatalog()
  const [params, setParams] = useSearchParams()
  const selected = params.get('category')
  const category = page ?? CATEGORY_ORDER.find((slug) => slug === selected) ?? 'all'
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(Boolean(selected))
  const searchInput = useRef<HTMLInputElement>(null)
  const searchButton = useRef<HTMLButtonElement>(null)
  const browseMenu = !page && !searchOpen && category === 'all'

  function toggleSearch() {
    if (searchOpen) {
      setQuery('')
      searchButton.current?.focus()
    } else {
      requestAnimationFrame(() => searchInput.current?.focus())
    }
    setSearchOpen(!searchOpen)
  }


  function chooseCategory(next: MenuCategory) {
    setParams((previous) => {
      const updated = new URLSearchParams(previous)
      if (next === 'all') updated.delete('category')
      else updated.set('category', next)
      return updated
    }, { replace: true, preventScrollReset: true })
  }

  const visibleProducts = useMemo(() => {
    const term = query.trim().toLowerCase()
    const shownCategory = browseMenu ? 'ice-creams' : category
    const filtered = products.filter((product) =>
      (shownCategory === 'all' || product.categorySlug === shownCategory ||
        (page === 'desserts' && product.slug === 'ice-cream-two-scoops')) &&
      `${product.name} ${product.description} ${product.categoryName}`.toLowerCase().includes(term),
    )
    if (page === 'desserts') {
      filtered.sort((a, b) => Number(a.slug === 'ice-cream-two-scoops') - Number(b.slug === 'ice-cream-two-scoops'))
    }
    return filtered
  }, [browseMenu, category, page, products, query])

  const siteOrigin = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '')
  const canonicalUrl = siteOrigin + (page ? categoryPaths[page] : '/menu')
  const pageTitle = page ? categoryDetails[page].title : 'ROMZ Menu | Ice Cream, Gelato & Fast Food in Bamenda'
  const description = page ? categoryDetails[page].description : 'Browse ROMZ ice cream, gelato, burgers, crispy chicken, wraps, milkshakes and desserts. Add your favourites and order on WhatsApp.'
  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: page ? categories[page] : 'ROMZ Menu',
    numberOfItems: visibleProducts.length,
    itemListElement: visibleProducts.map((product, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: product.name,
    })),
  }

  return (
    <>
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={canonicalUrl} />
        <script type="application/ld+json">{JSON.stringify(itemListSchema)}</script>
      </Helmet>

      <div className="romz-menu">
        <div className={page === 'desserts' ? 'romz-menu-heading romz-menu-heading-long' : 'romz-menu-heading'}>
          <div>
            <p className="romz-menu-tag">Scoops{page && ` · ${categoryDetails[page].section}`}</p>
            <h1 className="font-headline">{page ? categories[page] : 'Menu'}</h1>
          </div>
          <button type="button" className="romz-menu-search-toggle" aria-controls="menu-search" aria-expanded={searchOpen}
            aria-label={searchOpen ? 'Close menu search' : 'Search and filter menu'} ref={searchButton}
            onClick={toggleSearch}>
            {searchOpen ? <X size={19} aria-hidden="true" /> : <Search size={19} aria-hidden="true" />}
          </button>
        </div>

        {searchOpen && (
          <section id="menu-search" className="romz-menu-tools" aria-label="Search and filter menu">
            <label className="romz-menu-search">
              <Search size={18} aria-hidden="true" />
              <span className="sr-only">Search the ROMZ menu</span>
              <input ref={searchInput} type="search" value={query} onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Escape') toggleSearch() }} placeholder="Search the menu" />
            </label>
            {page ? (
              <nav className="romz-menu-categories" aria-label="Menu categories">
                {(['all', ...CATEGORY_ORDER] as const).map((slug) => (
                  <Link key={slug} to={categoryPaths[slug]} aria-current={category === slug ? 'page' : undefined}>
                    {categories[slug]}
                  </Link>
                ))}
              </nav>
            ) : (
              <div className="romz-menu-categories" role="group" aria-label="Filter by category">
                {(['all', ...CATEGORY_ORDER] as const).map((slug) => (
                  <button key={slug} type="button" aria-pressed={category === slug} onClick={() => chooseCategory(slug)}>
                    {categories[slug]}
                  </button>
                ))}
              </div>
            )}
            <p className="romz-menu-count" role="status">
              {loading ? 'Updating menu…' : `${visibleProducts.length} item${visibleProducts.length === 1 ? '' : 's'}`}
            </p>
          </section>
        )}

        {error && <p className="romz-menu-error" role="status">Showing the saved ROMZ menu while live updates are unavailable.</p>}
        {visibleProducts.length ? (
          <div className="romz-menu-list" id={page === 'quick-bites' ? 'food-combos' : undefined}>
            {visibleProducts.map((product, index) => (
              <ProductRow key={product.id} product={product} priority={index < 3}
                showDescription={searchOpen} cartId={page ? categoryCartIds[product.slug] : undefined} />
            ))}
          </div>
        ) : (
          <section className="romz-menu-empty">
            <h2 className="font-headline">No items found</h2>
            <p>Try another search or category.</p>
            {page && !query ? <Link to="/menu">Browse full menu</Link> : (
              <button type="button" onClick={() => { setQuery(''); chooseCategory('all'); setSearchOpen(true) }}>
                Reset filters
              </button>
            )}
          </section>
        )}

        {!page && (
          <nav className="romz-menu-browse" aria-labelledby="menu-browse-title">
            <h2 id="menu-browse-title" className="romz-menu-tag">Browse</h2>
            {browseLinks.map(({ label, to }) => (
              <Link key={to} to={to}>{label}<ChevronRight size={17} aria-hidden="true" /></Link>
            ))}
          </nav>
        )}
      </div>
    </>
  )
}
