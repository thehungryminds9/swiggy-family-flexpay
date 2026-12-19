import { NextResponse } from "next/server";
import { DEMO_IDS, INITIAL_APP_STATE } from "@/lib/demo-data";
import {
  createSupabaseAdminClient,
  isServerSupabaseConfigured,
} from "@/lib/supabase/server";
import type { AppState, ContributionRequest, TransactionRecord } from "@/types/flexpay";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isServerSupabaseConfigured()) {
    return NextResponse.json(INITIAL_APP_STATE);
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(INITIAL_APP_STATE);
  }

  try {
    const familyLinkId = DEMO_IDS.familyLinkId;

    const [linkRes, budgetRes, privacyRes, reqRes, txRes, streakRes] = await Promise.all([
      supabase
        .from("family_links")
        .select(
          "*, student:profiles!family_links_student_id_fkey(*), parent:profiles!family_links_parent_id_fkey(*)"
        )
        .eq("id", familyLinkId)
        .single(),
      supabase
        .from("family_budgets")
        .select("*")
        .eq("family_link_id", familyLinkId)
        .single(),
      supabase
        .from("privacy_settings")
        .select("*")
        .eq("family_link_id", familyLinkId)
        .single(),
      supabase
        .from("contribution_requests")
        .select("*")
        .eq("family_link_id", familyLinkId)
        .eq("status", "pending")
        .order("created_at", { ascending: false }),
      supabase
        .from("flexpay_transactions")
        .select("*")
        .eq("family_link_id", familyLinkId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("family_streaks")
        .select("*")
        .eq("family_link_id", familyLinkId)
        .maybeSingle(),
    ]);

    if (linkRes.error || budgetRes.error || privacyRes.error) {
      return NextResponse.json(INITIAL_APP_STATE);
    }

    const link = linkRes.data;
    const budget = budgetRes.data;
    const privacy = privacyRes.data;

    const pendingRequests: ContributionRequest[] = (reqRes.data ?? []).map((r) => ({
      id: r.id,
      refCode: r.ref_code,
      requestType: r.request_type,
      amount: r.amount,
      note: r.note ?? "One-time food budget support",
      status: r.status,
      createdAt: r.created_at,
      orderSummary: r.order_summary ?? undefined,
    }));

    const transactions: TransactionRecord[] = (txRes.data ?? []).map((t) => ({
      id: t.id,
      txCode: t.tx_code,
      txType: t.tx_type,
      title: t.title,
      restaurantName: t.restaurant_name,
      itemSummary: t.item_summary,
      foodCategory: t.food_category,
      orderTotal: t.order_total,
      familyAmount: t.family_amount,
      studentUpiAmount: t.student_upi_amount ?? 0,
      studentCashAmount: t.student_cash_amount ?? 0,
      direction: t.direction,
      status: t.status,
      refundable: Boolean(t.refundable),
      displayDate: t.display_date,
      createdAt: t.created_at,
    }));

    const state: AppState = {
      persistenceMode: "supabase",
      familyLink: {
        id: link.id,
        status: link.status,
        invitedAt: link.invited_at,
        acceptedAt: link.accepted_at,
        student: {
          id: link.student.id,
          role: "student",
          fullName: link.student.full_name,
          initials: link.student.initials,
          email: link.student.email ?? "",
          campus: link.student.campus ?? "Marwadi University",
          verifiedSwiggy: Boolean(link.student.verified_swiggy),
        },
        parent: {
          id: link.parent.id,
          role: "parent",
          fullName: link.parent.full_name,
          initials: link.parent.initials,
          email: link.parent.email ?? "",
          campus: link.parent.campus ?? "Ahmedabad",
          verifiedSwiggy: Boolean(link.parent.verified_swiggy),
        },
      },
      budget: {
        availableBalance: budget.available_balance,
        monthlyLimit: budget.monthly_limit,
        weeklyLimit: budget.weekly_limit,
        perOrderLimit: budget.per_order_limit,
        monthlySpent: budget.monthly_spent,
        weeklySpent: budget.weekly_spent,
        totalContributed: budget.total_contributed,
        requirePerOrderApproval: Boolean(budget.require_per_order_approval),
        allowancePaused: Boolean(budget.allowance_paused),
      },
      privacy: {
        shareRestaurantName: Boolean(privacy.share_restaurant_name),
        shareFoodItems: Boolean(privacy.share_food_items),
        shareFoodCategory: Boolean(privacy.share_food_category),
        shareOrderTotal: Boolean(privacy.share_order_total),
        parentAcknowledged: Boolean(privacy.parent_acknowledged),
        updatedByStudentAt: privacy.updated_by_student_at,
        parentAcknowledgedAt: privacy.parent_acknowledged_at,
      },
      pendingRequests,
      transactions,
      lastApprovedBanner: null,
      notificationCount: pendingRequests.length || 1,
      notifications: INITIAL_APP_STATE.notifications,
      streak: streakRes.data
        ? {
            currentOrders: streakRes.data.current_orders,
            freeDeliveryCredits: streakRes.data.free_delivery_credits,
            totalDeliverySaved: streakRes.data.total_delivery_saved,
            bonusUnlocked: Boolean(streakRes.data.bonus_unlocked),
            lastRewardLabel: streakRes.data.last_reward_label ?? null,
          }
        : INITIAL_APP_STATE.streak,
    };

    return NextResponse.json(state);
  } catch (err) {
    console.error("Failed to fetch Supabase state:", err);
    return NextResponse.json(INITIAL_APP_STATE);
  }
}
