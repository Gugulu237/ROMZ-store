# Dreamland OS — Product Specification

> **Dedicated Local Port:** `http://localhost:2024/`
> The Vite dev server is hard-coded to **port 2024** with `strictPort: true`. The app must always be started on this port. If port 2024 is unavailable, the server will **fail** rather than fall back to another port.

---

## 1. What the App Is

**Dreamland OS** is a premium, mobile-first web application for **"Dreamland Bamenda"** — a 24/7 nightlife bar, lounge, and event venue located at **Mile 2, Bamenda, Cameroon**. It serves as the venue's digital front door: a marketing website, online ordering system, VIP booking engine, loyalty program, and owner dashboard — all in one single-page app.

### Core Identity
- **Brand name displayed on the site:** "Dreamland" (with "Dreamland OS" as a subtitle/system label)
- **Tagline:** "The Night is Yours. 24/7."
- **Positioning:** An upscale, always-open destination for premium whisky, craft cocktails, cigars, live music, and late-night food
- **Location:** Mile 2, Bamenda, North West Region, Cameroon
- **Currency:** XAF (Central African CFA franc) — all prices formatted as `fr-FR` locale with "XAF" suffix

### Tech Stack
| Layer | Technology |
|---|---|
| Framework | React 19 + TypeScript |
| Build tool | Vite 8 |
| Routing | React Router DOM v7 |
| State management | Zustand (2 stores: `cart`, `admin`) |
| Forms | React Hook Form |
| Styling | Tailwind CSS 3 + custom design tokens |
| Animations | Framer Motion + GSAP |
| Icons | Lucide React |
| SEO | react-helmet-async + JSON-LD schema |
| Imagery | Unsplash CDN (stable photo IDs, responsive `srcSet`) |
| Ordering channel | WhatsApp deep links (`wa.me`) |
| Typography | Google Fonts: Inter, Space Grotesk, Playfair Display, IBM Plex Mono |

---

## 2. Design System & Visual Language

### Color Palette
| Token | Hex | Usage |
|---|---|---|
| `dreamland-bg` | `#0D0D12` | Page background (near-black) |
| `dreamland-surface` | `#1A1A24` | Card/panel backgrounds |
| `dreamland-blue` | `#C6A15B` | Primary accent, buttons, CTA highlights |
| `dreamland-rose` | `#B76E79` | Error/validation color |
| `dreamland-ivory` | `#F8F4E9` | Primary text color |
| `dreamland-softblue` | `#D4AF37` | Secondary gold accent |

### Typography System
| Token | Font | Usage |
|---|---|---|
| `font-sans` | Inter | Body text |
| `font-headline` | Space Grotesk | Headings, button labels, nav items |
| `font-drama` | Playfair Display (italic) | Subtitles, pull quotes |
| `font-mono` | IBM Plex Mono | Labels, tags, metadata |

### Component Library (CSS `@layer components`)
| Class | Description |
|---|---|
| `.card` | Rounded container with border, surface background, soft shadow |
| `.chip` | Small pill-shaped tag with monospace uppercase label |
| `.btn` | Base button: rounded-full, hover scale, focus ring |
| `.btn-blue` | Primary CTA: gold background, dark text |
| `.btn-ghost` | Subtle: transparent with white/10 border |
| `.btn-outline-blue` | Gold-bordered, transparent background |

### Special Effects
- **Noise overlay:** SVG fractal-noise texture applied to the entire page via `::before` pseudo-element
- **Pulse dot:** Animated gold dot indicating "OPEN 24/7"
- **Hover scale:** Cards and buttons scale up slightly (`1.01`–`1.03`) on hover
- **Luxe easing:** Custom cubic-bezier timing function for smooth transitions
- **Glassmorphism header:** Sticky navbar with `backdrop-blur` and semi-transparent background

---

## 3. Application Architecture

### Routing Map
| Path | Page Component | Purpose |
|---|---|---|
| `/` | `Home` | Landing page / hero |
| `/bar` | `BarCellar` | Whisky, wine & cigar catalog |
| `/kitchen` | `Kitchen` | Food menu with dayparting |
| `/events` | `EventsVip` | Event listings + VIP booking form |
| `/gallery` | `Gallery` | Photo gallery (3 themed sections) |
| `/experience` | `Experience` | Brand story / atmosphere page |
| `/order` | `Order` | Online ordering flow |
| `/rewards` | `Rewards` | Loyalty program signup |
| `/contact` | `Contact` | Location, phone, Google Maps embed |
| `/admin/*` | `AdminShell` | Owner dashboard (passcode-gated) |
| `*` (catch-all) | → Redirects to `/` | 404 handling |

### Layout Wrapper (`SiteChrome`)
Every public page is wrapped in `<PageShell>` → `<SiteChrome>`:
- **Sticky header** with brand name + "Dreamland OS" subtitle
- **Desktop nav** showing first 6 links (Home, The Bar, The Kitchen, Events & VIP, Gallery, Experience) + a gold "Order" CTA button
- **Mobile hamburger menu** (full-screen overlay with all 9 nav links)
- **Main content area** (max-width 6xl, centered, padded)
- **Sticky bottom CTA bar** (animated with Framer Motion): 4 quick-action buttons (Order, VIP, Menu, Call) + cart total display + "OPEN 24/7" indicator

### State Management

#### Cart Store (`store/cart.ts`)
| Field/Method | Type | Description |
|---|---|---|
| `lines` | `CartLine[]` | Array of `{ item: MenuItem, qty: number }` |
| `note` | `string` | Free-text note for the order |
| `add(item)` | method | Add item or increment qty if already in cart |
| `dec(itemId)` | method | Decrement qty; removes at 0 |
| `remove(itemId)` | method | Remove item entirely |
| `clear()` | method | Empty the cart and note |
| `formatXaf(amount)` | utility | Formats number as `"12 000 XAF"` |
| `cartTotalXaf(lines)` | utility | Sums `priceXaf × qty` across all lines |

> **Note:** Cart is in-memory only (no persistence). Navigating between pages preserves cart state, but a page refresh clears it.

#### Admin Store (`store/admin.ts`)
| Field/Method | Type | Description |
|---|---|---|
| `authed` | `boolean` | Whether the owner is logged in |
| `login(passcode)` | method | Verifies the device passcode and starts an in-memory staff session |
| `logout()` | method | Clears auth state |
| `menu` | `AdminMenuItem[]` | Menu items with `id`, `name`, `priceXaf`, `enabled`, `tag` |
| `setMenuItem(id, patch)` | method | Partial update to a menu item |
| `events` | `AdminEvent[]` | Event entries with `id`, `dateISO`, `title`, `note`, `featured` |
| `upsertEvent(e)` | method | Add or update event by ID |
| `removeEvent(id)` | method | Delete event by ID |
| `vipInbox` | `VipRequest[]` | VIP booking requests with status tracking |
| `addVip(v)` | method | Push new VIP request to inbox |
| `setVipStatus(id, status)` | method | Update status: `'new'` → `'confirmed'` → `'closed'` |

> **Persistence:** Admin store uses Zustand's `persist` middleware, saving to `localStorage` under key `"highlife-admin"`. Auth state, menu, events, and VIP inbox survive page refreshes.

---

## 4. Page-by-Page Specification

---

### 4.1 Home Page (`/`)

**SEO Title:** "Dreamland Bamenda | 24/7 Nightlife, Dance Floor & Premium Bar | Mile 2"

**Hero Section:**
- Full-bleed background image (whisky pour, from Unsplash with responsive `srcSet`)
- Gradient overlay (bottom-heavy, dark)
- Radial accent glows (gold + rose gold)
- Pulsing "OPEN 24/7" chip
- Main headline: **"Dreamland Bamenda – The Night is Yours. 24/7."**
- Italic subtitle: *"Where Time Stops and the Music Plays"*
- Body text describing the atmosphere
- **4 CTA Buttons:**
  - **"Order Drinks"** (`btn-blue`) → links to `/order`
  - **"Book VIP"** (`btn-outline-blue`) → links to `/events`
  - **"View Menu"** (`btn-ghost`) → links to `/kitchen`
  - **"Call Now"** (`btn-ghost`) → links to `/contact`

**Info Cards Section:**
3 clickable cards in a responsive grid:
| Card | Value | Links to |
|---|---|---|
| Location | Mile 2, Bamenda | `/contact` |
| Hours | 24/7 Every Day | `/experience` |
| Signature | Whisky • Cigars • Cocktails | `/bar` |

Each card has a hover scale effect and an "Explore →" link.

**JSON-LD:** Structured data for `BarOrPub` local business schema (name, address, opening hours, telephone).

---

### 4.2 The Cellar / Bar Page (`/bar`)

**SEO Title:** "Premium Whisky, Wine & Cigars at Dreamland Bamenda | Mile 2"

**Hero Image:** Backlit bar bottles (Unsplash, responsive)

**Spirit Cards:** 3-column grid of `SpiritCard` components:

| Category | Items |
|---|---|
| **Scotch Masters** | Single Malt 12yr, 18yr, 21yr — each with tasting notes |
| **Bourbon Classics** | Small Batch (Staff Pick badge), Single Barrel, High Rye |
| **Japanese Rare Finds** | Hibiki Harmony, Yamazaki (Limited badge), Nikka From The Barrel |

Each item shows:
- Name
- Tasting notes (e.g., "vanilla • oak • smoke")
- Pricing tier label ("per shot / bottle" or "limited")
- Optional badge (e.g., "Staff Pick", "Limited")

> **Note:** This page is display-only — no add-to-cart functionality. Prices are shown as labels, not numeric.

---

### 4.3 The Kitchen Page (`/kitchen`)

**SEO Title:** "The Kitchen"

**Daypart System:**
The menu dynamically determines the current day-part based on the user's clock:
| Time Range | Daypart Label |
|---|---|
| 6 AM – 11 AM | Breakfast |
| 11 AM – 6 PM | Lunch |
| 6 PM – 6 AM | Dinner + Late Night |

If the daypart is "Breakfast," an extra Breakfast section is prepended.

**Menu Sections:**

| Section | Items | Prices (XAF) |
|---|---|---|
| **Breakfast** (conditional) | Gold Omelette, Continental Set, Espresso/Coffee | 4,500 / 6,000 / 2,500 |
| **For the Table** | Mixed Grill Platter ⭐, Seafood Tower, Spicy Wings & Dips | 18,000 / 32,000 / 9,000 |
| **The Grill** | Charcoal Steak 🍳, Lamb Chops, Grilled Fish | 22,000 / 24,000 / 16,000 |
| **Late Night Bites** | Mini Sliders, Truffle Fries, Street Kebabs | 7,000 / 5,000 / 6,000 |

**Each item card:**
- Name + price in gold
- Badge (Best Seller / Chef's Special / Limited Time / Signature)
- **"Add →" button** — clicking adds the item to the global cart
- Hover scale animation

**Hero image** with gradient overlay and active daypart chip.

---

### 4.4 Events & VIP Page (`/events`)

**SEO Title:** "Events & VIP"

**Left Panel — Event Listings:**
- Hero image (crowd lights)
- "This month" heading
- 3 hardcoded events listed as cards:
  - Fri: Afrobeats Night (DJ set • premium bar)
  - Sat: Live Band & Whisky Tasting (limited seats)
  - Sun: Soulful Sundays (RnB lounge • mellow energy)

**Right Panel — VIP Bottle Service Booking Form:**

| Field | Type | Required | Details |
|---|---|---|---|
| Full name | text input | ✅ | Validated |
| Phone | text input | ✅ | E.164 format expected |
| Date | date picker | ✅ | |
| Event | select dropdown | No | Pre-filled with the 3 events |
| Table location | select dropdown | No | "Dance Floor View" or "VIP Lounge" |
| Choose your bottle | select dropdown | No | Johnnie Walker Blue, Macallan 18, Moët, Veuve Clicquot, Grey Goose, Cîroc |
| Extras | checkboxes | No | Mixers, Garnishes, Fruit platter, Cigar pairing |
| Notes | textarea | No | Free-text for requests |

**Submit Button:** **"Submit request on WhatsApp"** (`btn-blue`)
- Opens WhatsApp with a pre-composed message containing all booking details
- Also calls `addVip()` to push the request into the Admin VIP Inbox

**Live Preview:** Shows selected table + bottle below the form.

---

### 4.5 Gallery Page (`/gallery`)

**SEO Title:** "Gallery – Dreamland Bamenda Nightlife & Atmosphere"

Three themed `GallerySection` blocks, each with a title, subtitle, and 3-image grid:

| Section | Images |
|---|---|
| **Last Night** | Dancefloor, Cocktails, Amber bar |
| **The Vibe** | Backlit bottles, Cigar culture, Live music |
| **The Team** | Team energy, Bartender pouring, Cocktail detail |

Each image tile:
- Hover zoom effect (scale 1.03, 500ms transition)
- Caption below in muted text
- Lazy loaded

---

### 4.6 The Experience Page (`/experience`)

**SEO Title:** "The Dreamland Experience – Atmosphere, Vibe & Philosophy"

**Layout:** 5-column grid (2 + 3)

**Left column (col-span-2):**
- Cigar smoke image with "Third Place" chip
- Philosophy text: "Not home. Not work. Somewhere between…"

**Right column (col-span-3):**
- "What it feels like" heading
- Atmospheric pull quote in italic Playfair Display
- Narrative paragraph
- 3 stat cards:
  - Always open → 24/7 energy
  - Spirits → Curated whisky
  - Culture → Cigars & craft

---

### 4.7 Order Online Page (`/order`)

**SEO Title:** "Order Online"

**Order Mode Toggle:** Segmented control with two modes:
- **"Delivery / Takeaway"** (default) — shows address field
- **"I'm at the venue"** — shows table number/location field

**Left Panel — Item Selection (col-span-3):**

| Item | Price (XAF) | Badge |
|---|---|---|
| Dreamland Dawa | 4,500 | Best Seller |
| Nkwen Mule | 5,000 | Signature |
| Single Malt 12yr (shot) | 8,000 | Chef's Special |
| Premium Cigar | 9,000 | Limited Time |

Each item card has:
- **"−" button** (`btn-ghost`) — decrements qty
- **"Add" button** (`btn-blue`) — increments qty

**Order note** textarea at the bottom.

**Right Panel — Checkout Form (col-span-2):**

| Field | Type | Required | Details |
|---|---|---|---|
| Your name | text input | ✅ | |
| Phone | text input | ✅ | |
| Delivery address | text input | ✅ (delivery mode) | Quarter, street, landmark |
| Table/location | text input | No (venue mode) | "VIP corner, near DJ, table 7…" |
| Payment | select dropdown | ✅ | Cash on Delivery, Pay at Venue, Mobile Money |

**Cart total** displayed at the top of checkout panel in gold.

**Two action buttons:**
- **"Send order on WhatsApp"** (`btn-blue`) — disabled until form is valid AND cart has items. Opens WhatsApp with full order summary.
- **"Clear cart"** (`btn-ghost`) — empties the cart

---

### 4.8 Rewards Page (`/rewards`)

**SEO Title:** "Dreamland Rewards – Earn Points on Every Visit"

**Left Panel — Signup Form (col-span-3):**

| Field | Type | Required |
|---|---|---|
| Full name | text input | ✅ |
| Phone | text input | ✅ |
| Birthday | date picker | No |

**Button:** **"Create membership (WhatsApp)"** — disabled until valid. On submit:
1. Generates a member ID in format `DL-XX-YYYY` (initials + last 4 phone digits)
2. Opens WhatsApp with signup details
3. Displays the member card on screen

**Live preview** of name below the form.

**Right Panel — Points Rules (col-span-2):**

**Earn:**
| Action | Points |
|---|---|
| Spend 5,000 XAF | 10 points |
| Birthday month visit | 50 bonus |
| Leave Google Review | 20 points |
| Refer a friend | 30 points |

**Redeem:**
| Points | Reward |
|---|---|
| 100 points | Free house drink |
| 250 points | 10% off next bill |
| 500 points | VIP upgrade (availability) |

**Member Card:** Appears after form submission with member ID and "Screenshot this card" instruction.

---

### 4.9 Contact Page (`/contact`)

**SEO Title:** "Contact"

**Left Panel — Contact Info (col-span-2):**
| Field | Value |
|---|---|
| Address | Mile 2, Bamenda |
| Phone | +237 6XX XXX XXX (clickable `tel:` link, displayed in gold) |
| Hours | Open 24 hours — every day |

**Button:** **"Get Directions"** (`btn-blue`) — opens Google Maps search for "Mile 2 Bamenda Dreamland"

**Right Panel — Map (col-span-3):**
- Embedded Google Maps iframe (420px tall)
- Queries "Mile 2 Bamenda Dreamland"

---

### 4.10 Admin Dashboard (`/admin`)

**Access.** Staff choose a passcode on first use of the local workspace. Subsequent sessions require that device passcode.

**Login Panel:**
- Single "Passcode" field (password input)
- "Sign in" button
- First use offers passcode setup for the current device.
- Error display on invalid passcode

**After Login — Tabbed Dashboard:**

4 tabs displayed as rounded pill buttons, with the active tab highlighted in gold:

#### Tab 1: Menu Manager
- Lists all menu items (seeded: Dreamland Dawa, Nkwen Mule, Single Malt 12yr, Premium Cigar)
- Each item shows:
  - Name + tag
  - **Price input** (number field) — editable in real-time
  - **Enable/Disable toggle** button — gold when enabled, ghost when disabled
- Changes persist in `localStorage`

#### Tab 2: Event Manager
- **Event list** with title, note, date, and "Remove" button per event
- **"Add event" form** on the right:
  - Date (date picker)
  - Title (text input)
  - Note (text input)
  - "Add" button
- Events are auto-seeded with 3 entries (today, tomorrow, day after)

#### Tab 3: VIP Inbox
- Displays all VIP booking requests submitted through the `/events` VIP form
- Each request shows: Guest name, bottle, date, table, event, status
- **Three action buttons per request:**
  - **"WhatsApp"** — opens WhatsApp to confirm with guest
  - **"Confirm"** — sets status to `'confirmed'`
  - **"Close"** — sets status to `'closed'`
- Empty state: "No VIP requests yet."

#### Tab 4: Analytics
- **6 placeholder cards** in a 3-column grid:
  - Sales by hour (peak hours heatmap)
  - Top selling drinks (ranked list)
  - VIP revenue (trendline)
  - Loyalty signups (daily signups)
  - Inventory alerts (low stock)
  - Popular this week (up/down delta)
- All display placeholder text and empty chart containers — **not yet implemented**

**Logout button** in the tab bar area.

---

## 5. Sticky Bottom CTA Bar (Global)

Present on all public pages. Animated in with Framer Motion (slides up, fades in).

| Element | Description |
|---|---|
| "OPEN 24/7" | Pulsing golddot + monospace label (hidden on mobile) |
| **"Order"** button | `btn-blue`, links to `/order` |
| **"VIP"** button | `btn-outline-blue`, links to `/events` |
| **"Menu"** button | `btn-ghost`, toggles between `/kitchen` and `/bar` depending on current page |
| **"Call"** button | `btn-ghost`, links to `/contact` |
| **Cart total** | Formatted XAF amount (hidden on mobile) |
| **Phone label** | "Call: +237 6XX XXX XXX" (hidden on mobile) |

---

## 6. WhatsApp Integration

All form submissions (Orders, VIP Bookings, Rewards Signups) generate a pre-formatted plaintext message and open a `wa.me` deep link in a new tab.

**Target phone:** `2376XXXXXXXX` (placeholder — needs to be replaced with the real business number)

**Message format varies by flow:**
- **Order:** Header, name, phone, address/table, payment method, itemized list with quantities and prices, total, order note
- **VIP:** Header, name, phone, date, event, table, bottle, extras, notes
- **Rewards:** Header, name, phone, birthday, generated member ID

---

## 7. Image System

All images are served from Unsplash CDN using stable photo IDs. The `unsplash.ts` utility generates URLs with responsive width, quality, and format parameters.

12 named image presets are defined (e.g., `heroWhiskyPour`, `barBacklitBottles`, `galleryDancefloor`). Each accepts a width parameter and returns a formatted CDN URL. Images use `srcSet` + `sizes` for responsive loading.

---

## 8. SEO

- **react-helmet-async** manages `<title>` and `<meta description>` per page
- **JSON-LD** structured data on the home page (schema.org `BarOrPub`)
- Semantic HTML with proper heading hierarchy
- Responsive meta viewport
- Theme color set to `#0D0D12`
- Favicon as SVG

---

## 9. Running the Application

```bash
# From the project root: c:\Dreamland\highlife-os

# Install dependencies (first time only)
npm install

# Start development server
npm run dev
# → http://localhost:2024/

# Build for production
npm run build
# Output in /dist

# Preview production build
npm run preview
```

> **Important:** The dev server is locked to port **2024** with `strictPort: true` in `vite.config.ts`. If port 2024 is in use by another process, the server will refuse to start. Kill the conflicting process before starting.

---

## 10. Known Placeholders & Future Work

| Item | Current State | Notes |
|---|---|---|
| Phone number | `+237 6XX XXX XXX` | Needs real number |
| WhatsApp target | `2376XXXXXXXX` | Needs real E164 number |
| Admin auth | Device-local passcode and in-memory staff session | Shared staff access requires server authentication |
| Analytics dashboard | 6 placeholder cards | No data or charts yet |
| Rewards tracking | Front-end only signup | No backend points ledger |
| Cart persistence | In-memory only (Zustand, no `persist`) | Lost on page refresh |
| Admin persistence | `localStorage` via Zustand persist | Works offline, no server sync |
| Gallery images | Unsplash stock photos | Replace with real venue photos |
| Prices on Bar page | Label-only ("per shot / bottle") | No numeric values |
| Payment processing | No real payment integration | Orders are dispatched via WhatsApp only |
