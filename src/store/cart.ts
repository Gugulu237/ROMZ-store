import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type MoneyXaf = number

export type MenuItem = {
  id: string
  name: string
  priceXaf: MoneyXaf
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

type CartState = {
  lines: CartLine[]
  note: string
  setNote: (note: string) => void
  /** 'delivery' | 'venue' — set from the home page order mode buttons */
  orderMode: 'delivery' | 'venue'
  setOrderMode: (mode: 'delivery' | 'venue') => void
  /** Pre-filled delivery address from the DeliveryAddressModal */
  prefilledAddress: string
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
  orderMode: 'delivery',
  setOrderMode: (mode) => set({ orderMode: mode }),
  prefilledAddress: '',
  setPrefilledAddress: (address) => set({ prefilledAddress: address }),
  selectedBranchPhone: '',
  setSelectedBranchPhone: (phone) => set({ selectedBranchPhone: phone }),
  add: (item) => {
    const lines = get().lines.slice()
    const idx = lines.findIndex((l) => l.item.id === item.id && !l.metadata)
    if (idx >= 0) lines[idx] = { ...lines[idx], qty: lines[idx].qty + 1 }
    else lines.push({ item, qty: 1 })
    set({ lines })
  },
  addCustom: (item, metadata) => {
    const lines = get().lines.slice()
    // Create a unique ID for this combo
    const comboId = `${item.id}-${metadata.server}-${[...metadata.flavors].sort().join('|')}-${[...metadata.toppings].sort().join('|')}`
    
    const idx = lines.findIndex((l) => {
      if (!l.metadata) return false
      const m = l.metadata
      const currentId = `${l.item.id}-${m.server}-${[...(m.flavors ?? [])].sort().join('|')}-${[...(m.toppings ?? [])].sort().join('|')}`
      return currentId === comboId
    })

    if (idx >= 0) {
      const nextQty = (lines[idx].qty || 0) + 1
      lines[idx] = { ...lines[idx], qty: nextQty }
    } else {
      // Create a unique name for the line item display
      const customName = `${metadata.server} with ${metadata.flavors.join(' & ')} + ${metadata.toppings.join(' & ')}`
      lines.push({ 
        item: { ...item, id: comboId, name: customName }, 
        qty: 1, 
        metadata 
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
  version: 1,
  partialize: (state) => ({
    lines: state.lines,
    note: state.note,
    orderMode: state.orderMode,
    prefilledAddress: state.prefilledAddress,
    selectedBranchPhone: state.selectedBranchPhone,
  }),
}))

export function formatXaf(amount: MoneyXaf) {
  const rounded = Math.round(amount)
  return `${rounded.toLocaleString('fr-FR')} XAF`
}

export function cartTotalXaf(lines: CartLine[]) {
  return lines.reduce((sum, l) => sum + l.item.priceXaf * l.qty, 0)
}
