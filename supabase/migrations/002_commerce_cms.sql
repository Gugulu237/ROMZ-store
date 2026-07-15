-- ROMZ commerce CMS extension.
-- Adds admin-controlled catalog fields, variants, and editable content pages.

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role in ('owner', 'admin', 'editor')),
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  );
$$;

drop policy if exists "Admins can read admin users" on public.admin_users;
create policy "Admins can read admin users"
  on public.admin_users for select to authenticated
  using (public.is_admin() or user_id = auth.uid());

alter table public.categories
  add column if not exists image_url text,
  add column if not exists seo_title text,
  add column if not exists seo_description text;

alter table public.products
  add column if not exists sku text,
  add column if not exists compare_at_price_xaf integer check (compare_at_price_xaf is null or compare_at_price_xaf >= 0),
  add column if not exists stock_status text not null default 'in_stock' check (stock_status in ('in_stock', 'low_stock', 'out_of_stock')),
  add column if not exists inventory_count integer check (inventory_count is null or inventory_count >= 0),
  add column if not exists seo_title text,
  add column if not exists seo_description text,
  add column if not exists metadata jsonb not null default '{}'::jsonb;

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  sku text,
  price_delta_xaf integer not null default 0,
  inventory_count integer check (inventory_count is null or inventory_count >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  seo_title text,
  seo_description text,
  hero_title text,
  hero_description text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.page_sections (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  section_type text not null default 'content',
  title text,
  body text,
  image_url text,
  cta_label text,
  cta_href text,
  settings jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.product_variants enable row level security;
alter table public.pages enable row level security;
alter table public.page_sections enable row level security;

drop policy if exists "Public can read active product variants" on public.product_variants;
create policy "Public can read active product variants"
  on public.product_variants for select to anon, authenticated
  using (
    is_active = true
    and exists (
      select 1
      from public.products
      where products.id = product_variants.product_id
        and products.is_active = true
    )
  );

drop policy if exists "Public can read published pages" on public.pages;
create policy "Public can read published pages"
  on public.pages for select to anon, authenticated
  using (status = 'published');

drop policy if exists "Public can read published page sections" on public.page_sections;
create policy "Public can read published page sections"
  on public.page_sections for select to anon, authenticated
  using (
    is_active = true
    and exists (
      select 1
      from public.pages
      where pages.id = page_sections.page_id
        and pages.status = 'published'
    )
  );

drop policy if exists "Admins can manage categories" on public.categories;
create policy "Admins can manage categories"
  on public.categories for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can manage products" on public.products;
create policy "Admins can manage products"
  on public.products for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can manage product variants" on public.product_variants;
create policy "Admins can manage product variants"
  on public.product_variants for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can manage branches" on public.branches;
create policy "Admins can manage branches"
  on public.branches for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can manage settings" on public.site_settings;
create policy "Admins can manage settings"
  on public.site_settings for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can manage pages" on public.pages;
create policy "Admins can manage pages"
  on public.pages for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can manage page sections" on public.page_sections;
create policy "Admins can manage page sections"
  on public.page_sections for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.product_variants, public.pages, public.page_sections to anon, authenticated;
grant insert, update, delete on
  public.categories,
  public.products,
  public.product_variants,
  public.branches,
  public.site_settings,
  public.pages,
  public.page_sections
to authenticated;

insert into public.pages
  (slug, title, seo_title, seo_description, hero_title, hero_description, status, sort_order)
values
  (
    'catering',
    'Catering',
    'ROMZ Catering | Ice Cream & Fast Food Events in Bamenda',
    'Create a custom ROMZ catering page for parties, school events, office treats, and celebrations.',
    'ROMZ for your next event.',
    'Build an event page with editable sections, images, and calls to action.',
    'draft',
    10
  )
on conflict (slug) do nothing;
