// TCG Prices Data keys (DECISIONS.md "TCG Prices Data"). A key is an EdDSA JWT that RiftCompare signs after a paid
// Stripe checkout (Specifxx/TCGEmpire lib/data-api/): `use: "data-api"`, its tier and the hash of its subscription. This
// site holds no secret and no database: it checks the signature against RiftCompare's public key (the same JWKS the
// sister sign-in uses) and the subscription against RiftCompare's list of live plans. A report pass is the same kind of
// token with `use: "data-report"` and the report's id, valid 90 days.
import crypto from "node:crypto";

export const KEY_ISSUER = "https://riftcompare.com";
export const KEY_AUDIENCE = "https://tcgprices.app/data";
export const JWKS_URL = `${KEY_ISSUER}/api/sister-sign-in/jwks`;
export const ACTIVE_URL = `${KEY_ISSUER}/api/data-api/active`;
export const RIFT_API = `${KEY_ISSUER}/api/data-api`;
/** A key newer than this works before it shows in the (six-hour cached) active list. */
export const NEW_KEY_GRACE_S = 8 * 3600;

export type Tier = "analyst" | "pro";
export const DAILY_CALLS: Record<Tier, number> = { analyst: 5000, pro: 50000 };

export interface Claims {
  iss?: string;
  aud?: string | string[];
  sub?: string;
  iat?: number;
  exp?: number;
  use?: string;
  tier?: string;
  h?: string;
  report?: string;
}

const b64 = (s: string) => Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");

/** Pure: verify an EdDSA JWT against a set of public JWKs. Null when anything is off. */
export function verifyJwt(token: string, jwks: { keys: crypto.JsonWebKey[] }, now = Date.now()): Claims | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  let header: { alg?: string; kid?: string };
  let claims: Claims;
  try {
    header = JSON.parse(b64(parts[0]).toString("utf8"));
    claims = JSON.parse(b64(parts[1]).toString("utf8"));
  } catch {
    return null;
  }
  if (header.alg !== "EdDSA") return null;
  const jwk = jwks.keys.find((k) => (k as { kid?: string }).kid === header.kid) ?? jwks.keys[0];
  if (!jwk) return null;
  try {
    const pub = crypto.createPublicKey({ key: jwk, format: "jwk" });
    if (!crypto.verify(null, Buffer.from(`${parts[0]}.${parts[1]}`), pub, b64(parts[2]))) return null;
  } catch {
    return null;
  }
  if (claims.iss !== KEY_ISSUER) return null;
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!aud.includes(KEY_AUDIENCE)) return null;
  if (claims.exp != null && claims.exp * 1000 < now) return null;
  return claims;
}

/** Pure: may this data key be used, given the live-plans list (hash -> tier)? */
export function keyTier(c: Claims | null, active: Record<string, string> | null, now = Date.now()): Tier | null {
  if (!c || c.use !== "data-api" || !c.h) return null;
  const claimed: Tier | null = c.tier === "pro" ? "pro" : c.tier === "analyst" ? "analyst" : null;
  if (!claimed) return null;
  const live = active?.[c.h];
  if (live === "pro" || live === "analyst") return live;
  // Just bought: Stripe has it, the cached list may not yet. Also the fallback when the list can't be read at all.
  if (c.iat && now / 1000 - c.iat < NEW_KEY_GRACE_S) return claimed;
  if (active == null) return claimed; // RiftCompare unreachable: never lock out a paying customer for our outage
  return null;
}

// ---- Network reads, cached per instance -----------------------------------------------------------------------
let jwksCache: { at: number; v: { keys: crypto.JsonWebKey[] } } | null = null;
let activeCache: { at: number; v: Record<string, string> | null } | null = null;

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

export async function jwks(): Promise<{ keys: crypto.JsonWebKey[] }> {
  if (jwksCache && Date.now() - jwksCache.at < 24 * 3600_000) return jwksCache.v;
  const v = await getJson<{ keys: crypto.JsonWebKey[] }>(JWKS_URL);
  if (v?.keys?.length) jwksCache = { at: Date.now(), v };
  return v ?? jwksCache?.v ?? { keys: [] };
}

export async function activeKeys(): Promise<Record<string, string> | null> {
  if (activeCache && Date.now() - activeCache.at < 3600_000) return activeCache.v;
  const v = await getJson<{ keys?: Record<string, string> }>(ACTIVE_URL);
  const keys = v?.keys ?? null;
  if (keys) activeCache = { at: Date.now(), v: keys };
  return keys ?? activeCache?.v ?? null;
}

/** The key from `Authorization: Bearer …` or `?key=`. */
export function keyFrom(req: Request): string | null {
  const auth = req.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) return auth.slice(7).trim() || null;
  try {
    return new URL(req.url).searchParams.get("key");
  } catch {
    return null;
  }
}

export async function tierOf(token: string | null): Promise<{ tier: Tier | null; id: string | null }> {
  if (!token) return { tier: null, id: null };
  const c = verifyJwt(token, await jwks());
  if (!c || c.use !== "data-api") return { tier: null, id: null };
  return { tier: keyTier(c, await activeKeys()), id: c.h ?? null };
}

export async function reportPassValid(token: string | null | undefined, reportId: string): Promise<boolean> {
  if (!token) return false;
  const c = verifyJwt(token, await jwks());
  return !!c && c.use === "data-report" && c.report === reportId && c.exp != null;
}

// ---- Fair-use limits, per instance (approximate on purpose: a guard, not a meter) ------------------------------
const used = new Map<string, { day: number; n: number }>();
export function underLimit(id: string, tier: Tier, now = Date.now()): boolean {
  const day = Math.floor(now / 86_400_000);
  const u = used.get(id);
  if (!u || u.day !== day) {
    used.set(id, { day, n: 1 });
    return true;
  }
  u.n++;
  return u.n <= DAILY_CALLS[tier];
}
