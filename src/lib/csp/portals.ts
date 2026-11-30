/**
 * Content-Security-Policy zones.
 *
 * Portals are the signed-in surfaces. They render per request and get the
 * strict nonce policy (src/middleware.ts). Every other page is public: it has
 * no per-visitor HTML, so it is built once at deploy and gets the static
 * policy.
 *
 * To add a portal: add its prefix here and call renderPerRequest() in its
 * layout. A portal page that were prerendered would ship scripts without a
 * nonce and the strict policy would block them; tests/cspZones.test.mjs fails
 * when a prefix and its layout disagree.
 */
export const PORTAL_PREFIXES = ["/dashboard", "/lawyer", "/status", "/csm", "/partners", "/app", "/ui"] as const;

export function isPortalPath(pathname: string): boolean {
  return PORTAL_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
