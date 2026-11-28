# Gacvla Gamocvla

Georgian Marketplace — Buy, Sell, Exchange & Give Away.

A listings application built with Next.js, React, TypeScript, and Supabase.

## Getting started

Install dependencies with `npm install`, then run `npm run dev` and open `http://localhost:3000`.

## Supabase authentication

1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in its SQL Editor. The trigger creates each profile when Supabase Auth creates a user.
2. Copy the project's URL and publishable (or legacy anon) key into `.env.local` using the names in `.env.example`.
3. Add the same two variables to Vercel under Project Settings → Environment Variables, for Production, then redeploy.
4. In Supabase Authentication → URL Configuration, set the Site URL to `https://gacvla-gamocvla-public.vercel.app` and allow that URL as a redirect.

New accounts and password credentials are managed by Supabase Auth. Profile details are in the `public.profiles` table, protected so each user can access only their own row. Never put a Supabase service-role key in browser or `NEXT_PUBLIC_` variables.
