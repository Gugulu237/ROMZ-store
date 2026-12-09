import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { FALLBACK_PRODUCTS, type CatalogProduct } from '../data/catalog'

export type MoneyXaf = number

export type DeliveryDetails = { quarter: string; street: string; landmark: string }

export type MenuItem = {
  id: string
  name: string
  priceXaf: MoneyXaf
  imageUrl?: string
  badge?: string
}

export type CartLine = {
  item: MenuItem
  qty: number
  /** For custom builds like Ice Cream combos */
  metadata?: {
    server?: string
    flavors?: string[]
    toppings?: string[]
  }
}

type SavedCart = Pick<CartState, 'lines' | 'note' | 'orderMode' | 'prefilledAddress' | 'selectedBranchPhone' | 'deliveryDetails'>

type ProductIdentity = Pick<CatalogProduct, 'id' | 'slug'>
const catalogIds = new Map(FALLBACK_PRODUCTS.map(({ slug, id }) => [slug, id]))

export function resolveMenuCartId(product: ProductIdentity) {
  if (product.id.startsWith('offer-')) return product.id
  return catalogIds.get(product.slug) ?? product.id
}

// Older department pages assigned their own IDs to these catalog items.
const departmentAliases = new Map([
  ['ds-2', 'qb-beef-burger'],
  ['ds-chicken-burger', 'qb-chicken-burger'],
  ['ds-3', 'qb-chicken-pops-fries'],
  ['ds-4', 'qb-medium-crispy'],
  ['ds-potato-fries', 'qb-potato-fries'],
  ['ds-beef-shawarma', 'qb-beef-shawarma-wraps'],
  ['ds-chicken-shawarma', 'qb-chicken-shawarma-wraps'],
  ['sw-ice-cream', 'ice-cream-two-scoops'],
  ['sw-milkshake', 'ds-milkshake'],
  ['sw-milky-popcorn', 'ds-milky-popcorn'],
  ['sw-slush-drink', 'ds-slush-drink'],
  ['sw-cake', 'ds-swiss-roll-cake'],
])

function mergeCartAliases(lines: CartLine[], aliases: Map<string, string>) {
  const prices = new Map(lines.map(({ item }) => [item.id, item.priceXaf]))
  const merged = new Map<string, CartLine>()
  for (const line of lines) {
    const target = aliases.get(line.item.id)
    // A saved line with a different unit price must keep its original total.
    const canMerge = target && !line.metadata && (!prices.has(target) || line.item.priceXaf === prices.get(target))
    const id = canMerge ? target : line.item.id
    const previous = merged.get(id)
    prices.set(id, line.item.priceXaf)
    merged.set(id, {
      ...line,
      item: id === line.item.id ? line.item : { ...line.item, id },
      metadata: line.metadata ?? previous?.metadata,
      qty: line.qty + (previous?.qty ?? 0),
    })
  }
  return Array.from(merged.values())
}

type CartState = {
  lines: CartLine[]
  note: string
  setNote: (note: string) => void
  /** 'delivery' | 'venue' — set from the home page order mode buttons */
  orderMode: 'delivery' | 'venue'
  setOrderMode: (mode: 'delivery' | 'venue') => void
  /** Pre-filled delivery address from the DeliveryAddressModal */
  prefilledAddress: string
  deliveryDetails: DeliveryDetails | null
  setDeliveryDetails: (details: DeliveryDetails) => void
  setPrefilledAddress: (address: string) => void
  /** Phone of branch chosen on home page map — pre-selects WhatsApp recipient */
  selectedBranchPhone: string
  setSelectedBranchPhone: (phone: string) => void
  /** Add a standard item */
  add: (item: MenuItem) => void
  /** Add a custom configuration item with a unique hash-based ID */
  addCustom: (item: MenuItem, metadata: Required<NonNullable<CartLine['metadata']>>) => void
  dec: (itemId: string) => void
  remove: (itemId: string) => void
  clear: () => void
}

export const useCart = create<CartState>()(persist((set, get) => ({
  lines: [],
  note: '',
  setNote: (note) => set({ note }),
  orderMode: 'venue',
  setOrderMode: (mode) => set({ orderMode: mode }),
  prefilledAddress: '',
  deliveryDetails: null,
  setDeliveryDetails: (details) => set({
    deliveryDetails: details,
    prefilledAddress: [details.quarter, details.street, details.landmark].map((part) => part.trim()).filter(Boolean).join(', '),
  }),
  setPrefilledAddress: (address) => set({ prefilledAddress: address, deliveryDetails: null }),
  selectedBranchPhone: '',
  setSelectedBranchPhone: (phone) => set({ selectedBranchPhone: phone }),
  add: (item) => {
    const lines = get().lines.slice()
    const idx = lines.findIndex((line) => line.item.id === item.id)
    if (idx >= 0) lines[idx] = { ...lines[idx], item: { ...lines[idx].item, ...item }, qty: lines[idx].qty + 1 }
    else lines.push({ item, qty: 1 })
    set({ lines })
  },
  addCustom: (item, metadata) => {
    const lines = get().lines.slice()
    const comboId = `${item.id}-${metadata.server}-${[...metadata.flavors].sort().join('|')}-${[...metadata.toppings].sort().join('|')}`
    const idx = lines.findIndex((line) => line.item.id === comboId)

    if (idx >= 0) {
      lines[idx] = { ...lines[idx], qty: lines[idx].qty + 1 }
    } else {
      const options = [...metadata.flavors, ...metadata.toppings].join(', ')
      lines.push({
        item: { ...item, id: comboId, name: options ? `${metadata.server} with ${options}` : metadata.server },
        qty: 1,
        metadata,
      })
    }
    set({ lines })
  },
  dec: (itemId) => {
    const lines = get().lines.slice()
    const idx = lines.findIndex((l) => l.item.id === itemId)
    if (idx < 0) return
    const nextQty = lines[idx].qty - 1
    if (nextQty <= 0) lines.splice(idx, 1)
    else lines[idx] = { ...lines[idx], qty: nextQty }
    set({ lines })
  },
  remove: (itemId) => set({ lines: get().lines.filter((l) => l.item.id !== itemId) }),
  clear: () => set({ lines: [], note: '' }),
}), {
  name: 'romz-cart',
  version: 3,
  migrate: (persisted) => {
    const saved = persisted as SavedCart
    return { ...saved, lines: mergeCartAliases(saved.lines ?? [], departmentAliases) }
  },
  partialize: (state) => ({
    lines: state.lines,
    note: state.note,
    orderMode: state.orderMode,
    prefilledAddress: state.prefilledAddress,
    deliveryDetails: state.deliveryDetails,
    selectedBranchPhone: state.selectedBranchPhone,
  }),
}))

export function reconcileMenuCartIds(products: readonly ProductIdentity[]) {
  // Old database-backed bags only stored the row ID. Match those to a current catalog slug.
  const lines = useCart.getState().lines
  if (!lines.length) return
  const aliases = new Map(products.map((product) => [product.id, resolveMenuCartId(product)]))
  if (lines.some(({ item }) => aliases.has(item.id) && aliases.get(item.id) !== item.id)) {
    useCart.setState({ lines: mergeCartAliases(lines, aliases) })
  }
}

export function formatXaf(amount: MoneyXaf) {
  const rounded = Math.round(amount)
  return `${rounded.toLocaleString('en-GB')} XAF`
}

export function cartTotalXaf(lines: CartLine[]) {
  return lines.reduce((sum, l) => sum + l.item.priceXaf * l.qty, 0)
}
