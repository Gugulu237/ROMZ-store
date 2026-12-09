import { useEffect, useMemo, useRef } from 'react'
import { Helmet } from 'react-helmet-async'
import { CupSoda, Grid2X2, IceCreamBowl, IceCreamCone, Sandwich, Search, UtensilsCrossed, X } from 'lucide-react'
import { Link, useLocation, useNavigate, useNavigationType, useSearchParams } from 'react-router-dom'
import { type CatalogCategorySlug, type CatalogProduct } from '../data/catalog'
import { useCatalog } from '../hooks/useCatalog'
import { usePartyOffers } from '../store/admin'
import { reconcileMenuCartIds } from '../store/cart'
import { MenuProductCard, MenuProductDialog, type MenuEntry } from './MenuProductCard'
import './MenuPage.css'

type Department = Exclude<CatalogCategorySlug, 'ice-creams'>
type Category = MenuEntry['categorySlug'] | 'all'

const categories = [
  { slug: 'all', name: 'All items', icon: Grid2X2 },
  { slug: 'ice-creams', name: 'Ice creams', icon: IceCreamCone },
  { slug: 'gelatos', name: 'Gelatos', icon: IceCreamBowl },
  { slug: 'quick-bites', name: 'Quick bites', icon: Sandwich },
  { slug: 'desserts', name: 'Desserts & drinks', icon: CupSoda },
  { slug: 'combos', name: 'Combo packs', icon: UtensilsCrossed },
] as const

const departments = {
  gelatos: { path: '/gelatos', title: 'Signature Gelatos | ROMZ Bamenda', description: 'Choose a ready-made ROMZ gelato sundae, with mixed scoops and toppings.' },
  'quick-bites': { path: '/quickbites', title: 'Quick Bites, Burgers & Wraps | ROMZ Bamenda', description: 'Order burgers, crispy chicken, fries and shawarma wraps from ROMZ.' },
  desserts: { path: '/desserts', title: 'Desserts & Drinks | ROMZ Bamenda', description: 'Find milkshakes, ice cream cups, popcorn, fruit slush and Swiss roll cake.' },
}

const heroPhotos = {
  all: ['product-beef-burger', 'product-ice-cream'],
  gelatos: ['product-milkshake', 'product-ice-cream'],
  'quick-bites': ['product-potato-fries', 'product-beef-burger'],
  desserts: ['product-swiss-roll-cake', 'product-milkshake'],
}

function arrangeMenu(products: CatalogProduct[], packs: MenuEntry[]): MenuEntry[] {
  // Show a cross-section of the menu first. Keep the catalog order inside each department.
  const sections = ['ice-creams', 'quick-bites', 'desserts', 'gelatos'].map(
    (slug) => products.filter((product) => product.categorySlug === slug),
  )
  const groups: MenuEntry[][] = [...sections, packs]
  const length = Math.max(...groups.map((group) => group.length))
  const result: MenuEntry[] = []
  for (let position = 0; position < length; position++) {
    for (const group of groups) {
      if (group[position]) result.push(group[position])
    }
  }
  return result
}

export function MenuPage({ page }: { page?: Department }) {
  const { products, loading, error } = useCatalog()
  const offers = usePartyOffers()
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigationType = useNavigationType()
  const navigate = useNavigate()
  const masthead = useRef<HTMLElement>(null)
  const filters = useRef<HTMLElement>(null)
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => reconcileMenuCartIds(products), [products])

  const category: Category = page ?? categories.find((entry) => entry.slug === params.get('category'))?.slug ?? 'all'
  const selectedLabel = categories.find((entry) => entry.slug === category)!.name
  const query = params.get('q') || ''
  // Keep the input responsive while React Router commits search and category URLs.
  useEffect(() => {
    if (navigationType === 'POP' && search.current) search.current.value = query
  }, [navigationType, query, location.key])
  const term = query.trim().toLocaleLowerCase()
  const entries = useMemo(() => {
    const packs: MenuEntry[] = offers.map((pack) => ({
      id: 'offer-' + pack.slug, slug: pack.slug, name: pack.title, description: pack.shortDescription,
      priceXaf: pack.salePriceXaf, imageUrl: pack.foodPhoto, categorySlug: 'combos',
      categoryName: 'Combo packs', detailPath: '/offers/' + pack.slug, contents: pack.items, photos: pack.menuPhotos,
    }))
    return arrangeMenu(products, packs)
  }, [products, offers])

  const visible = entries.filter((item) => {
    const inCategory = category === 'all' || item.categorySlug === category ||
      (category === 'desserts' && item.slug === 'ice-cream-two-scoops')
    return inCategory && (!term || [item.name, item.categoryName, item.description, ...(item.contents ?? [])]
      .join(' ').toLocaleLowerCase().includes(term))
  })
  const selectedItem = params.get('item')
  const currentIndex = selectedItem ? visible.findIndex((item) => item.slug === selectedItem) : -1
  const count = visible.length + (visible.length === 1 ? ' item' : ' items')

  function categoryLink(next: Category) {
    const nextParams = new URLSearchParams(params)
    nextParams.delete('category')
    nextParams.delete('item')
    let path = '/menu'
    if (page && (next === 'gelatos' || next === 'quick-bites' || next === 'desserts')) path = departments[next].path
    else if (next !== 'all') nextParams.set('category', next)
    return { pathname: path, search: nextParams.toString() }
  }

  function revealResults() {
    const end = masthead.current?.getBoundingClientRect().bottom
    const header = document.querySelector('.store-header')?.getBoundingClientRect().bottom ?? 64
    if (end !== undefined && end < header) {
      window.scrollBy({ top: end - header, behavior: 'instant' })
    }
  }

  function searchFor(text: string) {
    if (search.current && search.current.value !== text) search.current.value = text
    const next = new URLSearchParams(params)
    if (text) next.set('q', text)
    else next.delete('q')
    next.delete('item')
    setParams(next, { replace: true, preventScrollReset: true })
  }

  function openItem(index: number) {
    const next = new URLSearchParams(params)
    next.set('item', visible[index].slug)
    setParams(next, {
      replace: currentIndex !== -1, preventScrollReset: true,
      state: currentIndex === -1 ? { menuQuickView: true } : location.state,
    })
  }

  function closeItem() {
    if (location.state?.menuQuickView) {
      navigate(-1)
    } else {
      const next = new URLSearchParams(params)
      next.delete('item')
      setParams(next, { replace: true, preventScrollReset: true })
    }
  }

  const siteOrigin = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '')
  const canonicalUrl = siteOrigin + (page ? departments[page].path : '/menu')
  const title = page ? departments[page].title : 'ROMZ Menu | Ice Cream, Gelato & Fast Food in Bamenda'
  const description = page ? departments[page].description : 'Browse photos of ROMZ ice cream, gelato, burgers, wraps, desserts and combo packs in Bamenda. Choose your favourites and order on WhatsApp.'
  const itemList = {
    '@context': 'https://schema.org', '@type': 'ItemList', name: page ? selectedLabel : 'ROMZ Menu',
    numberOfItems: visible.length,
    itemListElement: visible.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.name })),
  }
  const photos = heroPhotos[page ?? 'all']
  const heading = page ? selectedLabel : 'Full menu'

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
        <script type="application/ld+json">{JSON.stringify(itemList)}</script>
      </Helmet>
      <div className="romz-menu">
        <header className="romz-menu-hero" ref={masthead}>
          <div className="romz-menu-hero-copy">
            <h1 className={'font-headline' + (page === 'desserts' ? ' romz-menu-hero-long' : '')}>{heading}</h1>
            <div className="romz-menu-search" role="search">
              <Search size={18} aria-hidden="true" />
              <input ref={search} type="search" defaultValue={query}
                aria-label={category === 'all' ? 'Search the full menu' : 'Search ' + selectedLabel}
                placeholder={category === 'all' ? 'Search the menu' : 'Search this category'}
                onChange={(event) => searchFor(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Escape') searchFor('') }} />
              {query && <button type="button" aria-label="Clear search" onClick={() => { searchFor(''); search.current?.focus() }}>
                <X size={17} aria-hidden="true" />
              </button>}
            </div>
          </div>
          <div className="romz-menu-hero-art" aria-hidden="true">
            {photos.map((photo) => <img key={photo} src={'/optimized/products/' + photo + '.webp'} alt="" width="280" height="280" />)}
          </div>
        </header>
        <nav ref={filters} className="romz-menu-filters" aria-label="Menu categories">
          {categories.map(({ slug, name, icon: Icon }) => (
            <Link key={slug} to={categoryLink(slug)} preventScrollReset
              aria-current={category === slug ? 'page' : undefined}
              onClick={(event) => { if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) revealResults() }}>
              <Icon size={16} aria-hidden="true" />
              <span>{name}</span>
            </Link>
          ))}
        </nav>
        <div className="romz-menu-results" aria-labelledby="menu-results-heading" id={category === 'quick-bites' ? 'food-combos' : undefined}>
          <div className="romz-menu-results-heading">
            <h2 id="menu-results-heading" className="font-headline">{term ? 'Search results' : page ? 'On the menu' : selectedLabel}</h2>
            <span role="status" aria-live="polite">{count}</span>
          </div>
          {error && <p className="romz-menu-notice" role="status">Showing the saved ROMZ menu while live updates are unavailable.</p>}
          {visible.length ? <div className="romz-menu-grid" aria-busy={loading} onFocusCapture={(event) => {
            const control = event.target
            if (!control.matches(':focus-visible')) return
            const box = control.getBoundingClientRect()
            const top = (filters.current?.getBoundingClientRect().bottom ?? 0) + 6
            const bottom = (document.querySelector('.store-bag-bar')?.getBoundingClientRect().top ?? window.innerHeight) - 6
            if (box.top < top) window.scrollBy({ top: box.top - top, behavior: 'instant' })
            else if (box.bottom > bottom) window.scrollBy({ top: box.bottom - bottom, behavior: 'instant' })
          }}>
            {visible.map((item, index) => (
              <MenuProductCard key={item.id} item={item} priority={index < 6} onPreview={() => openItem(index)} />
            ))}
          </div> : <section className="romz-menu-empty">
            <Search size={28} aria-hidden="true" />
            <h3>No items found</h3>
            <p>{term ? 'Try another item name or browse the full menu.' : 'Choose another category to keep browsing.'}</p>
            {term && <button type="button" onClick={() => { searchFor(''); search.current?.focus() }}>Clear search</button>}
            <Link to="/menu">Browse all items</Link>
          </section>}
        </div>
        {currentIndex >= 0 && <MenuProductDialog items={visible} index={currentIndex} onIndex={openItem} onClose={closeItem} />}
      </div>
    </>
  )
}
