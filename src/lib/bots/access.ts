/**
 * Which clients may load a page (src/middleware.ts). In order:
 *
 * 1. A request with a valid X-ILP-QA-Token is a known bot and is let in.
 * 2. The crawlers robots.txt turns away (./crawlers.ts) are refused on every
 *    page: robots.txt only asks, this enforces.
 * 3. Portal pages render on the server for every request, so any other
 *    client that names itself as automated is refused there. Public pages
 *    stay open to search engines and link previews.
 *
 * The user agent is whatever the client says it is, so this stops honest
 * bots and plain scripts. A client that copies a browser's user agent passes;
 * that case needs a rate limit per address at the host.
 *
 * QA_BOT_TOKEN_HASHES holds `<bot id>=<SHA-256 of the token>` pairs, so no
 * token is stored. `node scripts/newBotToken.mjs <bot id>` prints a new pair.
 */
import { isPortalPath } from "@/lib/csp/portals";
import { UNWANTED_CRAWLERS } from "./crawlers";

export const QA_TOKEN_HEADER = "x-ilp-qa-token";

export type BlockReason = "unwanted_crawler" | "automated_on_portal";

export type BotAccess =
  | { allowed: true; botId: string | null }
  | { allowed: false; reason: BlockReason };

export interface Visitor {
  pathname: string;
  userAgent: string;
  token: string | null;
}

/** SHA-256 of a token (hex) → the bot it belongs to. */
export type TokenHashes = ReadonlyMap<string, string>;

const PAIR = /^([a-z0-9-]+)=([0-9a-f]{64})$/;

/** Reads QA_BOT_TOKEN_HASHES. Pairs are separated by commas or spaces; a malformed pair is left out. */
export function parseTokenHashes(raw: string | undefined): TokenHashes {
  const hashes = new Map<string, string>();
  for (const pair of (raw ?? "").split(/[\s,]+/)) {
    const [, botId, hash] = PAIR.exec(pair) ?? [];
    if (botId && hash) hashes.set(hash, botId);
  }
  return hashes;
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function botIdForToken(token: string | null, hashes: TokenHashes): Promise<string | null> {
  if (!token || hashes.size === 0) return null;
  return hashes.get(await sha256Hex(token)) ?? null;
}

export function isUnwantedCrawler(userAgent: string): boolean {
  const agent = userAgent.toLowerCase();
  return UNWANTED_CRAWLERS.some((name) => agent.includes(name.toLowerCase()));
}

// "(?<!cu)bot": Cubot is a phone brand, and its browser's user agent names the phone.
const AUTOMATED_AGENT = /(?<!cu)bot\b|crawl|spider|scrape|headless|^curl\/|^wget\/|python-requests|python-urllib|go-http-client|okhttp|axios\/|node-fetch|^node$|libwww-perl|^java\//i;

/** A client that says it is not a person's browser, or says nothing at all. */
export function isAutomatedAgent(userAgent: string): boolean {
  return userAgent.trim() === "" || AUTOMATED_AGENT.test(userAgent);
}

export async function botAccess(visitor: Visitor, hashes: TokenHashes): Promise<BotAccess> {
  const botId = await botIdForToken(visitor.token, hashes);
  if (botId) return { allowed: true, botId };
  if (isUnwantedCrawler(visitor.userAgent)) return { allowed: false, reason: "unwanted_crawler" };
  if (isPortalPath(visitor.pathname) && isAutomatedAgent(visitor.userAgent)) return { allowed: false, reason: "automated_on_portal" };
  return { allowed: true, botId: null };
}
