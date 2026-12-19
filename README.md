# Swiggy Family FlexPay — Next.js + Supabase + Swiggy MCP Web App

> **Your family supports. You decide how to pay the rest.**

A full-stack, responsive Progressive Web App (Laptop, Tablet, Android & iOS) converted from the MagicPath prototype and aligned with the **Swiggy Family FlexPay Refined Product & Business Case**.

---

## Features Built

- **Two-Sided Student / Parent Experience** (`Student` | `Parent` live switcher):
  - **Overview**: Student orange hero balance card, weekly/monthly budget progress, top-up request banner; Parent 4 KPI cards, pending review card (approve/decline live), quick funding (`₹250` / `₹500` / `₹1,000` / custom), editable monthly/weekly/per-order caps, per-order approval toggle, and allowance pause/resume toggle.
  - **Order food (Simulated Checkout)**: Multi-restaurant campus menu picker (starts with **Paneer Tikka Rice Bowl ₹350**), live cart, **Quick Split Demos** (`Parent ₹150 + UPI ₹100 + Cash ₹100`, `Parent ₹200 + UPI ₹150`, `Parent ₹200 + Cash ₹150`), all 7 payment modes with phase badges (`MVP`, `Phase 2`, `Phase 3`), interactive split sliders, live unpaid balance indicator (`₹0`), confirmation receipt showing cash due to delivery partner, and payment-failure simulation.
  - **Transactions**: Student & privacy-filtered Parent ledger with per-leg badges (`Parent` / `UPI` / `Cash`) and simulated refund flow.
  - **Family link**: Consenting account status, pause/resume link, and parent acknowledgement workflow for student privacy changes.
  - **Privacy & access**: 4 student-controlled toggles (`Restaurant name`, `Food item details`, `Food category`, `Total order value`) with live parent-view preview and read-only parent mode.
  - **Pilot insights & Business Case**: Direct research + Marwadi survey (`24/32`, `18/32`, `13/32`), interactive **Incremental GOV & Unit Economics Calculator**, competition positioning table, 4-week campus pilot plan, and **Swiggy Food MCP integration status**.
- **Supabase Database Ready**:
  - Complete SQL schema & RLS policies in [`supabase/migrations/001_family_flexpay.sql`](supabase/migrations/001_family_flexpay.sql)
  - Demo seed data in [`supabase/seed.sql`](supabase/seed.sql)
  - Graceful fallback to persistent browser demo mode whenever Supabase environment variables are not configured.
- **Swiggy Food MCP Ready**:
  - JSON-RPC 2.0 client in [`src/lib/swiggy-mcp.ts`](src/lib/swiggy-mcp.ts) supporting `get_addresses`, `search_restaurants`, `get_restaurant_menu`, `update_food_cart`, `get_food_cart`, `fetch_food_coupons`, `apply_food_coupon`, `get_payment_options`, `place_food_order`, `check_payment_status`, `confirm_order`, `get_food_orders`, and `track_food_order`.
  - OAuth 2.1 + PKCE (`S256`) routes under `/api/swiggy-auth/*`.
- **Cross-Platform PWA (Laptop, Tablet, Android & iOS)**:
  - Responsive sidebar (desktop), slide-out drawer (tablet & mobile), and sticky bottom tab bar (Android & iOS) with safe-area insets.
  - Web App Manifest (`/manifest.webmanifest`), service worker (`/sw.js`), Apple touch icon, and maskable PNG icons.

---

## Quick Start

1. **Install Node.js 20+ LTS** (if not already installed):
   ```powershell
   winget install OpenJS.NodeJS.LTS
   ```
   Restart your terminal afterwards so `node` and `npm` are on `PATH`.

2. **Install dependencies & run locally**:
   ```bash
   npm install
   npm run dev
   ```
   Open `http://localhost:3000`. The app works immediately in **Demo mode** with zero setup.

3. **Connect Supabase (optional, for cloud persistence)**:
   - Create a project at [supabase.com](https://supabase.com).
   - Run `supabase/migrations/001_family_flexpay.sql` and then `supabase/seed.sql` in the Supabase SQL Editor.
   - Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
   - Restart `npm run dev` — the sidebar pill will switch to **Supabase DB live**.

4. **Connect Swiggy Food MCP (optional)**:
   - See [Swiggy Builders Club MCP Docs](https://mcp.swiggy.com/builders/docs/).
   - Add `SWIGGY_MCP_CLIENT_ID`, `SWIGGY_MCP_REDIRECT_URI`, and a random 32+ char `SWIGGY_SESSION_SECRET` to `.env.local`.
   - Open **Pilot insights** → **Connect Swiggy MCP** to authenticate via OAuth 2.1 + PKCE.

---

## Installing on Android & iOS

- **Android (Chrome)**: Open the deployed HTTPS URL → tap menu (⋮) → **Add to Home screen / Install app**.
- **iOS (Safari)**: Open the deployed HTTPS URL → tap **Share** → **Add to Home Screen**.

---

## Disclaimer

This is an independent student competition concept prototype — **not an official Swiggy product**. All payments, balances, and split settlements are simulated. Multi-leg `Parent + UPI + Cash` settlement is presented as a Phase 3 concept subject to payment-partner, delivery-system, and RBI compliance review.
