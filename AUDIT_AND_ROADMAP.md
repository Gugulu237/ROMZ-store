# ROMZ storefront audit and roadmap

## Executive assessment

ROMZ already has strong brand photography, a distinctive custom ice-cream flow, two real branch locations, and a low-friction WhatsApp ordering model. The biggest conversion problem was not visual polish; it was that customers had to infer where the complete menu lived while products and prices were duplicated across several pages and browser-local stores.

The first implementation pass therefore establishes one clear journey:

`Home → Full menu/search → Add or customise → Saved cart → Delivery/pickup → Preferred branch → WhatsApp`

## Findings

### Shopping experience

- The navigation exposed four separate food categories but no single authoritative menu.
- Home page calls to action sent customers directly to Quick Bites, even when they had selected a general delivery or takeaway intent.
- Product cards on several pages were image-only buttons. Product name, price, and action were baked into images, reducing accessibility and making price changes difficult.
- The cart disappeared on refresh and was automatically cleared shortly after opening WhatsApp, even though the app cannot know whether the message was sent.
- “Venue,” “takeaway,” and “pickup” were used interchangeably.
- The ice-cream builder said “Pick 2–3” but allowed checkout with only a topping. Selection buttons did not expose their selected state to assistive technology.
- Two independent sticky action surfaces could overlap on the builder.

### Performance

- `public/` contains about 178 MB across 84 files.
- Several home and category images were 2–6.5 MB each and over 4,000 pixels wide.
- Duplicate banners and deployment artifacts are stored beside live assets.
- The JavaScript application was a single roughly 500 KB minified chunk.

### SEO

- The home page relied heavily on text embedded inside images.
- Page metadata existed, but canonical URLs, Open Graph metadata, robots rules, and consistent business schema were incomplete.
- There was no crawlable full-menu route.
- There are no dedicated product URLs. Google recommends product structured data on pages focused on one product, so rich product results should wait until those routes exist.
- As a client-rendered Vite SPA, metadata is injected after JavaScript loads. It can be indexed, but prerendered category/product pages will be more reliable.

### Data and administration

- Products and prices were duplicated in `App.tsx`, `store/admin.ts`, image filenames, and an unused menu component.
- The existing `/admin` passcode is hardcoded and its data lives only in one browser's local storage. It is not secure authentication or a shared database.
- Old Dreamland documentation and orphan components obscure the live architecture.
- Most of the application remains in a roughly 2,000-line `App.tsx`, increasing regression risk.

## Implemented in this pass

- Added a searchable, filterable `/menu` with explicit names, descriptions, prices, and add/customise actions.
- Simplified global navigation around Home, Full Menu, Build Ice Cream, Experience, and Contact.
- Added a visible, descriptive home-page heading and direct full-menu CTA.
- Persisted the cart, order mode, branch, and delivery address across refreshes.
- Kept the cart after the WhatsApp handoff and added an explicit Clear Order action.
- Standardised the customer-facing order mode as Delivery or Pickup.
- Enforced at least two flavours in the ice-cream builder, added selection state, counts, and safer sticky positioning.
- Converted the highest-impact storefront images to responsive-sized WebP assets, typically 30–90 KB each.
- Added canonical, Open Graph, Twitter card, robots, and local-business metadata.
- Added a Supabase-ready catalog, branch, and site-settings migration with Row Level Security.
- Added a database-backed catalog loader with a local fallback for resilience.
- Marked the legacy admin route `noindex`.

## Recommended target architecture

### Storefront

- React UI remains on the current static host.
- Supabase Data API provides public, active catalog and branch data.
- Local fallback catalog prevents a database outage from producing an empty menu.
- Cart remains client-side until an order is confirmed.

### Management

- Supabase Auth replaces the hardcoded passcode.
- An `admin` role or allow-listed user table controls write policies.
- Product images move to Supabase Storage with automatic resized variants.
- Admin CRUD covers categories, products, availability, prices, featured flags, branches, and public site settings.
- Never expose a service-role or secret key in the Vite frontend.

### Future order model

If ROMZ wants operational reporting, create `orders` and `order_items` when the customer begins the WhatsApp handoff, then let staff update `new → confirmed → preparing → ready/delivered`. WhatsApp can remain the customer conversation channel while the database becomes the operational record.

## Next phases

1. Provision Supabase, apply `supabase/migrations/001_catalog.sql`, and configure `.env.local`.
2. Replace the local `/admin` demo with authenticated product and branch management.
3. Add dedicated `/menu/:slug` pages and prerender them for Product/Offer structured data and reliable social previews.
4. Finish converting or removing the remaining large, duplicate, and unused assets.
5. Split `App.tsx` into route modules and remove stale Dreamland/orphan code.
6. Add order records, inventory/availability, and analytics only after defining the staff workflow.

## Metrics to track after launch

- Menu-view to add-to-cart rate.
- Cart-open to WhatsApp handoff rate.
- Median time from landing to first add.
- Product image transfer size and Largest Contentful Paint on a mid-range Android phone.
- Search impressions for “ice cream Bamenda,” “gelato Bamenda,” and product/category queries.
- Orders by branch, order mode, product, and hour once server-side order recording exists.
