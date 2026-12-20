/**
 * Verified source-of-truth research constants extracted directly from:
 * 1. Family FlexPay Research Responses — Marwadi University.xlsx (16–20 Dec 2026; n=48: 32 students, 16 parents)
 * 2. Marwadi Student Food Survey — Responses.xlsx (9–16 Dec 2026; 39 raw, 35 eligible, 31 valid spend bands)
 * 3. Family FlexPay Final Editable Business Case — Costed.pptx (Slides 01–05)
 *
 * These are descriptive convenience-sample research findings — NOT results from an executed Family FlexPay pilot.
 */

export const FLEXPAY_STUDENT_HEADLINES = [
  {
    label: "Preferred-payment shortfall in prior 3 months",
    count: 28,
    base: 32,
    note: "S06 · self-reported recall (any frequency except Never / Cannot remember)",
  },
  {
    label: "Needed additional parental money specifically for food",
    count: 28,
    base: 32,
    note: "S08 · same 28 respondents reported both during the period (not necessarily same incident)",
  },
  {
    label: "Selected a UPI + cash combination (with or without parent funds)",
    count: 15,
    base: 32,
    note: "S11 · 10/32 student UPI + cash + 5/32 parent + UPI + cash",
    highlight: true,
  },
  {
    label: "Prefer requesting parental contribution when needed",
    count: 15,
    base: 32,
    note: "S12 · strongest stated allowance structure",
  },
  {
    label: "Prefer parent paying the full order",
    count: 9,
    base: 32,
    note: "S11 · single-choice stated checkout preference",
  },
  {
    label: "Prefer student UPI + cash without parental contribution",
    count: 10,
    base: 32,
    note: "S11 · independent flexible checkout path",
  },
  {
    label: "Prefer parent + UPI + cash (3-way)",
    count: 5,
    base: 32,
    note: "S11 · requires multi-source & delivery cash partner validation",
  },
] as const;

// S14 — Multi-select (counts can exceed n=32; 4 respondents also picked 'No major concerns' alongside another concern)
export const STUDENT_CONCERNS_S14 = [
  { label: "Payment failure / refund issues", count: 20, base: 32 },
  { label: "Difficulty combining payment methods", count: 15, base: 32 },
  { label: "Cash payment unavailable", count: 6, base: 32 },
  { label: "Food-order privacy", count: 6, base: 32 },
  { label: "Complicated checkout", count: 4, base: 32 },
  { label: "No major concerns", count: 4, base: 32 },
  { label: "Excessive parental control", count: 1, base: 32 },
] as const;

// S11 — Complete single-choice breakdown (n=32)
export const STUDENT_PAYMENT_PREFS_S11 = [
  { label: "Student UPI + cash (no parent funds)", count: 10, base: 32, accent: true },
  { label: "Parent pays full order", count: 9, base: 32, accent: true },
  { label: "Parent + UPI + cash (3-way)", count: 5, base: 32, accent: true },
  { label: "Parent + student UPI", count: 3, base: 32, accent: false },
  { label: "One payment method only", count: 2, base: 32, accent: false },
  { label: "Would not use", count: 2, base: 32, accent: false },
  { label: "Parent + student cash", count: 1, base: 32, accent: false },
] as const;

export const PARENT_HEADLINES = [
  { label: "Previously transferred extra money specifically for food", count: 12, base: 16 },
  { label: "Main concern: misuse of allocated contribution", count: 6, base: 16 },
  { label: "Main concern: payment failure / refund complications", count: 5, base: 16 },
  { label: "Combined misuse + payment/refund concerns", count: 11, base: 16 },
] as const;

export const PARENT_CONTROLS_P08 = [
  { label: "Fixed monthly contribution limit", count: 6, base: 16 },
  { label: "Fixed weekly contribution limit", count: 4, base: 16 },
  { label: "Maximum contribution per order", count: 3, base: 16 },
  { label: "Approval of every individual contribution", count: 3, base: 16 },
] as const;

export const PARENT_COMFORT_P09 = [
  { label: "₹50–₹100", count: 1, base: 16 },
  { label: "₹101–₹150", count: 7, base: 16 },
  { label: "₹151–₹200", count: 5, base: 16 },
  { label: "Above ₹200", count: 3, base: 16 },
] as const;

export const PRIVACY_STUDENT_S13 = [
  { label: "Individual order amount without item details", count: 11, base: 32 },
  { label: "Complete order / transaction details", count: 8, base: 32 },
  { label: "Total spending and number of orders", count: 6, base: 32 },
  { label: "Only total amount used and remaining allowance", count: 4, base: 32 },
  { label: "Prefer not to share spending information", count: 3, base: 32 },
] as const;

export const PRIVACY_PARENT_P10 = [
  { label: "Individual order amounts without item details", count: 5, base: 16 },
  { label: "Total contribution and remaining allowance", count: 4, base: 16 },
  { label: "Total spending and number of orders", count: 4, base: 16 },
  { label: "Complete transaction details", count: 1, base: 16 },
  { label: "No spending information", count: 2, base: 16 },
] as const;

// Dataset B — Marwadi Student Food Survey (39 raw, 35 eligible consenting; 32 MU hostel, 2 PG, 1 flat)
export const CAMPUS_KEY_FINDINGS = [
  { label: "Total price incl. delivery/convenience charges matters", count: 24, base: 35 },
  { label: "Reported total food cost as too high", count: 18, base: 35 },
  { label: "Delivery / platform charges or minimum order problems", count: 12, base: 35 },
  { label: "Purchased from campus canteen 3+ times / week", count: 26, base: 35 },
  { label: "Ordered prepared food delivery in past 30 days", count: 27, base: 35 },
  { label: "Selected lower food cost as #1 improvement", count: 13, base: 35 },
  { label: "Willing to test a student food-service prototype (Yes)", count: 20, base: 35 },
  { label: "Might be willing to test a prototype (Maybe)", count: 13, base: 35 },
] as const;

export const CAMPUS_MAIN_PROBLEMS_Q20 = [
  { label: "Total cost is too high", count: 18, base: 35 },
  { label: "Delivery / platform charges or min order", count: 12, base: 35 },
  { label: "Long or unpredictable waiting time", count: 10, base: 35 },
  { label: "Limited food options nearby", count: 10, base: 35 },
  { label: "Delivery restrictions / pickup point", count: 8, base: 35 },
  { label: "Food unavailable when needed", count: 8, base: 35 },
] as const;

export const CAMPUS_TOP_IMPROVEMENTS_Q23 = [
  { label: "Lower overall food cost", count: 13, base: 35 },
  { label: "Better quality / hygiene / ingredients info", count: 8, base: 35 },
  { label: "More variety in available food", count: 6, base: 35 },
  { label: "Clearer menus, prices & portions", count: 3, base: 35 },
  { label: "Easier group ordering with friends", count: 3, base: 35 },
  { label: "Faster delivery or collection", count: 2, base: 35 },
] as const;

export const CAMPUS_DELIVERY_FREQ_Q15 = [
  { label: "Never", count: 8, base: 35 },
  { label: "1–2 orders", count: 11, base: 35 },
  { label: "3–5 orders", count: 7, base: 35 },
  { label: "6–10 orders", count: 2, base: 35 },
  { label: "11–20 orders", count: 5, base: 35 },
  { label: "More than 20 orders", count: 2, base: 35 },
] as const;

// 31 usable spend-band responses (4 selected "no delivery order / not sure")
export const CAMPUS_SPEND_BANDS_Q17 = [
  { label: "Below ₹100", count: 2, base: 31, midpointBand: false },
  { label: "₹100–₹149", count: 3, base: 31, midpointBand: false },
  { label: "₹150–₹199", count: 6, base: 31, midpointBand: false },
  { label: "₹200–₹299 (proxy midpoint ₹250)", count: 10, base: 31, midpointBand: true },
  { label: "₹300–₹499", count: 2, base: 31, midpointBand: false },
  { label: "₹500 or more", count: 8, base: 31, midpointBand: false },
] as const;

export const PILOT_STAGES = [
  {
    num: "01",
    title: "Feasibility",
    duration: "1–2 weeks",
    items: [
      "Supported payment combinations",
      "Parent authorization flow",
      "Cash / COD handling rules",
      "Settlement responsibilities",
      "Refund processing & reconciliation",
      "Payment-partner approval",
    ],
  },
  {
    num: "02",
    title: "Integration & Hardening",
    duration: "2–3 weeks",
    items: [
      "Approved payment routes only",
      "Parent contribution & approval",
      "Family spending limits",
      "Student–parent account linking",
      "Transaction status & reconciliation",
      "Unapproved splits remain simulated",
    ],
  },
  {
    num: "03",
    title: "Campus pilot",
    duration: "4 weeks",
    items: [
      "Opt-in Marwadi cohort (up to 100 students)",
      "Compare vs holdout group where feasible",
      "Validate UPI + cash & parent-supported separately",
      "Measure combined impact without double-counting",
    ],
  },
  {
    num: "04",
    title: "Scale gate",
    duration: "Post-pilot",
    items: [
      "Reliable payment & refund execution",
      "Measurable incremental orders vs holdout",
      "Acceptable net contribution after costs",
      "Demonstrated student & parent trust",
    ],
  },
] as const;

export const PILOT_BUDGET_ITEMS = [
  { label: "Team effort (internal blended day-rates)", range: "₹4.46–6.66 lakh" },
  { label: "PSP / sandbox testing allowance", range: "₹0.25–0.60 lakh" },
  { label: "Recruitment & pilot incentives", range: "₹0.10–0.25 lakh" },
  { label: "Risk & exception handling", range: "₹0.10–0.20 lakh" },
] as const;

export const PILOT_SCORECARD = [
  "Route-level adoption",
  "Incremental orders vs holdout",
  "Payment & refund success",
  "Cash reconciliation",
  "Net contribution",
  "User trust",
] as const;

export function pct(count: number, base: number): string {
  if (!base) return "0.0%";
  return `${((count / base) * 100).toFixed(1)}%`;
}
