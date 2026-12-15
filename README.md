# JaraGramNET

Independent digital marketplace project. JaraGramNET is not affiliated with JaraGram or any social platform.

## Requirements

- Node.js 20.9 or newer
- npm
- Supabase project for database-backed marketplace content and authentication

## Local development

1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Apply migrations with the Supabase CLI: `supabase db push`.
4. Configure Supabase Auth email verification and the allowed redirect URLs for localhost and the production domain.
5. Run `npm install`, `npm run dev`, then visit `http://localhost:3000`.

Public pages render without Supabase. The marketplace shows an explicit setup state until a database is configured; it never invents listings, sales or reviews.

## Production setup

- Deploy the Next.js application to Vercel and set the environment variables in the production project.
- Keep provider secrets server-only. Never add a Supabase service-role key to `NEXT_PUBLIC_*`.
- The migration creates a public `listing-images` bucket for non-sensitive product images. Uploads are restricted to the authenticated seller's own folder; never put credentials, identity documents or private order evidence in this bucket.
- Configure and verify email delivery, domain redirects, backups, monitoring and rate limits before opening registration.
- Do not enable payments, safeguarded funds, escrow-style handling, refunds or payouts until the provider's current API documentation and written approval for the marketplace use case are verified.
- Do not advertise a normal business bank account as escrow. A provider-independent payment interface must remain disabled until a compliant safeguarded arrangement is available.
- Create and email-verify the administrator account, then run `node scripts/promote-admin.mjs` with `INITIAL_ADMIN_EMAIL`, `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` set in a trusted server environment. Never expose the service-role key to the browser.

## Current implementation boundary

Implemented: responsive deep-wine public pages and CSS 3D hero art; marketplace, category, product and active seller-profile browsing; Supabase Auth buyer/seller registration and login; seller dashboard and moderated listing create/edit/archive flows with image validation; buyer/seller chat with contact-detail/link blocking, private photo and voice-note uploads, and moderator approval before media is delivered; seller/listing/chat-attachment admin review with atomic audit-log RPCs; blog reading; SEO metadata, robots and dynamic product/blog/seller sitemap routes; initial RLS-enabled schema; and decimal-safe NGN/commission and chat-filter unit tests.

Not operational: guest checkout and secure order tracking, payment collection/verification, safeguarded funds or escrow, order workflow, refunds/disputes, wallet accounting and withdrawals, verified reviews, email notifications, blog authoring, full admin operations, and deployment. Financial tables are not writable by browser roles, and wallet-ledger entries are append-only; these controls do not substitute for payment, escrow or payout workflows. Chat media requires `SUPABASE_SERVICE_ROLE_KEY` in the server environment and the updated database/storage migration. The CowrieLane integration remains disabled because official API details, onboarding constraints, marketplace/escrow approval and credentials have not been verified. Do not represent any of these deferred workflows as live.

## Database and production readiness

Apply files in `supabase/migrations` using the Supabase CLI, then test the RLS policies and storage rules against a configured Supabase project before production. Financial records are read-only to browser roles, ledger rows cannot be edited or deleted, and the final role-scope migration separates administrator-only access from moderator review privileges. Listing uploads are limited to five images with a 3.5 MB aggregate cap to stay within serverless request limits. Legal policies in the app are drafts and require qualified Nigerian counsel. Configure distributed rate limiting, monitoring, email delivery, backups, and provider-approved financial workflows before launch. The app has not been tested against live Supabase credentials or CowrieLane.

Financial state must only be changed by trusted server-side code after provider verification; browser clients must never receive service-role credentials. Listing commissions are calculated with integer kobo arithmetic, but are not applied to any live orders.
