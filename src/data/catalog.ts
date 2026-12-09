export const CATEGORY_ORDER = ['ice-creams', 'gelatos', 'quick-bites', 'desserts'] as const

export type CatalogCategorySlug = (typeof CATEGORY_ORDER)[number]

export type CatalogProduct = {
  id: string
  slug: string
  name: string
  description: string
  priceXaf: number
  imageUrl: string
  categorySlug: CatalogCategorySlug
  categoryName: string
  badge?: string
  featured?: boolean
  customisable?: boolean
}

export const FALLBACK_PRODUCTS: CatalogProduct[] = [
  {
    id: 'custom-ice-cream',
    slug: 'build-your-own-ice-cream',
    name: 'Build Your Own Ice Cream',
    description: 'Choose 2-3 flavours and up to 2 toppings.',
    priceXaf: 1500,
    imageUrl: '/optimized/products/menu-custom-ice-cream.webp',
    categorySlug: 'ice-creams',
    categoryName: 'Ice Creams',
    badge: 'Custom',
    featured: true,
    customisable: true,
  },
  {
    id: 'ice-cream-two-scoops',
    slug: 'ice-cream-two-scoops',
    name: 'Ice Cream Cup (2 Scoops)',
    description: 'A ready-to-enjoy ROMZ ice cream cup with two scoops and toppings.',
    priceXaf: 1000,
    imageUrl: '/optimized/products/product-ice-cream.webp',
    categorySlug: 'ice-creams',
    categoryName: 'Ice Creams',
    badge: '2 Scoops',
  },
  {
    id: 'gl-sundae-mix',
    slug: 'mixed-flavours-gelato-sundae',
    name: 'Mixed Flavours Gelato Sundae',
    description: 'A generous sundae made with a colourful mix of ROMZ gelato.',
    priceXaf: 2000,
    imageUrl: '/optimized/products/menu-gelato-sundae.webp',
    categorySlug: 'gelatos',
    categoryName: 'Gelatos',
    badge: 'Popular',
    featured: true,
  },
  {
    id: 'qb-beef-burger',
    slug: 'beef-burger',
    name: 'Beef Burger',
    description: 'A satisfying beef burger prepared fresh to order.',
    priceXaf: 1000,
    imageUrl: '/optimized/products/menu-beef-burger.webp',
    categorySlug: 'quick-bites',
    categoryName: 'Quick Bites',
  },
  {
    id: 'qb-chicken-burger',
    slug: 'chicken-burger',
    name: 'Chicken Burger',
    description: 'A fresh chicken burger layered with crisp toppings and ROMZ sauce.',
    priceXaf: 1000,
    imageUrl: '/optimized/products/product-chicken-burger.webp',
    categorySlug: 'quick-bites',
    categoryName: 'Quick Bites',
  },
  {
    id: 'qb-chicken-pops-fries',
    slug: 'chicken-pops-and-fries',
    name: 'Chicken Pops & Fries',
    description: 'Crispy bite-sized chicken served with golden fries.',
    priceXaf: 3000,
    imageUrl: '/optimized/products/product-chicken-pops-fries.webp',
    categorySlug: 'quick-bites',
    categoryName: 'Quick Bites',
    badge: 'Best seller',
    featured: true,
  },
  {
    id: 'qb-medium-crispy',
    slug: 'medium-crispy-chicken',
    name: 'Medium Crispy Chicken',
    description: 'Crispy seasoned chicken with fries, made for a proper appetite.',
    priceXaf: 3500,
    imageUrl: '/optimized/products/product-medium-crispy-chicken.webp',
    categorySlug: 'quick-bites',
    categoryName: 'Quick Bites',
  },
  {
    id: 'qb-potato-fries',
    slug: 'potato-fries',
    name: 'Potato Fries',
    description: 'Golden ROMZ fries served hot and crispy.',
    priceXaf: 1000,
    imageUrl: '/optimized/products/product-potato-fries.webp',
    categorySlug: 'quick-bites',
    categoryName: 'Quick Bites',
  },
  {
    id: 'qb-beef-shawarma-wraps',
    slug: 'beef-shawarma-wraps',
    name: 'Beef Shawarma Wraps',
    description: 'Warm beef shawarma wraps with fresh vegetables and creamy sauce.',
    priceXaf: 1500,
    imageUrl: '/optimized/products/product-beef-shawarma-wrap.webp',
    categorySlug: 'quick-bites',
    categoryName: 'Quick Bites',
  },
  {
    id: 'qb-chicken-shawarma-wraps',
    slug: 'chicken-shawarma-wraps',
    name: 'Chicken Shawarma Wraps',
    description: 'Warm chicken shawarma wraps prepared fresh with ROMZ flavour.',
    priceXaf: 1500,
    imageUrl: '/optimized/products/product-chicken-shawarma-wrap.webp',
    categorySlug: 'quick-bites',
    categoryName: 'Quick Bites',
  },
  {
    id: 'ds-milkshake',
    slug: 'milkshake',
    name: 'Milkshake',
    description: 'Cold, creamy and blended to order.',
    priceXaf: 1500,
    imageUrl: '/optimized/products/product-milkshake.webp',
    categorySlug: 'desserts',
    categoryName: 'Desserts & Drinks',
  },
  {
    id: 'ds-milky-popcorn',
    slug: 'milky-popcorn',
    name: 'Milky Popcorn',
    description: 'Sweet milky popcorn for snacking, sharing and movie nights.',
    priceXaf: 500,
    imageUrl: '/optimized/products/product-milky-popcorn.webp',
    categorySlug: 'desserts',
    categoryName: 'Desserts & Drinks',
  },
  {
    id: 'ds-slush-drink',
    slug: 'slush-drink',
    name: 'Slush Drink',
    description: 'A bright, icy fruit slush drink served cold.',
    priceXaf: 1000,
    imageUrl: '/optimized/products/product-slush-drink.webp',
    categorySlug: 'desserts',
    categoryName: 'Desserts & Drinks',
  },
  {
    id: 'ds-swiss-roll-cake',
    slug: 'swiss-roll-cake',
    name: 'Swiss Roll Cake',
    description: 'Soft swiss roll cake with a creamy swirl.',
    priceXaf: 1000,
    imageUrl: '/optimized/products/product-swiss-roll-cake.webp',
    categorySlug: 'desserts',
    categoryName: 'Desserts & Drinks',
  },
]
