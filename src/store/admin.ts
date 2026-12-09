import { useMemo } from 'react'
import { create } from 'zustand'
import { PARTY_OFFERS } from '../data/offers'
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
  branch?: string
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

export type OfferSetting = { priceXaf: number; enabled: boolean }
export type OfferSettings = Record<string, OfferSetting>

type AdminState = {
  offerSettings: OfferSettings
  saveOfferSettings: (changes: OfferSettings) => void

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
    events: [] as AdminEvent[],
    vipInbox: [] as VipRequest[],
  }
}

export const useAdmin = create<AdminState>()(
  persist(
    (set, get) => ({
      ...seed(),
      offerSettings: {},
      saveOfferSettings: (changes) => set((state) => ({
        offerSettings: { ...state.offerSettings, ...changes },
      })),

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
      merge: (persisted, current) => {
        // Only restore staff records. Older versions also saved the signed-in flag.
        const saved = persisted as Partial<Pick<AdminState, 'menu' | 'offerSettings' | 'events' | 'vipInbox'>> | undefined
        return {
          ...current,
          menu: saved?.menu ?? current.menu,
          offerSettings: saved?.offerSettings ?? current.offerSettings,
          events: saved?.events ?? current.events,
          vipInbox: saved?.vipInbox ?? current.vipInbox,
        }
      },
      partialize: (s) => ({
        menu: s.menu,
        offerSettings: s.offerSettings,
        events: s.events,
        vipInbox: s.vipInbox,
      }),
    },
  ),
)


// The local staff workspace and storefront share the same offer prices and availability.
export function usePartyOffers() {
  const settings = useAdmin((state) => state.offerSettings)
  return useMemo(() => PARTY_OFFERS.flatMap((offer) => {
    const setting = settings[offer.slug]
    if (setting?.enabled === false) return []
    const salePriceXaf = setting?.priceXaf ?? offer.salePriceXaf
    return [{
      ...offer,
      salePriceXaf,
      savingsXaf: Math.max(0, offer.originalPriceXaf - salePriceXaf),
    }]
  }), [settings])
}


type DeviceVerifier = {
  version: 1
  salt: Uint8Array<ArrayBuffer>
  digest: ArrayBuffer
}

// IndexedDB's unique key allows only one setup to complete, even across tabs.
function deviceVerifier(create?: DeviceVerifier): Promise<DeviceVerifier | undefined> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('romz-staff-access', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('credentials')
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Device storage is busy. Close other ROMZ tabs and try again.'))
    request.onsuccess = () => {
      const db = request.result
      const transaction = db.transaction('credentials', create ? 'readwrite' : 'readonly')
      const store = transaction.objectStore('credentials')
      const entry = create ? store.add(create, 'staff-passcode') : store.get('staff-passcode')
      transaction.oncomplete = () => {
        db.close()
        resolve(create ?? entry.result)
      }
      transaction.onabort = () => {
        db.close()
        reject(transaction.error)
      }
    }
  })
}

async function derivePasscode(passcode: string, salt: Uint8Array<ArrayBuffer>) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(passcode), 'PBKDF2', false, ['deriveBits'])
  return crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 600_000, hash: 'SHA-256' }, key, 256)
}

type StaffAccess = {
  authed: boolean
  setupRequired: boolean | null
  checkSetup: () => Promise<void>
  setup: (passcode: string) => Promise<boolean>
  login: (passcode: string) => Promise<boolean>
  logout: () => void
}

// This session belongs only to this browser tab and is never persisted.
export const useStaffAccess = create<StaffAccess>()((set) => ({
  authed: false,
  setupRequired: null,
  checkSetup: async () => {
    if (!globalThis.crypto?.subtle) throw new Error('Open ROMZ over HTTPS or localhost to use staff access.')
    const existing = await deviceVerifier()
    set({ setupRequired: existing === undefined })
  },
  setup: async (passcode) => {
    if (!/^\d{6,12}$/.test(passcode)) return false
    const salt = crypto.getRandomValues(new Uint8Array(16))
    const digest = await derivePasscode(passcode, salt)
    try {
      await deviceVerifier({ version: 1, salt, digest })
    } catch (error) {
      if (error instanceof DOMException && error.name === 'ConstraintError') {
        set({ setupRequired: false })
        throw new Error('Staff access was set up in another tab. Sign in with the chosen passcode.')
      }
      throw error
    }
    set({ setupRequired: false, authed: true })
    return true
  },
  login: async (passcode) => {
    const stored = await deviceVerifier()
    if (!stored || stored.version !== 1 || !(stored.salt instanceof Uint8Array) || stored.salt.length !== 16 ||
        !(stored.digest instanceof ArrayBuffer) || stored.digest.byteLength !== 32) return false
    const actual = new Uint8Array(await derivePasscode(passcode, stored.salt))
    const expected = new Uint8Array(stored.digest)
    let difference = 0
    for (let index = 0; index < expected.length; index++) difference |= actual[index] ^ expected[index]
    if (difference !== 0) return false
    set({ authed: true, setupRequired: false })
    return true
  },
  logout: () => set({ authed: false }),
}))
