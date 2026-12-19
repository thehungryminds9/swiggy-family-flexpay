import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DEMO_MENU_ITEMS } from "@/lib/demo-data";
import {
  callSwiggyFoodTool,
  decryptToken,
  SWIGGY_SUPPORTED_TOOLS,
} from "@/lib/swiggy-mcp";

const McpCallSchema = z.object({
  tool: z.enum(SWIGGY_SUPPORTED_TOOLS),
  arguments: z.record(z.unknown()).optional(),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = McpCallSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Unsupported or invalid Swiggy MCP tool call" },
      { status: 400 }
    );
  }

  const encrypted = req.cookies.get("swiggy_mcp_token")?.value;
  const accessToken = encrypted ? decryptToken(encrypted) : null;

  // Demo fallback when Swiggy OAuth session is not connected
  if (!accessToken) {
    if (parsed.data.tool === "search_restaurants" || parsed.data.tool === "get_restaurant_menu") {
      return NextResponse.json({
        mode: "demo_fallback",
        message:
          "Showing curated campus menu data. Connect Swiggy MCP OAuth 2.1 to fetch live restaurants.",
        data: DEMO_MENU_ITEMS,
      });
    }

    if (parsed.data.tool === "get_payment_options") {
      return NextResponse.json({
        mode: "demo_fallback",
        data: {
          nativeSwiggyMethods: ["UPI", "SwiggyPay", "COD"],
          note: "Swiggy public MCP exposes single payment selection (UPI, Swiggy Money, or COD). Multi-source Family FlexPay splitting is simulated in this prototype.",
        },
      });
    }

    return NextResponse.json({
      mode: "demo_fallback",
      tool: parsed.data.tool,
      message: "Swiggy MCP not linked; action handled in demo simulation mode.",
    });
  }

  try {
    const result = await callSwiggyFoodTool(
      accessToken,
      parsed.data.tool,
      parsed.data.arguments ?? {}
    );
    return NextResponse.json({ mode: "live", tool: parsed.data.tool, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Swiggy MCP call failed";
    return NextResponse.json(
      {
        mode: "error",
        tool: parsed.data.tool,
        error: message,
        hint:
          parsed.data.tool === "place_food_order"
            ? "place_food_order is NOT idempotent. Call get_food_orders before retrying."
            : undefined,
      },
      { status: 502 }
    );
  }
}
