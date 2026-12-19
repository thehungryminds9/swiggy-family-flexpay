import { NextResponse } from "next/server";
import { generatePkcePair, SWIGGY_MCP_BASE_URL } from "@/lib/swiggy-mcp";

export const dynamic = "force-dynamic";

export async function GET() {
  const clientId = process.env.SWIGGY_MCP_CLIENT_ID;
  const redirectUri =
    process.env.SWIGGY_MCP_REDIRECT_URI ??
    `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/api/swiggy-auth/callback`;

  if (!clientId) {
    return NextResponse.json(
      {
        error: "SWIGGY_MCP_CLIENT_ID is not configured in .env.local",
        docsUrl: "https://mcp.swiggy.com/builders/docs/",
      },
      { status: 400 }
    );
  }

  const { codeVerifier, codeChallenge, state } = generatePkcePair();

  const authUrl = new URL(`${SWIGGY_MCP_BASE_URL}/auth/authorize`);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("code_challenge", codeChallenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  authUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(authUrl.toString());
  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  };
  response.cookies.set("swiggy_pkce_verifier", codeVerifier, cookieOptions);
  response.cookies.set("swiggy_oauth_state", state, cookieOptions);
  return response;
}
