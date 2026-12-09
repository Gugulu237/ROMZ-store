import { useEffect, useMemo, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { ArrowRight, Check, Plus, Search } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { CATEGORY_ORDER, type CatalogCategorySlug, type CatalogProduct } from '../data/catalog'
import { useCatalog } from '../hooks/useCatalog'
import { SiteChrome } from '../components/SiteChrome'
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

const categoryDetails = {
  gelatos: {
    title: 'Signature Gelatos | ROMZ Bamenda',
    description: 'Choose a ready-made ROMZ gelato sundae, with mixed scoops and toppings.',
  },
  'quick-bites': {
    title: 'Quick Bites, Burgers & Wraps | ROMZ Bamenda',
    description: 'Order burgers, crispy chicken, fries and shawarma wraps from ROMZ.',
  },
  desserts: {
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

function ProductCard({ product, priority, cartId = product.id }: {
  product: CatalogProduct
  priority: boolean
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
      <div className="romz-menu-photo">
        <img
          src={product.imageUrl}
          alt=""
          width={520}
          height={390}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
        />
      </div>
      <div className="romz-menu-card-body">
        {product.badge && <span className="romz-menu-badge">{product.badge}</span>}
        <h2 className="font-headline">{product.name}</h2>
        <p className="romz-menu-description">{product.description}</p>
        <div className="romz-menu-card-order">
          <p className="romz-menu-price">{product.customisable && <span>From </span>}{formatXaf(product.priceXaf)}</p>
          {product.customisable ? (
            <Link to="/ice-creams" className="romz-menu-action" aria-label={`Customise ${product.name}`}>
              Customise <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : (
            <button type="button" className="romz-menu-action" onClick={addToCart} aria-label={`Add ${product.name} to order`}>
              {added ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
              {added ? 'Added' : 'Add'}
            </button>
          )}
        </div>
        <span className="sr-only" role="status">{added ? `${product.name} added to order` : ''}</span>
      </div>
    </article>
  )
}

export function MenuPage({ page }: { page?: CategoryPage }) {
  const { products, loading, error } = useCatalog()
  const [params, setParams] = useSearchParams()
  const selected = params.get('category')
  const category = page ?? CATEGORY_ORDER.find((slug) => slug === selected) ?? 'all'
  const [query, setQuery] = useState('')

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
    return products.filter((product) =>
      (category === 'all' || product.categorySlug === category ||
        (page === 'desserts' && product.slug === 'ice-cream-two-scoops')) &&
      `${product.name} ${product.description} ${product.categoryName}`.toLowerCase().includes(term),
    )
  }, [category, page, products, query])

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
    <SiteChrome brandName="ROMZ">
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
        <div className="romz-menu-heading">
          <div>
            <h1 className="font-headline">{page ? categories[page] : 'Our menu'}</h1>
            {page && <p className="mt-2 max-w-lg text-sm text-romz-text-gray sm:text-base">{description}</p>}
          </div>
          <label className="romz-menu-search">
            <Search size={18} aria-hidden="true" />
            <span className="sr-only">Search the ROMZ menu</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search the menu"
            />
          </label>
        </div>

        {page ? (
          <nav className="romz-menu-categories" aria-label="Menu categories">
            {(['all', ...CATEGORY_ORDER] as const).map((slug) => (
              <Link key={slug} to={categoryPaths[slug]} aria-current={category === slug ? 'page' : undefined}>
                {categories[slug]}
              </Link>
            ))}
          </nav>
        ) : <div className="romz-menu-categories" role="group" aria-label="Filter by category">
          {(['all', ...CATEGORY_ORDER] as const).map((slug) => (
            <button key={slug} type="button" aria-pressed={category === slug} onClick={() => chooseCategory(slug)}>
              {categories[slug]}
            </button>
          ))}
        </div>}

        <div className="romz-menu-results">
          <p role="status">
            {loading ? 'Updating menu…' : `${visibleProducts.length} item${visibleProducts.length === 1 ? '' : 's'}`}
          </p>
          <Link to="/offers">Combo offers <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        {error && (
          <p className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
            Showing the saved ROMZ menu while live updates are unavailable.
          </p>
        )}

        {visibleProducts.length > 0 ? (
          <div
            id={page === 'quick-bites' ? 'food-combos' : undefined}
            className={page && visibleProducts.length === 1 ? 'romz-menu-single' : 'romz-menu-grid'}
          >
            {visibleProducts.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index < 3}
                cartId={page ? categoryCartIds[product.slug] : undefined} />
            ))}
          </div>
        ) : (
          <section className="romz-menu-empty">
            <h2 className="font-headline text-2xl font-bold">No items found</h2>
            <p>Try another search or category.</p>
            {page && !query ? <Link className="romz-menu-action" to="/menu">Browse full menu</Link> : (
              <button type="button" className="romz-menu-action" onClick={() => { setQuery(''); if (!page) chooseCategory('all') }}>
                Reset filters
              </button>
            )}
          </section>
        )}
      </div>
    </SiteChrome>
  )
}
