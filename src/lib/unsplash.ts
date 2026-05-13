type UnsplashParams = {
  /** Photo ID from Unsplash (preferred, stable) */
  id: string
  /** Crop width in px */
  w?: number
  /** Crop height in px */
  h?: number
  /** Quality 1-100 */
  q?: number
  /** Optional keyword to hint the subject (doesn't affect id-based URL) */
  label?: string
}

export function unsplashImg({
  id,
  w = 1920,
  h,
  q = 80,
}: UnsplashParams): string {
  const base = `https://images.unsplash.com/photo-${encodeURIComponent(id)}`
  const params = new URLSearchParams()
  params.set('auto', 'format')
  params.set('fit', 'crop')
  params.set('w', String(w))
  if (h) params.set('h', String(h))
  params.set('q', String(q))
  params.set('fm', 'jpg')
  return `${base}?${params.toString()}`
}

export const UNSPLASH = {
  /* ── Hero / Atmosphere ── */
  heroIceCreamShop: (w?: number) =>
    unsplashImg({ id: '1551024506-0bccd828d307', w, q: 82 }),
  heroDessertCafe: (w?: number) =>
    unsplashImg({ id: '1495474472287-4d71bcdd2085', w, q: 82 }),
  heroSweetTreats: (w?: number) =>
    unsplashImg({ id: '1464305795204-6f9c3bec91e7', w, q: 82 }),

  /* ── Ice Cream ── */
  iceCreamScoops: (w?: number) =>
    unsplashImg({ id: '1563805042-7684c019e1cb', w, q: 82 }),
  iceCreamCone: (w?: number) =>
    unsplashImg({ id: '1497034825429-c343d7c6a68f', w, q: 82 }),
  iceCreamSundae: (w?: number) =>
    unsplashImg({ id: '1548691905-27a36544065d', w, q: 82 }),
  iceCreamColorful: (w?: number) =>
    unsplashImg({ id: '1488900572301-0f14d62c0601', w, q: 82 }),
  iceCreamVanilla: (w?: number) =>
    unsplashImg({ id: '1576506295286-5cda18df43e7', w, q: 82 }),
  iceCreamChocolate: (w?: number) =>
    unsplashImg({ id: '1580915411954-282cb1b0d780', w, q: 82 }),

  /* ── Gelato ── */
  gelatoDisplay: (w?: number) =>
    unsplashImg({ id: '1501443762994-82bd5dace89a', w, q: 82 }),
  gelatoCups: (w?: number) =>
    unsplashImg({ id: '1557142046-c704a3adf364', w, q: 82 }),
  gelatoPistachio: (w?: number) =>
    unsplashImg({ id: '1579954354816-3d17200f235a', w, q: 82 }),
  gelatoScoops: (w?: number) =>
    unsplashImg({ id: '1505394033641-40c6ad1178d7', w, q: 82 }),
  gelatoStrawberry: (w?: number) =>
    unsplashImg({ id: '1633933358116-a27b902fad35', w, q: 82 }),
  gelatoCaramel: (w?: number) =>
    unsplashImg({ id: '1587563974159-44e25e44d4e9', w, q: 82 }),

  /* ── Desserts & Pizza ── */
  pizzaMargherita: (w?: number) =>
    unsplashImg({ id: '1565299624946-b28f40a0ae38', w, q: 82 }),
  pizzaSlice: (w?: number) =>
    unsplashImg({ id: '1565299585323-38d6b0865b47', w, q: 82 }),
  tiramisu: (w?: number) =>
    unsplashImg({ id: '1567171466-1b5cd42ede50', w, q: 82 }),
  cheesecake: (w?: number) =>
    unsplashImg({ id: '1578985545062-69928b1d9587', w, q: 82 }),
  waffles: (w?: number) =>
    unsplashImg({ id: '1562376552-0d160a2f238d', w, q: 82 }),
  brownies: (w?: number) =>
    unsplashImg({ id: '1606313564200-e75d5ec3011e', w, q: 82 }),
  croissant: (w?: number) =>
    unsplashImg({ id: '1555507036-ab1f4038024a', w, q: 82 }),
  crepes: (w?: number) =>
    unsplashImg({ id: '1484723091739-30a097e8f929', w, q: 82 }),

  /* ── Gallery ── */
  galleryDessertSpread: (w?: number) =>
    unsplashImg({ id: '1488477181946-6428a0291777', w, q: 80 }),
  galleryCafeVibes: (w?: number) =>
    unsplashImg({ id: '1445116572660-236099ec97a0', w, q: 80 }),
  galleryIceCreamClose: (w?: number) =>
    unsplashImg({ id: '1563805042-7684c019e1cb', w, q: 80 }),
  galleryTeam: (w?: number) =>
    unsplashImg({ id: '1556742049-0cfed4f6a45d', w, q: 80 }),
  galleryPizzaMaking: (w?: number) =>
    unsplashImg({ id: '1513104890138-7c749659a591', w, q: 80 }),
  galleryDessertPlating: (w?: number) =>
    unsplashImg({ id: '1476718406336-bb5a9690ee2a', w, q: 80 }),
  galleryGelatoCase: (w?: number) =>
    unsplashImg({ id: '1501443762994-82bd5dace89a', w, q: 80 }),
  galleryHappyGuests: (w?: number) =>
    unsplashImg({ id: '1414235077428-338989a2e8c0', w, q: 80 }),
  galleryKitchen: (w?: number) =>
    unsplashImg({ id: '1556910103-1c02745aae4d', w, q: 80 }),
} as const
