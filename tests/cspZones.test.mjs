// Run: npm test. CSP zones (lib/csp/portals.ts): every portal renders per
// request, so its scripts get the nonce the strict policy requires; the root
// layout reads nothing from the request, so public pages are built once at
// deploy; the middleware gives the nonce to portals only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

register("./tsResolve.mjs", import.meta.url);

const { PORTAL_PREFIXES, isPortalPath } = await import("../src/lib/csp/portals.ts");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = (p) => readFileSync(path.join(ROOT, "src", p), "utf8");

test("csp: every portal layout renders per request", () => {
  for (const prefix of PORTAL_PREFIXES) {
    const layout = `app${prefix}/layout.tsx`;
    assert.ok(existsSync(path.join(ROOT, "src", layout)), `${layout} is missing: a prerendered portal page ships scripts without a nonce`);
    assert.match(src(layout), /await renderPerRequest\(\);/, `${layout} must call renderPerRequest()`);
    assert.doesNotMatch(src(layout), /^"use client"/, `${layout} must be a server component`);
  }
});

test("csp: the root layout reads nothing from the request", () => {
  const layout = src("app/layout.tsx");
  assert.doesNotMatch(layout, /next\/headers/, "headers() or cookies() here would render every public page per request");
  assert.doesNotMatch(layout, /force-dynamic/);
});

test("csp: portal paths match whole segments", () => {
  for (const p of ["/dashboard", "/dashboard/members", "/lawyer", "/lawyer/board", "/status/abc", "/csm/kpis", "/partners", "/app/book", "/ui"]) {
    assert.ok(isPortalPath(p), `${p} is a portal`);
  }
  for (const p of ["/", "/lawyers", "/lawyers/apply", "/pricing", "/check", "/join", "/customer-success", "/application"]) {
    assert.ok(!isPortalPath(p), `${p} is public`);
  }
});

test("csp: the middleware gives a nonce to portals only, and public pages no third-party script origin", () => {
  const middleware = src("middleware.ts");
  assert.match(middleware, /const nonce = isPortalPath\(request\.nextUrl\.pathname\) \? btoa\(crypto\.randomUUID\(\)\) : null;/);
  assert.match(middleware, /const trusted = nonce \? \[`'nonce-\$\{nonce\}'`, "'strict-dynamic'"\] : \["'unsafe-inline'"\];/);
});
