import { NextRequest, NextResponse } from "next/server";
import { decryptToken, SWIGGY_MCP_BASE_URL, SWIGGY_MCP_FOOD_URL } from "@/lib/swiggy-mcp";
import type { SwiggyMcpStatus } from "@/types/flexpay";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const encrypted = req.cookies.get("swiggy_mcp_token")?.value;
  const token = encrypted ? decryptToken(encrypted) : null;

  const status: SwiggyMcpStatus = {
    connected: Boolean(token),
    endpoint: SWIGGY_MCP_FOOD_URL,
    configuredClientId: Boolean(process.env.SWIGGY_MCP_CLIENT_ID),
    mode: token ? "live" : "demo_fallback",
  };

  return NextResponse.json(status);
}

export async function POST(req: NextRequest) {
  const encrypted = req.cookies.get("swiggy_mcp_token")?.value;
  const token = encrypted ? decryptToken(encrypted) : null;

  if (token) {
    try {
      await fetch(`${SWIGGY_MCP_BASE_URL}/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Clear local cookie regardless
    }
  }

  const res = NextResponse.json({ ok: true, connected: false });
  res.cookies.delete("swiggy_mcp_token");
  return res;
}
