import crypto from "crypto";

/**
 * Official Swiggy Builders Club Food MCP client (JSON-RPC 2.0 over Streamable HTTP)
 * Docs: https://mcp.swiggy.com/builders/docs/
 *
 * Canonical Food Flow:
 *   get_addresses -> search_restaurants -> get_restaurant_menu ->
 *   update_food_cart -> get_food_cart -> fetch_food_coupons ->
 *   apply_food_coupon -> get_payment_options -> place_food_order ->
 *   check_payment_status -> confirm_order -> track_food_order
 *
 * IMPORTANT: `place_food_order` is NOT idempotent. Never blindly retry on 5xx;
 * always call `get_food_orders` first to verify whether the order was created.
 */

export const SWIGGY_MCP_BASE_URL =
  process.env.SWIGGY_MCP_BASE_URL ?? "https://mcp.swiggy.com";
export const SWIGGY_MCP_FOOD_URL =
  process.env.SWIGGY_MCP_FOOD_URL ?? `${SWIGGY_MCP_BASE_URL}/food`;

export interface JsonRpcResponse<T = unknown> {
  jsonrpc: "2.0";
  id: string | number;
  result?: T;
  error?: { code: number; message: string; data?: unknown };
}

export async function callSwiggyFoodTool<T = unknown>(
  accessToken: string,
  toolName: string,
  args: Record<string, unknown> = {}
): Promise<T> {
  const res = await fetch(SWIGGY_MCP_FOOD_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: `flexpay-${Date.now()}`,
      method: "tools/call",
      params: {
        name: toolName,
        arguments: args,
      },
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Swiggy MCP HTTP ${res.status}: ${await res.text()}`);
  }

  const contentType = res.headers.get("content-type") ?? "";
  let payload: JsonRpcResponse<T>;

  if (contentType.includes("text/event-stream")) {
    const raw = await res.text();
    const dataLine = raw
      .split("\n")
      .find((line) => line.startsWith("data: "));
    if (!dataLine) {
      throw new Error("Empty SSE response from Swiggy MCP server.");
    }
    payload = JSON.parse(dataLine.slice(6)) as JsonRpcResponse<T>;
  } else {
    payload = (await res.json()) as JsonRpcResponse<T>;
  }

  if (payload.error) {
    throw new Error(
      `Swiggy MCP tool "${toolName}" error (${payload.error.code}): ${payload.error.message}`
    );
  }

  return payload.result as T;
}

/**
 * Generates OAuth 2.1 PKCE (S256) verifier + challenge pair.
 */
export function generatePkcePair(): {
  codeVerifier: string;
  codeChallenge: string;
  state: string;
} {
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");
  const state = crypto.randomBytes(16).toString("base64url");
  return { codeVerifier, codeChallenge, state };
}

/**
 * Lightweight AES-256-GCM encryption for storing the Swiggy OAuth JWT in an HttpOnly cookie.
 */
function getCookieKey(): Buffer {
  const secret =
    process.env.SWIGGY_SESSION_SECRET ??
    "dev-only-family-flexpay-change-in-production-32bytes";
  return crypto.createHash("sha256").update(secret).digest();
}

export function encryptToken(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getCookieKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]).toString("base64url");
}

export function decryptToken(encoded: string): string | null {
  try {
    const buf = Buffer.from(encoded, "base64url");
    const iv = buf.subarray(0, 12);
    const authTag = buf.subarray(12, 28);
    const ciphertext = buf.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", getCookieKey(), iv);
    decipher.setAuthTag(authTag);
    return Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return null;
  }
}

export const SWIGGY_SUPPORTED_TOOLS = [
  "get_addresses",
  "search_restaurants",
  "get_restaurant_menu",
  "search_menu",
  "update_food_cart",
  "get_food_cart",
  "flush_food_cart",
  "fetch_food_coupons",
  "apply_food_coupon",
  "get_payment_options",
  "place_food_order",
  "check_payment_status",
  "confirm_order",
  "get_food_orders",
  "track_food_order",
] as const;

export type SwiggyFoodToolName = (typeof SWIGGY_SUPPORTED_TOOLS)[number];
