# RPCDEN verify
Next.js 15, Tailwind v4, Framer Motion, Supabase. A voluntary "which ad did you see" step. The destination is shown before the user continues. Not a CAPTCHA.

## Setup
1. `npm install`
2. Create a Supabase project and run `supabase/migrations/001_init.sql` in the SQL editor.
3. Supabase Auth: add your admin user, then disable public sign-ups (any signed-in user has full admin rights).
4. `cp .env.example .env.local` and fill in. `SUPABASE_SERVICE_ROLE_KEY` is used only in `lib/server.ts` (API routes), never in client code.
5. `npm run dev`: `/` is the visitor flow, `/admin` the dashboard.

## Deploy (Vercel)
Import the repo, set the same env vars, deploy, then add the domain `verify.divdev.in`.

## Privacy
The Pixel loads only after consent. Stored per session: random ID, mobile/desktop, UTM values. No IP or fingerprinting. Add a privacy page before launch.

## Not done yet
shadcn/ui components, privacy page, real-device tests (FB/IG in-app browsers), production build test.
