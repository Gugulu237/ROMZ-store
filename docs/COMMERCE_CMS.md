# ROMZ commerce CMS plan

The storefront now has the database foundation for editable ecommerce content.

Run these Supabase migrations in order:

1. `supabase/migrations/001_catalog.sql`
2. `supabase/migrations/002_commerce_cms.sql`

The second migration adds:

- editable category images and SEO fields;
- product SKU, stock, compare-at price, SEO metadata, and flexible JSON metadata;
- product variants for sizes, flavour choices, add-ons, or other option groups;
- custom pages and page sections for owner-created landing pages;
- `admin_users` plus admin-only write policies.

To create the first admin:

1. Create a user in Supabase Auth.
2. Copy that user's UUID.
3. Insert it into `public.admin_users` with role `owner`.

Example:

```sql
insert into public.admin_users (user_id, role)
values ('YOUR-SUPABASE-AUTH-USER-ID', 'owner');
```

The current `/admin` route is still a local demo screen. The next implementation phase should connect it to Supabase Auth and build CRUD screens for products, categories, pages, media, branches, orders, and settings.
