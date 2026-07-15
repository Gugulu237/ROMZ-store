create extension if not exists pgcrypto;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  description text,
  price_xaf integer not null check (price_xaf >= 0),
  image_url text,
  badge text,
  is_active boolean not null default true,
  is_featured boolean not null default false,
  is_customisable boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  area text not null,
  phone_e164 text not null,
  latitude numeric(9, 6) not null,
  longitude numeric(9, 6) not null,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.branches enable row level security;
alter table public.site_settings enable row level security;

create policy "Public can read active categories"
  on public.categories for select to anon, authenticated
  using (is_active = true);

create policy "Public can read active products"
  on public.products for select to anon, authenticated
  using (is_active = true);

create policy "Public can read active branches"
  on public.branches for select to anon, authenticated
  using (is_active = true);

create policy "Public can read public settings"
  on public.site_settings for select to anon, authenticated
  using (is_public = true);

grant select on public.categories, public.products, public.branches, public.site_settings to anon, authenticated;

insert into public.categories (slug, name, sort_order) values
  ('ice-creams', 'Ice Creams', 10),
  ('gelatos', 'Gelatos', 20),
  ('quick-bites', 'Quick Bites', 30),
  ('desserts', 'Desserts & Drinks', 40)
on conflict (slug) do update set name = excluded.name, sort_order = excluded.sort_order;

insert into public.branches (slug, name, area, phone_e164, latitude, longitude, sort_order) values
  ('s-bend-mile-3', 'S-Bend Mile 3', 'Mile 3, Nkwen · Bamenda', '237650381612', 5.973282, 10.175768, 10),
  ('sonac-street', 'Sonac Street', 'Sonac Street · Bamenda', '237682299735', 5.961192, 10.153358, 20)
on conflict (slug) do update set
  name = excluded.name,
  area = excluded.area,
  phone_e164 = excluded.phone_e164,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  sort_order = excluded.sort_order;

insert into public.products
  (category_id, slug, name, description, price_xaf, image_url, badge, is_featured, is_customisable, sort_order)
values
  ((select id from public.categories where slug = 'ice-creams'), 'build-your-own-ice-cream', 'Build Your Own Ice Cream', 'Choose 2-3 flavours and up to 2 toppings.', 1500, '/optimized/products/product-ice-cream.webp', 'Custom', true, true, 10),
  ((select id from public.categories where slug = 'ice-creams'), 'ice-cream-two-scoops', 'Ice Cream Cup (2 Scoops)', 'A ready-to-enjoy ROMZ ice cream cup with two scoops and toppings.', 1500, '/optimized/products/product-ice-cream.webp', '2 Scoops', false, false, 15),
  ((select id from public.categories where slug = 'gelatos'), 'mixed-flavours-gelato-sundae', 'Mixed Flavours Gelato Sundae', 'A colourful mix of ROMZ gelato.', 2000, '/optimized/products/product-ice-cream.webp', 'Popular', true, false, 20),
  ((select id from public.categories where slug = 'quick-bites'), 'beef-burger', 'Beef Burger', 'A satisfying beef burger prepared fresh to order.', 1000, '/optimized/products/product-beef-burger.webp', null, false, false, 30),
  ((select id from public.categories where slug = 'quick-bites'), 'chicken-burger', 'Chicken Burger', 'A fresh chicken burger layered with crisp toppings and ROMZ sauce.', 1000, '/optimized/products/product-chicken-burger.webp', null, false, false, 35),
  ((select id from public.categories where slug = 'quick-bites'), 'chicken-pops-and-fries', 'Chicken Pops & Fries', 'Crispy bite-sized chicken served with golden fries.', 3000, '/optimized/products/product-chicken-pops-fries.webp', 'Best seller', true, false, 40),
  ((select id from public.categories where slug = 'quick-bites'), 'medium-crispy-chicken', 'Medium Crispy Chicken', 'Crispy seasoned chicken served with fries.', 3500, '/optimized/products/product-medium-crispy-chicken.webp', null, false, false, 50),
  ((select id from public.categories where slug = 'quick-bites'), 'potato-fries', 'Potato Fries', 'Golden ROMZ fries served hot and crispy.', 1000, '/optimized/products/product-potato-fries.webp', null, false, false, 55),
  ((select id from public.categories where slug = 'quick-bites'), 'beef-shawarma-wraps', 'Beef Shawarma Wraps', 'Warm beef shawarma wraps with fresh vegetables and creamy sauce.', 1500, '/optimized/products/product-beef-shawarma-wrap.webp', null, false, false, 60),
  ((select id from public.categories where slug = 'quick-bites'), 'chicken-shawarma-wraps', 'Chicken Shawarma Wraps', 'Warm chicken shawarma wraps prepared fresh with ROMZ flavour.', 1500, '/optimized/products/product-chicken-shawarma-wrap.webp', null, false, false, 65),
  ((select id from public.categories where slug = 'desserts'), 'milkshake', 'Milkshake', 'Cold, creamy and blended to order.', 1500, '/optimized/products/product-milkshake.webp', null, false, false, 70),
  ((select id from public.categories where slug = 'desserts'), 'milky-popcorn', 'Milky Popcorn', 'Sweet milky popcorn for snacking, sharing and movie nights.', 500, '/optimized/products/product-milky-popcorn.webp', null, false, false, 75),
  ((select id from public.categories where slug = 'desserts'), 'slush-drink', 'Slush Drink', 'A bright, icy fruit slush drink served cold.', 1000, '/optimized/products/product-slush-drink.webp', null, false, false, 80),
  ((select id from public.categories where slug = 'desserts'), 'swiss-roll-cake', 'Swiss Roll Cake', 'Soft swiss roll cake with a creamy swirl.', 1000, '/optimized/products/product-swiss-roll-cake.webp', null, false, false, 85)
on conflict (slug) do update set
  category_id = excluded.category_id,
  name = excluded.name,
  description = excluded.description,
  price_xaf = excluded.price_xaf,
  image_url = excluded.image_url,
  badge = excluded.badge,
  is_featured = excluded.is_featured,
  is_customisable = excluded.is_customisable,
  sort_order = excluded.sort_order;
