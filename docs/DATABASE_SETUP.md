# ROMZ database setup

The storefront can read its catalog from Supabase while retaining a local fallback if the database is temporarily unavailable.

1. Create a Supabase project.
2. Run `supabase/migrations/001_catalog.sql` in the Supabase SQL editor.
3. Copy `.env.example` to `.env.local` and add the project URL and publishable key.
4. Build and deploy the app.
5. Manage products, categories, branches, and public settings from the Supabase dashboard.

When `VITE_SITE_URL` is configured, the production build also generates an absolute `sitemap.xml` for the public routes.

The migration enables Row Level Security. Anonymous visitors can only read active public catalog data. Do not place a Supabase secret key or service-role key in any `VITE_` environment variable.

The current `/admin` area is legacy browser-local demo tooling and is not a secure production CMS. The next backend phase should replace it with Supabase Auth and authenticated write policies.
