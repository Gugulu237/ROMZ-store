import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type AdminMenuItem = {
  id: string
  name: string
  priceXaf: number
  enabled: boolean
  tag?: "Today's Special" | 'Best Seller' | 'Limited'
}

export type AdminEvent = {
  id: string
  dateISO: string
  title: string
  note?: string
  featured?: boolean
}

export type VipRequest = {
  id: string
  createdAtISO: string
  fullName: string
  phone: string
  dateISO: string
  event: string
  table: string
  bottle: string
  extras: string[]
  notes?: string
  status: 'new' | 'confirmed' | 'closed'
}

type AdminState = {
  authed: boolean
  login: (passcode: string) => boolean
  logout: () => void

  menu: AdminMenuItem[]
  setMenuItem: (id: string, patch: Partial<AdminMenuItem>) => void

  events: AdminEvent[]
  upsertEvent: (e: AdminEvent) => void
  removeEvent: (id: string) => void

  vipInbox: VipRequest[]
  addVip: (v: VipRequest) => void
  setVipStatus: (id: string, status: VipRequest['status']) => void
}

function seed() {
  const today = new Date()
  const iso = (d: Date) => d.toISOString().slice(0, 10)
  return {
    menu: [
      // ICE CREAMS - SERVERS
      { id: 'ic-choux', name: 'Choux', priceXaf: 1500, enabled: true },
      { id: 'ic-brownies', name: 'Brownies', priceXaf: 500, enabled: true },
      { id: 'ic-cone', name: 'Cone', priceXaf: 500, enabled: true },

      // GELATOS - SIGNATURE
      { id: 'gl-jungle', name: 'Jungle Shout', priceXaf: 200, enabled: true, tag: 'Best Seller' },
      { id: 'gl-tropical', name: 'Tropical Madness', priceXaf: 120, enabled: true },
      { id: 'gl-sweet', name: 'Sweet Tooth', priceXaf: 300, enabled: true },
      { id: 'gl-choco', name: 'Choco, Choco...Choco', priceXaf: 240, enabled: true, tag: "Today's Special" },
      { id: 'gl-coffee', name: 'Coffee Lover', priceXaf: 250, enabled: true },

      // FAST FOOD
      { id: 'ff-chicken-s', name: 'Crispy chicken & fries (Small)', priceXaf: 200, enabled: true },
      { id: 'ff-chicken-m', name: 'Crispy chicken & fries (Medium)', priceXaf: 300, enabled: true },
      { id: 'ff-chicken-b', name: 'Crispy chicken & fries (Big / Family bucket)', priceXaf: 1800, enabled: true },
      { id: 'ff-popcorn', name: 'Popcorn chicken', priceXaf: 2000, enabled: true },

      // WRAPS
      { id: 'wr-chicken', name: 'Chicken wrap', priceXaf: 200, enabled: true },
      { id: 'wr-beef', name: 'Beef wrap (shawarma)', priceXaf: 300, enabled: true },

      // DRINKS
      { id: 'dr-milkshake', name: 'Milkshake (cookies, chocolate, fruits)', priceXaf: 200, enabled: true },
      { id: 'dr-slush', name: 'Slush', priceXaf: 300, enabled: true },
      { id: 'dr-water', name: 'Water', priceXaf: 300, enabled: true },
      { id: 'dr-sweet', name: 'Sweet drinks (soda, malt)', priceXaf: 300, enabled: true },

      // SNACKS
      { id: 'sn-popcorn', name: 'Popcorn', priceXaf: 500, enabled: true },
      { id: 'sn-swiss', name: 'Swiss roll', priceXaf: 500, enabled: true },

      // COMBOS
      { id: 'cm-thomas', name: 'Thomas Sankara / Ibrahim Traore combo', priceXaf: 334, enabled: true, tag: 'Limited' },
      { id: 'cm-nkwame', name: 'Nkwame Nkrumah combo', priceXaf: 457, enabled: true },
      { id: 'cm-ghadaffi', name: 'Mo Ghadaffi combo', priceXaf: 230, enabled: true },
      { id: 'cm-patrice', name: 'Patrice Lumumba combo', priceXaf: 200, enabled: true },
    ] satisfies AdminMenuItem[],
    events: [
      { id: 'ev1', dateISO: iso(today), title: 'Gelato Tasting Friday', note: 'Free samples • new flavours', featured: true },
      { id: 'ev2', dateISO: iso(new Date(today.getTime() + 86400000)), title: 'Pizza & Movie Night', note: 'Buy 1 get 1 • family deal' },
      { id: 'ev3', dateISO: iso(new Date(today.getTime() + 2 * 86400000)), title: 'Sunday Brunch Special', note: 'Waffles • crêpes • fresh juice' },
    ] satisfies AdminEvent[],
    vipInbox: [] as VipRequest[],
  }
}

export const useAdmin = create<AdminState>()(
  persist(
    (set, get) => ({
      authed: false,
      login: (passcode) => {
        // Intent: local/demo gate. Replace with real auth when backend exists.
        const ok = passcode.trim() === '2023'
        if (ok) set({ authed: true })
        return ok
      },
      logout: () => set({ authed: false }),

      ...seed(),

      setMenuItem: (id, patch) =>
        set({
          menu: get().menu.map((m) => (m.id === id ? { ...m, ...patch } : m)),
        }),

      upsertEvent: (e) => {
        const existing = get().events
        const idx = existing.findIndex((x) => x.id === e.id)
        if (idx >= 0) {
          const next = existing.slice()
          next[idx] = e
          set({ events: next })
        } else set({ events: [e, ...existing] })
      },
      removeEvent: (id) => set({ events: get().events.filter((e) => e.id !== id) }),

      vipInbox: [],
      addVip: (v) => set({ vipInbox: [v, ...get().vipInbox] }),
      setVipStatus: (id, status) =>
        set({
          vipInbox: get().vipInbox.map((v) => (v.id === id ? { ...v, status } : v)),
        }),
    }),
    {
      name: 'romz-admin',
      partialize: (s) => ({
        authed: s.authed,
        menu: s.menu,
        events: s.events,
        vipInbox: s.vipInbox,
      }),
    },
  ),
)
