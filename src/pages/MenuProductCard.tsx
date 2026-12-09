import { useEffect, useId, useRef, useState } from 'react'
import { ArrowDownRight, ArrowLeft, ArrowRight, ChevronRight, ImageOff, Minus, Plus, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { CatalogCategorySlug } from '../data/catalog'
import { formatXaf, resolveMenuCartId, useCart } from '../store/cart'
import './MenuProductCard.css'

export type MenuEntry = {
  id: string
  slug: string
  name: string
  description: string
  priceXaf: number
  imageUrl: string
  photos?: readonly string[]
  categorySlug: CatalogCategorySlug | 'combos'
  categoryName: string
  customisable?: boolean
  detailPath?: string
  contents?: readonly string[]
  badge?: string
}

function MenuPhoto({ item, priority }: { item: MenuEntry; priority: boolean }) {
  const [fallback, setFallback] = useState<'single' | 'unavailable' | null>(null)
  const isCampaignPhoto = item.imageUrl.includes('/optimized/products/menu-')
  if (!fallback && item.photos && item.photos.length >= 2) {
    return <span className="menu-group-photo" data-count={Math.min(3, item.photos.length)}>
      {item.photos.slice(0, 3).map((src) => <img key={src} src={src} alt="" width={240} height={240}
        loading={priority ? 'eager' : 'lazy'} decoding="async" onError={() => setFallback('single')} />)}
    </span>
  }
  if (!item.imageUrl || fallback === 'unavailable') {
    return <span className="menu-photo-unavailable"><ImageOff aria-hidden="true" size={20} />Photo unavailable</span>
  }
  return <img className={isCampaignPhoto ? 'menu-item-photo is-campaign' : 'menu-item-photo'}
    src={item.imageUrl} alt="" width={360} height={270} loading={priority ? 'eager' : 'lazy'}
    decoding="async" onError={() => setFallback('unavailable')} />
}

function ItemActions({ item, expanded = false }: { item: MenuEntry; expanded?: boolean }) {
  const cartId = resolveMenuCartId(item)
  const quantity = useCart((state) => state.lines.find((line) => line.item.id === cartId)?.qty ?? 0)
  const add = useCart((state) => state.add)
  const dec = useCart((state) => state.dec)
  const addButton = useRef<HTMLButtonElement>(null)

  if (item.customisable) {
    return <Link className="menu-configure" to={item.detailPath ?? '/ice-creams'} aria-label={`Customise ${item.name}`}>
      {expanded ? 'Choose flavours' : 'Build'}<ChevronRight size={16} aria-hidden="true" />
    </Link>
  }

  function decrease() {
    if (quantity === 1) addButton.current?.focus({ preventScroll: true })
    dec(cartId)
  }

  return (
    <div className={'menu-item-stepper' + (quantity ? ' has-quantity' : '')} role="group" aria-label={`${item.name} quantity`}>
      {quantity > 0 && <>
        <button type="button" className="menu-unit-button" aria-label={`Remove one ${item.name} from order`} onClick={decrease}>
          <Minus size={17} aria-hidden="true" />
        </button>
        <span className="menu-unit-count" aria-label={`Quantity ${quantity}`}>{quantity}</span>
      </>}
      <button type="button" key="add" ref={addButton} className="menu-unit-button menu-add-button"
        aria-label={`Add ${item.name} to order`}
        onClick={() => add({ id: cartId, name: item.name, priceXaf: item.priceXaf, imageUrl: item.imageUrl })}>
        <Plus size={19} strokeWidth={2.5} aria-hidden="true" />
        {expanded && quantity === 0 ? <span>Add to bag</span> : null}
      </button>
      <span className="sr-only" role="status">{quantity ? `${quantity} ${item.name} in bag` : ''}</span>
    </div>
  )
}

function ItemPrice({ item }: { item: MenuEntry }) {
  return <p className="menu-item-price">{item.customisable && <span>From </span>}{formatXaf(item.priceXaf)}</p>
}

export function MenuProductCard({ item, priority, onPreview }: {
  item: MenuEntry
  priority: boolean
  onPreview: () => void
}) {
  return (
    <article className="menu-product-card" data-category={item.categorySlug}>
      <div className="menu-item-media">
        <MenuPhoto key={item.imageUrl} item={item} priority={priority} />
        <div className="menu-item-actions"><ItemActions item={item} /></div>
      </div>
      <div className="menu-item-copy">
        <h3><button type="button" aria-haspopup="dialog" onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true })
          onPreview()
        }}>{item.name}</button></h3>
        <ItemPrice item={item} />
      </div>
    </article>
  )
}

export function MenuProductDialog({ items, index, onIndex, onClose }: {
  items: MenuEntry[]
  index: number
  onIndex: (index: number) => void
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const item = items[index]

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    const opener = document.activeElement
    el.showModal()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = previousOverflow
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    content.current?.scrollTo({ top: 0, behavior: 'instant' })
  }, [item?.id])

  if (!item) return null
  return (
    <dialog ref={dialog} className="menu-item-dialog" data-category={item.categorySlug} aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
        if (event.key === 'ArrowLeft' && index > 0) { event.preventDefault(); onIndex(index - 1) }
        if (event.key === 'ArrowRight' && index < items.length - 1) { event.preventDefault(); onIndex(index + 1) }
      }}>
      <div className="menu-detail-scroll" ref={content}>
        <div className="menu-detail-media">
          <MenuPhoto key={item.slug + item.imageUrl} item={item} priority />
          <button className="menu-detail-close" type="button" aria-label="Close item details" onClick={onClose}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="menu-detail-copy">
          <div className="menu-detail-category">{item.categoryName}</div>
          <h2 id={titleId} className="font-headline" aria-live="polite">{item.name}</h2>
          <ItemPrice item={item} />
          {item.description && <p className="menu-detail-description">{item.description}</p>}
          {item.contents?.length ? <ul className="menu-pack-contents" aria-label="Pack contents">
            {item.contents.map((line) => <li key={line}>{line}</li>)}
          </ul> : null}
          <div className="menu-detail-actions">
            <ItemActions item={item} expanded />
            {item.detailPath && !item.customisable && <Link to={item.detailPath}>View pack<ArrowDownRight size={16} aria-hidden="true" /></Link>}
          </div>
        </div>
      </div>
      {items.length > 1 && <nav className="menu-detail-nav" aria-label="Browse menu items">
        <button type="button" aria-disabled={index <= 0} aria-label="Previous item" onClick={() => { if (index > 0) onIndex(index - 1) }}>
          <ArrowLeft size={17} aria-hidden="true" /> Previous
        </button>
        <span>{index + 1} / {items.length}</span>
        <button type="button" aria-disabled={index >= items.length - 1} aria-label="Next item" onClick={() => { if (index < items.length - 1) onIndex(index + 1) }}>
          Next <ArrowRight size={17} aria-hidden="true" />
        </button>
      </nav>}
    </dialog>
  )
}
