-- =============================================================================
-- Swiggy Family FlexPay — Demo Seed Data
-- Matches the MagicPath prototype & PDF product walkthrough
-- =============================================================================

insert into public.profiles (id, role, full_name, initials, email, campus, verified_swiggy)
values
  ('11111111-1111-4111-8111-111111111111', 'student', 'Aanya Mehta', 'AM', 'aanya.mehta@campus.demo', 'Marwadi University', true),
  ('22222222-2222-4222-8222-222222222222', 'parent', 'Rahul Mehta', 'RM', 'rahul.mehta@family.demo', 'Ahmedabad', true)
on conflict (id) do nothing;

insert into public.family_links (id, parent_id, student_id, status, accepted_at)
values
  ('33333333-3333-4333-8333-333333333333', '22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111', 'connected', now() - interval '14 days')
on conflict (id) do nothing;

insert into public.family_budgets (
  id, family_link_id, available_balance, monthly_limit, weekly_limit,
  per_order_limit, monthly_spent, weekly_spent, total_contributed,
  require_per_order_approval, allowance_paused
)
values (
  '44444444-4444-4444-8444-444444444444',
  '33333333-3333-4333-8333-333333333333',
  1200, 2000, 500, 350, 800, 210, 2000, false, false
)
on conflict (family_link_id) do nothing;

insert into public.privacy_settings (
  id, family_link_id, share_restaurant_name, share_food_items,
  share_food_category, share_order_total, parent_acknowledged, parent_acknowledged_at
)
values (
  '55555555-5555-4555-8555-555555555555',
  '33333333-3333-4333-8333-333333333333',
  false, false, false, false, true, now() - interval '14 days'
)
on conflict (family_link_id) do nothing;

insert into public.flexpay_transactions (
  family_link_id, tx_code, tx_type, title, restaurant_name, item_summary,
  food_category, order_total, family_amount, student_upi_amount,
  student_cash_amount, direction, status, refundable, display_date, created_at
)
values
  (
    '33333333-3333-4333-8333-333333333333', 'FLEX-2408', 'food_order',
    'Food order', 'Campus Bowl Co.', 'Paneer Tikka Rice Bowl',
    'Vegetarian', 350, 250, 100, 0, 'debit', 'Completed', true,
    'Today, 12:42 PM', now() - interval '4 hours'
  ),
  (
    '33333333-3333-4333-8333-333333333333', 'ADD-1182', 'parent_contribution',
    'Parent contribution', null, 'Parent contribution',
    null, null, 500, 0, 0, 'credit', 'Added', false,
    'Yesterday, 7:15 PM', now() - interval '1 day'
  ),
  (
    '33333333-3333-4333-8333-333333333333', 'FLEX-2371', 'food_order',
    'Food order', 'Roll House', 'Paneer Kathi Roll',
    'Vegetarian', 240, 180, 60, 0, 'debit', 'Completed', true,
    '16 Dec, 8:10 PM', now() - interval '3 days'
  )
on conflict (tx_code) do nothing;

insert into public.family_streaks (
  id, family_link_id, current_orders, free_delivery_credits,
  total_delivery_saved, bonus_unlocked, last_reward_label
)
values (
  '66666666-6666-4666-8666-666666666666',
  '33333333-3333-4333-8333-333333333333',
  2, 0, 40, false, null
)
on conflict (family_link_id) do nothing;
