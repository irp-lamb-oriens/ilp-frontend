import type { ReactNode } from "react";
import { renderPerRequest } from "@/lib/csp/renderPerRequest";

/** Portal: rendered per request for the CSP nonce (lib/csp/portals.ts). */
export default async function UiLayout({ children }: { children: ReactNode }) {
  await renderPerRequest();
  return children;
}
