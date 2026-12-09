import { useEffect, useState } from 'react'
import {
  FALLBACK_PRODUCTS,
  type CatalogCategorySlug,
  type CatalogProduct,
} from '../data/catalog'

type DatabaseProduct = {
  id: string
  slug: string
  name: string
  description: string | null
  price_xaf: number
  image_url: string | null
  badge: string | null
  is_featured: boolean
  is_customisable: boolean
  categories: { slug: CatalogCategorySlug; name: string } | null
}

type CatalogState = {
  products: CatalogProduct[]
  source: 'fallback' | 'database'
  loading: boolean
  error: string | null
}

const initialState: CatalogState = {
  products: FALLBACK_PRODUCTS,
  source: 'fallback',
  loading: true,
  error: null,
}

const localPhotos = new Map(FALLBACK_PRODUCTS.map(({ slug, imageUrl }) => [slug, imageUrl]))
const originalSeedPhotos = new Map([
  ['build-your-own-ice-cream', '/optimized/products/product-ice-cream.webp'],
  ['mixed-flavours-gelato-sundae', '/optimized/products/product-ice-cream.webp'],
  ['beef-burger', '/optimized/products/product-beef-burger.webp'],
])

function catalogPhoto(slug: string, imageUrl: string | null) {
  // Upgrade only the old bundled images. Staff-uploaded photography takes precedence.
  if (imageUrl && imageUrl !== originalSeedPhotos.get(slug) && imageUrl !== '/optimized/product-placeholder.webp') {
    return imageUrl
  }
  return localPhotos.get(slug) ?? '/optimized/product-placeholder.webp'
}

export function useCatalog() {
  const hasRemoteCatalog = Boolean(
    import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  )
  const [state, setState] = useState<CatalogState>({
    ...initialState,
    loading: hasRemoteCatalog,
  })

  useEffect(() => {
    const url = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

    if (!url || !key) {
      return
    }

    const controller = new AbortController()
    const select = [
      'id',
      'slug',
      'name',
      'description',
      'price_xaf',
      'image_url',
      'badge',
      'is_featured',
      'is_customisable',
      'categories!inner(slug,name)',
    ].join(',')

    fetch(
      `${url}/rest/v1/products?select=${encodeURIComponent(select)}&is_active=eq.true&order=sort_order.asc,name.asc`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        signal: controller.signal,
      },
    )
      .then(async (response) => {
        if (!response.ok) throw new Error(`Catalog request failed (${response.status})`)
        return response.json() as Promise<DatabaseProduct[]>
      })
      .then((rows) => {
        const products = rows.flatMap<CatalogProduct>((row) => {
          if (!row.categories) return []
          return [{
            id: row.id,
            slug: row.slug,
            name: row.name,
            description: row.description ?? '',
            priceXaf: row.price_xaf,
            imageUrl: catalogPhoto(row.slug, row.image_url),
            categorySlug: row.categories.slug,
            categoryName: row.categories.name,
            badge: row.badge ?? undefined,
            featured: row.is_featured,
            customisable: row.is_customisable,
          }]
        })

        setState({
          products: products.length > 0 ? products : FALLBACK_PRODUCTS,
          source: products.length > 0 ? 'database' : 'fallback',
          loading: false,
          error: null,
        })
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setState({
          products: FALLBACK_PRODUCTS,
          source: 'fallback',
          loading: false,
          error: error instanceof Error ? error.message : 'Unable to load the live catalog',
        })
      })

    return () => controller.abort()
  }, [])

  return state
}
