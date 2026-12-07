# Preview: read-only demo
The existing local Node server is preserved. The Vercel API currently exposes GET /api/health and GET /api/state, returning only sample data. All mutations are disabled. No persistence is claimed.
Root: grain-prototipo/grain-prototipo. Output: public.
Run npm test before deployment. The SQL migration is drafted, NOT applied or validated against a live database. Apply only to the intended development Supabase project after review. Configure Supabase credentials in Vercel, never GitHub.
Remaining: authentication, authenticated CRUD, storage lifecycle, quota/rate limiting, account deletion, moderation, public-profile controls, two-account integration tests and production validation. Public access policies deliberately omitted. Do not promote this preview as the full MVP.
Rollback: retain main; discard preview branch or revert its commit. No database rollback is required until a migration is applied.
