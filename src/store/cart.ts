import { create } from 'zustand'
import { persist } from 'zustand/middleware'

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
  version: 2,
  migrate: (persisted) => {
    const saved = persisted as SavedCart
    // Older carts could contain both configured and plain copies of the same line ID.
    const merged = new Map<string, CartLine>()
    for (const line of saved.lines ?? []) {
      const previous = merged.get(line.item.id)
      merged.set(line.item.id, {
        ...line,
        metadata: line.metadata ?? previous?.metadata,
        qty: line.qty + (previous?.qty ?? 0),
      })
    }
    return { ...saved, lines: Array.from(merged.values()) }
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

export function formatXaf(amount: MoneyXaf) {
  const rounded = Math.round(amount)
  return `${rounded.toLocaleString('en-GB')} XAF`
}

export function cartTotalXaf(lines: CartLine[]) {
  return lines.reduce((sum, l) => sum + l.item.priceXaf * l.qty, 0)
}
