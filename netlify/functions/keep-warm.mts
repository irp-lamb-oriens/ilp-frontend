/**
 * Netlify scheduled function: keeps the Next.js server function and the API
 * warm (QA round 1, 2026-11-03). A cold server function took ~7 s to answer.
 * Netlify picks this file up from netlify/functions/ automatically.
 *
 * Public pages are static files now (lib/csp/portals.ts) and need no warming.
 * The portals still render per request, so one portal page is read to keep
 * that function warm for members and staff, plus the API's public /health.
 * Each read is an ordinary request to the site and is metered like one, which
 * is why the list is one path long.
 */
const SITE = process.env.URL || "https://internationallegalpartner.com";
const API = process.env.NEXT_PUBLIC_API_URL || "https://ilp-backend-nlbz.onrender.com";
const PATHS = ["/status"];

export default async () => {
  const targets = [...PATHS.map((p) => `${SITE}${p}`), `${API.replace(/\/+$/, "")}/health`];
  const results = await Promise.allSettled(
    targets.map(async (url) => {
      const t0 = Date.now();
      const res = await fetch(url, { headers: { "user-agent": "ilp-keep-warm" }, signal: AbortSignal.timeout(20_000) });
      return `${res.status} ${Date.now() - t0}ms ${url}`;
    }),
  );
  for (const r of results) console.log(r.status === "fulfilled" ? r.value : `failed ${String(r.reason)}`);
  return new Response("ok");
};

export const config = { schedule: "*/10 * * * *" };
