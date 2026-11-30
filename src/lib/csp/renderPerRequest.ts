import { headers } from "next/headers";

/**
 * Called by every portal layout (lib/csp/portals.ts). Reading the request
 * headers makes Next.js render the route per request, so it can put this
 * request's nonce (set by src/middleware.ts) on its scripts.
 */
export async function renderPerRequest(): Promise<void> {
  await headers();
}
