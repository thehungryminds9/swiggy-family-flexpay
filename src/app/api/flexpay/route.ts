import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DEMO_IDS, formatTimestampLabel, makeCode } from "@/lib/demo-data";
import {
  createSupabaseAdminClient,
  isServerSupabaseConfigured,
} from "@/lib/supabase/server";

const ActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add_funds"),
    amount: z.number().int().min(10).max(50000),
  }),
  z.object({
    action: z.literal("request_funds"),
    refCode: z.string().min(3).max(40).optional(),
    amount: z.number().int().min(10).max(10000),
    requestType: z.enum(["top_up", "order_payment"]).default("top_up"),
    note: z.string().max(240).optional(),
    orderSummary: z
      .object({
        restaurantName: z.string(),
        itemSummary: z.string(),
        orderTotal: z.number().int().positive(),
      })
      .optional(),
  }),
  z.object({
    action: z.literal("resolve_request"),
    requestId: z.string(),
    refCode: z.string(),
    decision: z.enum(["approved", "declined"]),
    amount: z.number().int().positive(),
    requestType: z.enum(["top_up", "order_payment"]),
  }),
  z.object({
    action: z.literal("update_limits"),
    monthlyLimit: z.number().int().min(100).max(100000),
    weeklyLimit: z.number().int().min(50).max(50000),
    perOrderLimit: z.number().int().min(50).max(10000),
    requirePerOrderApproval: z.boolean().optional(),
    allowancePaused: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("update_privacy"),
    shareRestaurantName: z.boolean(),
    shareFoodItems: z.boolean(),
    shareFoodCategory: z.boolean(),
    shareOrderTotal: z.boolean(),
  }),
  z.object({
    action: z.literal("acknowledge_privacy"),
  }),
  z.object({
    action: z.literal("update_family_link"),
    status: z.enum(["connected", "paused"]),
  }),
  z.object({
    action: z.literal("place_order"),
    orderCode: z.string(),
    restaurantName: z.string(),
    itemSummary: z.string(),
    foodCategory: z.enum(["Vegetarian", "Non-vegetarian", "Mixed"]),
    orderTotal: z.number().int().positive(),
    paymentMode: z.enum([
      "flexpay_full",
      "flexpay_upi",
      "flexpay_cod",
      "flexpay_upi_cash",
      "upi_cash",
      "parent_pay_order",
      "personal_upi",
      "cod",
    ]),
    phaseTag: z.enum(["MVP", "Phase 2", "Phase 3", "Standard"]),
    familyAmount: z.number().int().min(0),
    studentUpiAmount: z.number().int().min(0),
    studentCashAmount: z.number().int().min(0),
    usedFreeDelivery: z.boolean().optional(),
    items: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        quantity: z.number().int().positive(),
        price: z.number().int().positive(),
      })
    ),
  }),
  z.object({
    action: z.literal("simulate_refund"),
    txCode: z.string(),
    familyAmount: z.number().int().positive(),
  }),
  z.object({
    action: z.literal("log_pilot_event"),
    eventName: z.string().max(80),
    properties: z.record(z.unknown()).optional(),
  }),
]);

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = ActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (!isServerSupabaseConfigured()) {
    return NextResponse.json({
      ok: true,
      persisted: false,
      mode: "demo-local",
    });
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({
      ok: true,
      persisted: false,
      mode: "demo-local",
    });
  }

  const familyLinkId = DEMO_IDS.familyLinkId;
  const data = parsed.data;
  const displayDate = formatTimestampLabel();

  try {
    switch (data.action) {
      case "add_funds": {
        const { data: b } = await supabase
          .from("family_budgets")
          .select("available_balance, total_contributed")
          .eq("family_link_id", familyLinkId)
          .single();
        if (!b) throw new Error("Budget not found");

        await supabase
          .from("family_budgets")
          .update({
            available_balance: b.available_balance + data.amount,
            total_contributed: b.total_contributed + data.amount,
            updated_at: new Date().toISOString(),
          })
          .eq("family_link_id", familyLinkId);

        await supabase.from("flexpay_transactions").insert({
          family_link_id: familyLinkId,
          tx_code: makeCode("ADD"),
          tx_type: "parent_contribution",
          title: "Parent contribution",
          item_summary: "Parent contribution",
          family_amount: data.amount,
          direction: "credit",
          status: "Added",
          refundable: false,
          display_date: displayDate,
        });
        break;
      }

      case "request_funds": {
        if (data.requestType === "top_up") {
          const { data: existing } = await supabase
            .from("contribution_requests")
            .select("id")
            .eq("family_link_id", familyLinkId)
            .eq("request_type", "top_up")
            .eq("status", "pending")
            .limit(1);
          if (existing && existing.length > 0) {
            return NextResponse.json(
              { error: "A pending top-up request already exists.", persisted: false },
              { status: 409 }
            );
          }
        }
        // Store exact client refCode so immediate Approve/Decline resolves the same DB row (prevents 409!)
        // Store neutral note so restaurant/item details never leak in Parent approval cards
        const finalRefCode = data.refCode ?? makeCode("REQ");
        await supabase.from("contribution_requests").insert({
          family_link_id: familyLinkId,
          ref_code: finalRefCode,
          request_type: data.requestType,
          amount: data.amount,
          note:
            data.requestType === "order_payment"
              ? "Order payment approval request"
              : "One-time food budget support",
          order_summary: data.orderSummary ?? null,
          status: "pending",
        });
        break;
      }

      case "resolve_request": {
        const { data: updatedReq } = await supabase
          .from("contribution_requests")
          .update({
            status: data.decision,
            resolved_at: new Date().toISOString(),
          })
          .eq("ref_code", data.refCode)
          .eq("status", "pending")
          .select("order_summary")
          .maybeSingle();

        if (!updatedReq) {
          return NextResponse.json(
            { error: "Request already resolved.", persisted: false },
            { status: 409 }
          );
        }

        const isApproved = data.decision === "approved";

        if (isApproved && data.requestType === "top_up") {
          const { data: b } = await supabase
            .from("family_budgets")
            .select("available_balance, total_contributed")
            .eq("family_link_id", familyLinkId)
            .single();
          if (b) {
            await supabase
              .from("family_budgets")
              .update({
                available_balance: b.available_balance + data.amount,
                total_contributed: b.total_contributed + data.amount,
                updated_at: new Date().toISOString(),
              })
              .eq("family_link_id", familyLinkId);
          }
        } else if (isApproved && data.requestType === "order_payment") {
          const { data: b } = await supabase
            .from("family_budgets")
            .select("monthly_spent, weekly_spent")
            .eq("family_link_id", familyLinkId)
            .single();
          if (b) {
            await supabase
              .from("family_budgets")
              .update({
                monthly_spent: b.monthly_spent + data.amount,
                weekly_spent: b.weekly_spent + data.amount,
                updated_at: new Date().toISOString(),
              })
              .eq("family_link_id", familyLinkId);
          }
        }

        const orderSummary = updatedReq.order_summary as
          | { restaurantName?: string; itemSummary?: string; orderTotal?: number }
          | null;

        await supabase.from("flexpay_transactions").insert({
          family_link_id: familyLinkId,
          tx_code: data.refCode,
          tx_type: !isApproved
            ? "request_declined"
            : data.requestType === "order_payment"
              ? "parent_paid_order"
              : "request_approved",
          title: !isApproved
            ? "Request declined"
            : data.requestType === "order_payment"
              ? "Parent-paid order"
              : "Approved contribution",
          restaurant_name: orderSummary?.restaurantName ?? null,
          item_summary:
            orderSummary?.itemSummary ??
            (!isApproved
              ? "Contribution request declined"
              : "One-time food budget support"),
          order_total: orderSummary?.orderTotal ?? null,
          family_amount: data.amount,
          direction: !isApproved
            ? "neutral"
            : data.requestType === "order_payment"
              ? "debit"
              : "credit",
          status: !isApproved
            ? "Declined"
            : data.requestType === "order_payment"
              ? "Completed"
              : "Added",
          refundable: isApproved && data.requestType === "order_payment",
          display_date: displayDate,
        });
        break;
      }

      case "update_limits": {
        await supabase
          .from("family_budgets")
          .update({
            monthly_limit: data.monthlyLimit,
            weekly_limit: data.weeklyLimit,
            per_order_limit: data.perOrderLimit,
            ...(typeof data.requirePerOrderApproval === "boolean"
              ? { require_per_order_approval: data.requirePerOrderApproval }
              : {}),
            ...(typeof data.allowancePaused === "boolean"
              ? { allowance_paused: data.allowancePaused }
              : {}),
            updated_at: new Date().toISOString(),
          })
          .eq("family_link_id", familyLinkId);
        break;
      }

      case "update_privacy": {
        await supabase
          .from("privacy_settings")
          .update({
            share_restaurant_name: data.shareRestaurantName,
            share_food_items: data.shareFoodItems,
            share_food_category: data.shareFoodCategory,
            share_order_total: data.shareOrderTotal,
            parent_acknowledged: false,
            updated_by_student_at: new Date().toISOString(),
          })
          .eq("family_link_id", familyLinkId);
        break;
      }

      case "acknowledge_privacy": {
        await supabase
          .from("privacy_settings")
          .update({
            parent_acknowledged: true,
            parent_acknowledged_at: new Date().toISOString(),
          })
          .eq("family_link_id", familyLinkId);
        break;
      }

      case "update_family_link": {
        await supabase
          .from("family_links")
          .update({
            status: data.status,
            paused_at: data.status === "paused" ? new Date().toISOString() : null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", familyLinkId);
        break;
      }

      case "place_order": {
        const { data: b } = await supabase
          .from("family_budgets")
          .select("*")
          .eq("family_link_id", familyLinkId)
          .single();
        if (!b) throw new Error("Budget not found");

        if (data.familyAmount > 0) {
          const weeklyLeft = Math.max(0, b.weekly_limit - b.weekly_spent);
          const monthlyLeft = Math.max(0, b.monthly_limit - b.monthly_spent);
          if (b.allowance_paused) {
            return NextResponse.json(
              {
                error: "Family allowance is paused. Choose Personal UPI, Cash, or UPI + Cash.",
                persisted: false,
              },
              { status: 400 }
            );
          }
          if (
            data.familyAmount > b.available_balance ||
            data.familyAmount > b.per_order_limit ||
            data.familyAmount > weeklyLeft ||
            data.familyAmount > monthlyLeft
          ) {
            return NextResponse.json(
              {
                error:
                  "Selected family contribution exceeds your remaining balance or spending limit.",
                persisted: false,
              },
              { status: 400 }
            );
          }
          const nextBalance = Math.max(0, b.available_balance - data.familyAmount);
          await supabase
            .from("family_budgets")
            .update({
              available_balance: nextBalance,
              monthly_spent: b.monthly_spent + data.familyAmount,
              weekly_spent: b.weekly_spent + data.familyAmount,
              updated_at: new Date().toISOString(),
            })
            .eq("family_link_id", familyLinkId);
        }

        const { data: orderRow } = await supabase
          .from("flexpay_orders")
          .insert({
            family_link_id: familyLinkId,
            order_code: data.orderCode,
            restaurant_name: data.restaurantName,
            items: data.items,
            food_category: data.foodCategory,
            order_total: data.orderTotal,
            payment_mode: data.paymentMode,
            phase_tag: data.phaseTag,
            status: "completed",
            cash_due_to_rider: data.studentCashAmount,
            is_simulated: true,
          })
          .select("id")
          .single();

        if (orderRow) {
          const legs: {
            order_id: string;
            leg_type: string;
            amount: number;
            status: string;
          }[] = [];
          if (data.familyAmount > 0) {
            legs.push({
              order_id: orderRow.id,
              leg_type: "parent_contribution",
              amount: data.familyAmount,
              status: "settled",
            });
          }
          if (data.studentUpiAmount > 0) {
            legs.push({
              order_id: orderRow.id,
              leg_type: "student_upi",
              amount: data.studentUpiAmount,
              status: "settled",
            });
          }
          if (data.studentCashAmount > 0) {
            legs.push({
              order_id: orderRow.id,
              leg_type: "student_cash",
              amount: data.studentCashAmount,
              status: "cash_on_delivery",
            });
          }

          if (legs.length > 0) {
            await supabase.from("flexpay_order_payments").insert(legs);
          }
        }

        await supabase.from("flexpay_transactions").insert({
          family_link_id: familyLinkId,
          tx_code: data.orderCode,
          tx_type: "food_order",
          title: "Food order",
          restaurant_name: data.restaurantName,
          item_summary: data.itemSummary,
          food_category: data.foodCategory,
          order_total: data.orderTotal,
          family_amount: data.familyAmount,
          student_upi_amount: data.studentUpiAmount,
          student_cash_amount: data.studentCashAmount,
          direction: "debit",
          status: "Completed",
          refundable: data.familyAmount > 0,
          display_date: displayDate,
          order_id: orderRow?.id ?? null,
        });

        // Persist FlexStreak reward progression
        const { data: streakRow } = await supabase
          .from("family_streaks")
          .select("*")
          .eq("family_link_id", familyLinkId)
          .maybeSingle();

        const curOrders = streakRow?.current_orders ?? 2;
        const curCredits = streakRow?.free_delivery_credits ?? 0;
        const curSaved = streakRow?.total_delivery_saved ?? 40;
        const curBonus = Boolean(streakRow?.bonus_unlocked);

        const consumed = data.usedFreeDelivery && curCredits > 0 ? 1 : 0;
        const nextOrders = curOrders + 1;
        const earned = nextOrders % 3 === 0 ? 1 : 0;
        const newlyBonus = !curBonus && nextOrders >= 5;

        await supabase.from("family_streaks").upsert(
          {
            family_link_id: familyLinkId,
            current_orders: nextOrders,
            free_delivery_credits: Math.max(0, curCredits - consumed + earned),
            total_delivery_saved: curSaved + (consumed ? 40 : 0),
            bonus_unlocked: curBonus || newlyBonus,
            last_reward_label: newlyBonus
              ? "₹50 Streak Bonus credited to FlexPay balance"
              : earned
                ? "Free Delivery unlocked on your next order"
                : streakRow?.last_reward_label ?? null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "family_link_id" }
        );

        if (newlyBonus) {
          const { data: bLatest } = await supabase
            .from("family_budgets")
            .select("available_balance")
            .eq("family_link_id", familyLinkId)
            .single();
          if (bLatest) {
            await supabase
              .from("family_budgets")
              .update({
                available_balance: bLatest.available_balance + 50,
                updated_at: new Date().toISOString(),
              })
              .eq("family_link_id", familyLinkId);
          }
        }

        await supabase.from("pilot_events").insert({
          family_link_id: familyLinkId,
          event_name: "demo_order_completed",
          properties: {
            paymentMode: data.paymentMode,
            phaseTag: data.phaseTag,
            orderTotal: data.orderTotal,
            familyAmount: data.familyAmount,
            studentUpiAmount: data.studentUpiAmount,
            studentCashAmount: data.studentCashAmount,
            usedFreeDelivery: Boolean(consumed),
            streakOrderCount: nextOrders,
            unlockedFreeDelivery: Boolean(earned),
          },
        });
        break;
      }

      case "simulate_refund": {
        const { data: b } = await supabase
          .from("family_budgets")
          .select("available_balance, monthly_spent, weekly_spent")
          .eq("family_link_id", familyLinkId)
          .single();

        if (b) {
          await supabase
            .from("family_budgets")
            .update({
              available_balance: b.available_balance + data.familyAmount,
              monthly_spent: Math.max(0, b.monthly_spent - data.familyAmount),
              weekly_spent: Math.max(0, b.weekly_spent - data.familyAmount),
              updated_at: new Date().toISOString(),
            })
            .eq("family_link_id", familyLinkId);
        }

        await supabase
          .from("flexpay_transactions")
          .update({ status: "Refunded", refundable: false })
          .eq("tx_code", data.txCode);
        break;
      }

      case "log_pilot_event": {
        await supabase.from("pilot_events").insert({
          family_link_id: familyLinkId,
          event_name: data.eventName,
          properties: data.properties ?? {},
        });
        break;
      }
    }

    return NextResponse.json({ ok: true, persisted: true, mode: "supabase" });
  } catch (err) {
    console.error("FlexPay mutation failed:", err);
    return NextResponse.json(
      { error: "Database operation failed", persisted: false },
      { status: 500 }
    );
  }
}
