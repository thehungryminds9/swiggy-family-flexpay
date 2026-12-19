import { NextRequest, NextResponse } from "next/server";
import { encryptToken, SWIGGY_MCP_BASE_URL } from "@/lib/swiggy-mcp";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const returnedState = searchParams.get("state");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const expectedState = req.cookies.get("swiggy_oauth_state")?.value;
  const codeVerifier = req.cookies.get("swiggy_pkce_verifier")?.value;

  if (!code || !codeVerifier || !expectedState || returnedState !== expectedState) {
    return NextResponse.redirect(
      `${appUrl}/?mcp_error=invalid_oauth_callback`
    );
  }

  const redirectUri =
    process.env.SWIGGY_MCP_REDIRECT_URI ?? `${appUrl}/api/swiggy-auth/callback`;

  try {
    const tokenRes = await fetch(`${SWIGGY_MCP_BASE_URL}/auth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
        client_id: process.env.SWIGGY_MCP_CLIENT_ID ?? "",
        code_verifier: codeVerifier,
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${appUrl}/?mcp_error=token_exchange_failed`);
    }

    const tokenPayload = (await tokenRes.json()) as {
      access_token?: string;
      expires_in?: number;
    };

    if (!tokenPayload.access_token) {
      return NextResponse.redirect(`${appUrl}/?mcp_error=missing_access_token`);
    }

    const res = NextResponse.redirect(`${appUrl}/?mcp_connected=1`);
    res.cookies.set("swiggy_mcp_token", encryptToken(tokenPayload.access_token), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: tokenPayload.expires_in ?? 3600,
    });
    res.cookies.delete("swiggy_pkce_verifier");
    res.cookies.delete("swiggy_oauth_state");
    return res;
  } catch {
    return NextResponse.redirect(`${appUrl}/?mcp_error=network_error`);
  }
}
