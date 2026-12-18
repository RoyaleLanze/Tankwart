// Request handling for the prices function: auth, input validation, mock mode, cache, rate limit, errors.
// All IO is injected, so the Deno tests run without network, database or API key.
import { AuthUnavailableError } from "./auth.ts";
import { mockDetail, mockList } from "./mock.ts";
import {
  callTankerkoenig,
  type Fetch,
  StationNotFoundError,
  UpstreamError,
} from "./tankerkoenig.ts";

export const RADIUS_OPTIONS_KM = [2, 5, 10, 25];
// How long an entry counts as fresh. Tankerkönig asks polling systems (home automation)
// for at most one request per 5 minutes; we use the same span for user searches.
export const CACHE_TTL_MS = 5 * 60 * 1000;
// How long expired entries are kept: over the rate limit they are served instead of a 429.
// Also bounds the table: at most global limit × retention entries (ADR 0015).
export const CACHE_RETENTION_MS = 60 * 60 * 1000;
// About 100 m; nearby requests share one cache entry.
const COORDINATE_DECIMALS = 3;
// Tankerkönig only covers Germany; this bounding box keeps the cache key space small.
export const GERMANY_BOUNDS = { minLat: 47.2, maxLat: 55.1, minLng: 5.8, maxLng: 15.1 };
// Protects the shared API key: real Tankerkönig calls per user and fixed minute (ADR 0015).
export const RATE_LIMIT_PER_MINUTE = 10;
// Real Tankerkönig calls of all users together per fixed minute, so many accounts cannot
// get the shared key blocked either. Cautious value (ADR 0015, addendum 03.12.2026).
export const GLOBAL_RATE_LIMIT_PER_MINUTE = 10;
const MINUTE_MS = 60 * 1000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type PricesRequest =
  | { action: "list"; lat: number; lng: number; radiusKm: number }
  | { action: "detail"; stationId: string };

// Returned as { error: code }; the app maps codes to German texts (ADR 0014).
export type PricesErrorCode =
  | "methodNotAllowed"
  | "unauthorized"
  | "invalidInput"
  | "outsideGermany"
  | "stationNotFound"
  | "missingApiKey"
  | "upstreamUnavailable"
  | "rateLimited"
  | "internalError";

export type CacheEntry = { payload: Record<string, unknown>; fetchedAt: Date };

export interface PriceCache {
  read(key: string): Promise<CacheEntry | null>;
  write(key: string, entry: CacheEntry): Promise<void>;
  deleteOlderThan(cutoff: Date): Promise<void>;
}

export interface RateLimiter {
  // Counts one call for the user in the given window and returns the new count.
  hit(userId: string, windowStart: Date): Promise<number>;
  // Counts one call of all users together in the given window and returns the new count.
  hitGlobal(windowStart: Date): Promise<number>;
}

class RateLimitedError extends Error {
  constructor(readonly retryAfterSeconds: number) {
    super("Rate limit exceeded");
  }
}

export type Deps = {
  // The signed-in user's id, or null without a valid user token. Throws if Auth is unreachable.
  getUserId: (req: Request) => Promise<string | null>;
  cache: PriceCache;
  rateLimiter: RateLimiter;
  fetch: Fetch;
  apiKey: string | undefined;
  mock: boolean;
  now: () => Date;
};

export function createHandler(deps: Deps): (req: Request) => Promise<Response> {
  return async (req) => {
    if (req.method !== "POST") return errorResponse(405, "methodNotAllowed");
    let userId: string | null;
    try {
      userId = await deps.getUserId(req);
    } catch (error) {
      // Fail closed, but not as 401: that would make the app sign out a user with a valid token.
      console.error(errorMessage(error));
      if (error instanceof AuthUnavailableError) return errorResponse(502, "upstreamUnavailable");
      return errorResponse(500, "internalError");
    }
    if (!userId) return errorResponse(401, "unauthorized");
    const input = parseRequest(await req.json().catch(() => null));
    if (!input) return errorResponse(400, "invalidInput");
    if (input.action === "list" && !isInGermany(input.lat, input.lng)) {
      return errorResponse(400, "outsideGermany");
    }
    if (deps.mock) return mockResponse(input, deps.now());
    if (!deps.apiKey) return errorResponse(500, "missingApiKey");
    try {
      const { payload, fetchedAt } = await loadWithCache(deps, deps.apiKey, userId, input);
      return jsonResponse(200, { ...payload, fetchedAt: fetchedAt.toISOString() });
    } catch (error) {
      if (error instanceof StationNotFoundError) return errorResponse(404, "stationNotFound");
      if (error instanceof RateLimitedError) {
        const headers = { "Retry-After": String(error.retryAfterSeconds) };
        return errorResponse(429, "rateLimited", headers);
      }
      console.error(errorMessage(error));
      if (error instanceof UpstreamError) return errorResponse(502, "upstreamUnavailable");
      return errorResponse(500, "internalError");
    }
  };
}

function parseRequest(body: unknown): PricesRequest | null {
  if (typeof body !== "object" || body === null) return null;
  const { action, lat, lng, radiusKm, stationId } = body as Record<string, unknown>;
  if (action === "list") {
    if (!isNumberInRange(lat, -90, 90) || !isNumberInRange(lng, -180, 180)) return null;
    if (typeof radiusKm !== "number" || !RADIUS_OPTIONS_KM.includes(radiusKm)) return null;
    return { action, lat, lng, radiusKm };
  }
  if (action === "detail" && typeof stationId === "string" && UUID_PATTERN.test(stationId)) {
    return { action, stationId: stationId.toLowerCase() };
  }
  return null;
}

function isNumberInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && value >= min && value <= max;
}

function isInGermany(lat: number, lng: number): boolean {
  const { minLat, maxLat, minLng, maxLng } = GERMANY_BOUNDS;
  return isNumberInRange(lat, minLat, maxLat) && isNumberInRange(lng, minLng, maxLng);
}

function mockResponse(input: PricesRequest, now: Date): Response {
  const payload =
    input.action === "list"
      ? mockList(input.lat, input.lng, input.radiusKm)
      : mockDetail(input.stationId, now);
  if (!payload) return errorResponse(404, "stationNotFound");
  return jsonResponse(200, { ...payload, fetchedAt: now.toISOString() });
}

async function loadWithCache(deps: Deps, apiKey: string, userId: string, input: PricesRequest) {
  const { key, endpoint, params } = toUpstreamRequest(input);
  const now = deps.now();
  // The cache only saves upstream calls; if it fails, prices are still served.
  const cached = await bestEffort("cache read", () => deps.cache.read(key));
  if (isYoungerThan(cached, CACHE_TTL_MS, now)) return cached;
  if (await isRateLimited(deps, userId, now)) {
    // Over the limit, an expired entry is still better than no prices (ADR 0015).
    // Cleanup only runs after successful fetches, so the age is checked here as well.
    if (isYoungerThan(cached, CACHE_RETENTION_MS, now)) return cached;
    throw new RateLimitedError(secondsUntilNextWindow(now));
  }
  const entry = {
    payload: await callTankerkoenig(deps.fetch, apiKey, endpoint, params),
    fetchedAt: now,
  };
  await bestEffort("cache write", () => deps.cache.write(key, entry));
  // Housekeeping: entries past the retention are not even served over the limit.
  const cutoff = new Date(now.getTime() - CACHE_RETENTION_MS);
  await bestEffort("cache cleanup", () => deps.cache.deleteOlderThan(cutoff));
  return entry;
}

function isYoungerThan(entry: CacheEntry | null, ageMs: number, now: Date): entry is CacheEntry {
  return entry !== null && now.getTime() - entry.fetchedAt.getTime() < ageMs;
}

// Only cache misses get here, so cache hits never count against the limits.
async function isRateLimited(deps: Deps, userId: string, now: Date): Promise<boolean> {
  const windowStart = new Date(Math.floor(now.getTime() / MINUTE_MS) * MINUTE_MS);
  // Fail-open like the cache: a broken counter must not block prices (ADR 0015).
  const count = await bestEffort("rate limit", () => deps.rateLimiter.hit(userId, windowStart));
  if (isOver(count, RATE_LIMIT_PER_MINUTE)) return true;
  // Counted only after the user's own check, so one user over their limit cannot use up
  // the budget of all others.
  const total = await bestEffort("global rate limit", () =>
    deps.rateLimiter.hitGlobal(windowStart),
  );
  return isOver(total, GLOBAL_RATE_LIMIT_PER_MINUTE);
}

// A failed count (null) is never over the limit: fail-open.
function isOver(count: number | null, limit: number): boolean {
  return count !== null && count > limit;
}

// Value of the Retry-After header: whole seconds until the next window, at least 1.
function secondsUntilNextWindow(now: Date): number {
  const msLeft = MINUTE_MS - (now.getTime() % MINUTE_MS);
  return Math.max(1, Math.ceil(msLeft / 1000));
}

async function bestEffort<T>(step: string, run: () => Promise<T>): Promise<T | null> {
  try {
    return await run();
  } catch (error) {
    console.error(`Price ${step} skipped: ${errorMessage(error)}`);
    return null;
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function toUpstreamRequest(input: PricesRequest) {
  if (input.action === "detail") {
    const params = { id: input.stationId };
    return { key: `detail:${input.stationId}`, endpoint: "detail" as const, params };
  }
  const lat = input.lat.toFixed(COORDINATE_DECIMALS);
  const lng = input.lng.toFixed(COORDINATE_DECIMALS);
  const rad = String(input.radiusKm);
  // type=all returns E5, E10 and Diesel at once, so switching the fuel needs no new request.
  const params = { lat, lng, rad, type: "all", sort: "dist" };
  return { key: `list:${lat}:${lng}:${rad}`, endpoint: "list" as const, params };
}

function jsonResponse(
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json" },
  });
}

function errorResponse(
  status: number,
  error: PricesErrorCode,
  headers?: Record<string, string>,
): Response {
  return jsonResponse(status, { error }, headers);
}
