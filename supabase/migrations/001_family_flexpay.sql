-- =============================================================================
-- Swiggy Family FlexPay — Supabase PostgreSQL Schema
-- Run in Supabase SQL Editor or via `supabase db push`
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. Profiles (Student & Parent accounts)
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  role text not null check (role in ('student', 'parent')),
  full_name text not null,
  initials text not null,
  email text unique,
  phone text,
  campus text default 'Marwadi University',
  verified_swiggy boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Family Links (two consenting account holders)
create table if not exists public.family_links (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'connected' check (status in ('pending', 'connected', 'paused', 'revoked')),
  invited_at timestamptz not null default now(),
  accepted_at timestamptz,
  paused_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (parent_id, student_id)
);

-- 3. Family Budgets & Spending Controls
create table if not exists public.family_budgets (
  id uuid primary key default gen_random_uuid(),
  family_link_id uuid not null unique references public.family_links(id) on delete cascade,
  available_balance integer not null default 1200 check (available_balance >= 0),
  monthly_limit integer not null default 2000 check (monthly_limit >= 0),
  weekly_limit integer not null default 500 check (weekly_limit >= 0),
  per_order_limit integer not null default 350 check (per_order_limit >= 0),
  monthly_spent integer not null default 800 check (monthly_spent >= 0),
  weekly_spent integer not null default 210 check (weekly_spent >= 0),
  total_contributed integer not null default 2000 check (total_contributed >= 0),
  require_per_order_approval boolean not null default false,
  allowance_paused boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 4. Student-Controlled Privacy Settings (with Parent Acknowledgement)
create table if not exists public.privacy_settings (
  id uuid primary key default gen_random_uuid(),
  family_link_id uuid not null unique references public.family_links(id) on delete cascade,
  share_restaurant_name boolean not null default false,
  share_food_items boolean not null default false,
  share_food_category boolean not null default false,
  share_order_total boolean not null default false,
  parent_acknowledged boolean not null default true,
  parent_acknowledged_at timestamptz default now(),
  updated_by_student_at timestamptz not null default now()
);

-- 5. Contribution & Payment Requests (Student -> Parent)
create table if not exists public.contribution_requests (
  id uuid primary key default gen_random_uuid(),
  family_link_id uuid not null references public.family_links(id) on delete cascade,
  ref_code text not null unique,
  request_type text not null default 'top_up' check (request_type in ('top_up', 'order_payment')),
  amount integer not null check (amount > 0),
  note text,
  order_summary jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- 6. FlexPay Orders (with multi-source split metadata)
create table if not exists public.flexpay_orders (
  id uuid primary key default gen_random_uuid(),
  family_link_id uuid not null references public.family_links(id) on delete cascade,
  order_code text not null unique,
  restaurant_name text not null,
  items jsonb not null default '[]'::jsonb,
  food_category text not null default 'Vegetarian' check (food_category in ('Vegetarian', 'Non-vegetarian', 'Mixed')),
  order_total integer not null check (order_total > 0),
  payment_mode text not null check (
    payment_mode in (
      'flexpay_full',
      'flexpay_upi',
      'flexpay_cod',
      'flexpay_upi_cash',
      'upi_cash',
      'parent_pay_order',
      'personal_upi',
      'cod'
    )
  ),
  phase_tag text not null default 'MVP' check (phase_tag in ('MVP', 'Phase 2', 'Phase 3', 'Standard')),
  status text not null default 'completed' check (status in ('pending_approval', 'pending_payment', 'completed', 'failed', 'refunded')),
  cash_due_to_rider integer not null default 0 check (cash_due_to_rider >= 0),
  swiggy_mcp_order_id text,
  swiggy_track_url text,
  is_simulated boolean not null default true,
  created_at timestamptz not null default now()
);

-- 7. Order Payment Legs (per-leg reconciliation & refund routing)
create table if not exists public.flexpay_order_payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.flexpay_orders(id) on delete cascade,
  leg_type text not null check (leg_type in ('parent_contribution', 'student_upi', 'student_cash', 'parent_direct_pay')),
  amount integer not null check (amount >= 0),
  status text not null default 'settled' check (status in ('pending', 'settled', 'cash_on_delivery', 'failed', 'refunded')),
  provider_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Unified Transactions Ledger (Student & Parent Views)
create table if not exists public.flexpay_transactions (
  id uuid primary key default gen_random_uuid(),
  family_link_id uuid not null references public.family_links(id) on delete cascade,
  tx_code text not null unique,
  tx_type text not null check (tx_type in ('food_order', 'parent_contribution', 'request_approved', 'request_declined', 'parent_paid_order', 'refund')),
  title text not null,
  restaurant_name text,
  item_summary text,
  food_category text,
  order_total integer,
  family_amount integer not null,
  student_upi_amount integer not null default 0,
  student_cash_amount integer not null default 0,
  direction text not null check (direction in ('debit', 'credit', 'neutral')),
  status text not null check (status in ('Completed', 'Added', 'Pending', 'Refunded', 'Declined')),
  refundable boolean not null default false,
  display_date text not null,
  order_id uuid references public.flexpay_orders(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 9. Pilot Measurement Events (Campus KPI telemetry)
create table if not exists public.pilot_events (
  id uuid primary key default gen_random_uuid(),
  family_link_id uuid references public.family_links(id) on delete set null,
  event_name text not null,
  properties jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Helpful indexes
create index if not exists idx_tx_family_created on public.flexpay_transactions(family_link_id, created_at desc);
create index if not exists idx_req_family_status on public.contribution_requests(family_link_id, status);
create index if not exists idx_orders_family_created on public.flexpay_orders(family_link_id, created_at desc);
create index if not exists idx_pilot_events_name on public.pilot_events(event_name, created_at desc);

-- =============================================================================
-- Row Level Security (RLS)
-- Enforce strict two-party ownership & student-controlled privacy in production
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.family_links enable row level security;
alter table public.family_budgets enable row level security;
alter table public.privacy_settings enable row level security;
alter table public.contribution_requests enable row level security;
alter table public.flexpay_orders enable row level security;
alter table public.flexpay_order_payments enable row level security;
alter table public.flexpay_transactions enable row level security;
alter table public.pilot_events enable row level security;

-- Authenticated users can view their own profile or linked family member
create policy "profiles_select_own_or_linked" on public.profiles
  for select using (
    auth_user_id = auth.uid()
    or id in (
      select fl.student_id from public.family_links fl
      join public.profiles p on p.id = fl.parent_id
      where p.auth_user_id = auth.uid()
    )
    or id in (
      select fl.parent_id from public.family_links fl
      join public.profiles p on p.id = fl.student_id
      where p.auth_user_id = auth.uid()
    )
  );

-- Family members can read their own family link
create policy "family_links_member_select" on public.family_links
  for select using (
    parent_id in (select id from public.profiles where auth_user_id = auth.uid())
    or student_id in (select id from public.profiles where auth_user_id = auth.uid())
  );

-- Only parent can update spending limits; both can read budget
create policy "budgets_member_select" on public.family_budgets
  for select using (
    family_link_id in (
      select id from public.family_links
      where parent_id in (select id from public.profiles where auth_user_id = auth.uid())
         or student_id in (select id from public.profiles where auth_user_id = auth.uid())
    )
  );

create policy "budgets_parent_update" on public.family_budgets
  for update using (
    family_link_id in (
      select id from public.family_links
      where parent_id in (select id from public.profiles where auth_user_id = auth.uid())
    )
  );

-- Student controls privacy toggles; parent can only acknowledge
create policy "privacy_member_select" on public.privacy_settings
  for select using (
    family_link_id in (
      select id from public.family_links
      where parent_id in (select id from public.profiles where auth_user_id = auth.uid())
         or student_id in (select id from public.profiles where auth_user_id = auth.uid())
    )
  );

create policy "privacy_student_update" on public.privacy_settings
  for update using (
    family_link_id in (
      select id from public.family_links
      where student_id in (select id from public.profiles where auth_user_id = auth.uid())
    )
  );

-- Transactions readable by linked student & parent (optional detail filtering happens server-side)
create policy "transactions_member_select" on public.flexpay_transactions
  for select using (
    family_link_id in (
      select id from public.family_links
      where parent_id in (select id from public.profiles where auth_user_id = auth.uid())
         or student_id in (select id from public.profiles where auth_user_id = auth.uid())
    )
  );

-- Contribution requests readable by linked members
create policy "requests_member_select" on public.contribution_requests
  for select using (
    family_link_id in (
      select id from public.family_links
      where parent_id in (select id from public.profiles where auth_user_id = auth.uid())
         or student_id in (select id from public.profiles where auth_user_id = auth.uid())
    )
  );

-- Pilot events insertable by authenticated members (anonymous analytics optional)
create policy "pilot_events_insert" on public.pilot_events
  for insert with check (true);

-- Orders & Payment Legs read access for linked family members
create policy "orders_member_select" on public.flexpay_orders
  for select using (
    family_link_id in (
      select id from public.family_links
      where parent_id in (select id from public.profiles where auth_user_id = auth.uid())
         or student_id in (select id from public.profiles where auth_user_id = auth.uid())
    )
  );

create policy "order_payments_member_select" on public.flexpay_order_payments
  for select using (
    order_id in (
      select id from public.flexpay_orders
      where family_link_id in (
        select id from public.family_links
        where parent_id in (select id from public.profiles where auth_user_id = auth.uid())
           or student_id in (select id from public.profiles where auth_user_id = auth.uid())
      )
    )
  );

-- 10. Family FlexStreak Rewards (3-order Free Delivery + 5-order bonus)
create table if not exists public.family_streaks (
  id uuid primary key default gen_random_uuid(),
  family_link_id uuid not null unique references public.family_links(id) on delete cascade,
  current_orders integer not null default 2 check (current_orders >= 0),
  free_delivery_credits integer not null default 0 check (free_delivery_credits >= 0),
  total_delivery_saved integer not null default 40 check (total_delivery_saved >= 0),
  bonus_unlocked boolean not null default false,
  last_reward_label text,
  updated_at timestamptz not null default now()
);

alter table public.family_streaks enable row level security;

create policy "streaks_member_select" on public.family_streaks
  for select using (
    family_link_id in (
      select id from public.family_links
      where parent_id in (select id from public.profiles where auth_user_id = auth.uid())
         or student_id in (select id from public.profiles where auth_user_id = auth.uid())
    )
  );
