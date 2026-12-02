// Run: npm test. Bot access (lib/bots/access.ts): a QA bot with a valid token
// is let in, the crawlers robots.txt turns away are refused everywhere, and
// automated clients are refused on the portals, which render per request.
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

register("./tsResolve.mjs", import.meta.url);

const { QA_TOKEN_HEADER, botAccess, isAutomatedAgent, parseTokenHashes, sha256Hex } = await import("../src/lib/bots/access.ts");
const { UNWANTED_CRAWLERS } = await import("../src/lib/bots/crawlers.ts");
const { PORTAL_PREFIXES } = await import("../src/lib/csp/portals.ts");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const CUBOT_PHONE = "Mozilla/5.0 (Linux; Android 13; CUBOT NOTE 21) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
const QA_BOT = "ILP-QA-Tester/1.0 (+Merlin's QA bot; read-only, polite)";
const GOOGLEBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const LINK_PREVIEWS = ["facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)", "WhatsApp/2.23.20.0", "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)"];
const SCRIPTS = ["curl/8.7.1", "python-requests/2.32.3", "Go-http-client/2.0", "node", "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36", ""];

const QA_TOKEN = "qa-token-for-tests-only";
const HASHES = parseTokenHashes(`merlin-qa=${await sha256Hex(QA_TOKEN)}`);

const access = (pathname, userAgent, token = null) => botAccess({ pathname, userAgent, token }, HASHES);

test("bots: a person's browser reaches every page, a Cubot phone included", async () => {
  for (const agent of [CHROME, IPHONE, CUBOT_PHONE]) {
    for (const page of ["/", "/join", ...PORTAL_PREFIXES, "/lawyer/board", "/status/abc"]) {
      assert.deepEqual(await access(page, agent), { allowed: true, botId: null }, `${agent} on ${page}`);
    }
  }
});

test("bots: the crawlers robots.txt turns away are refused on every page", async () => {
  for (const crawler of UNWANTED_CRAWLERS) {
    const agent = `Mozilla/5.0 (compatible; ${crawler}/1.0; +https://example.com/bot)`;
    for (const page of ["/", "/pricing", "/costa-rica", "/lawyer"]) {
      assert.deepEqual(await access(page, agent), { allowed: false, reason: "unwanted_crawler" }, `${crawler} on ${page}`);
    }
  }
});

test("bots: search engines and link previews read public pages, not portals", async () => {
  for (const agent of [GOOGLEBOT, ...LINK_PREVIEWS]) {
    assert.deepEqual(await access("/", agent), { allowed: true, botId: null }, agent);
    assert.deepEqual(await access("/costa-rica", agent), { allowed: true, botId: null }, agent);
  }
  assert.deepEqual(await access("/lawyer", GOOGLEBOT), { allowed: false, reason: "automated_on_portal" });
});

test("bots: scripts and clients with no user agent are refused on every portal, not on public pages", async () => {
  for (const agent of SCRIPTS) {
    assert.ok(isAutomatedAgent(agent), `"${agent}" is automated`);
    assert.deepEqual(await access("/pricing", agent), { allowed: true, botId: null }, `"${agent}" on /pricing`);
    for (const portal of PORTAL_PREFIXES) {
      assert.deepEqual(await access(portal, agent), { allowed: false, reason: "automated_on_portal" }, `"${agent}" on ${portal}`);
    }
  }
});

test("bots: the QA bot needs its token on the portals, and only a valid one counts", async () => {
  assert.deepEqual(await access("/", QA_BOT), { allowed: true, botId: null });
  assert.deepEqual(await access("/lawyer", QA_BOT), { allowed: false, reason: "automated_on_portal" });
  assert.deepEqual(await access("/lawyer", QA_BOT, "not-the-token"), { allowed: false, reason: "automated_on_portal" });
  assert.deepEqual(await access("/lawyer", QA_BOT, ""), { allowed: false, reason: "automated_on_portal" });
  for (const portal of PORTAL_PREFIXES) {
    assert.deepEqual(await access(portal, QA_BOT, QA_TOKEN), { allowed: true, botId: "merlin-qa" }, portal);
  }
});

test("bots: with no tokens configured, no token is valid", async () => {
  const none = parseTokenHashes(undefined);
  assert.equal(none.size, 0);
  assert.deepEqual(await botAccess({ pathname: "/lawyer", userAgent: QA_BOT, token: QA_TOKEN }, none), { allowed: false, reason: "automated_on_portal" });
});

test("bots: QA_BOT_TOKEN_HASHES takes comma or space separated pairs and leaves out malformed ones", async () => {
  const a = await sha256Hex("a");
  const b = await sha256Hex("b");
  const hashes = parseTokenHashes(`merlin-qa=${a}, other-bot=${b}  broken=1234 =${a} NoCaps=${b}`);
  assert.deepEqual([...hashes], [[a, "merlin-qa"], [b, "other-bot"]]);
});

test("bots: a token made by scripts/newBotToken.mjs is accepted for its bot", async () => {
  const out = execFileSync(process.execPath, [path.join(ROOT, "scripts/newBotToken.mjs"), "merlin-qa"], { encoding: "utf8" });
  const token = out.split("\n")[1].trim();
  const pair = out.trim().split("\n").at(-1).trim();
  assert.match(token, /^[A-Za-z0-9_-]{43}$/, "32 random bytes, base64url");
  const made = parseTokenHashes(pair);
  assert.deepEqual(await botAccess({ pathname: "/status", userAgent: QA_BOT, token }, made), { allowed: true, botId: "merlin-qa" });
  assert.ok(!pair.includes(token), "the pair for the host does not contain the token");
});

test("bots: the keep-warm function still reaches the portal page it reads", async () => {
  const keepWarm = readFileSync(path.join(ROOT, "netlify/functions/keep-warm.mts"), "utf8");
  const agent = /"user-agent": "([^"]+)"/.exec(keepWarm)?.[1];
  const paths = JSON.parse(/const PATHS = (\[[^\]]*\]);/.exec(keepWarm)?.[1] ?? "[]");
  assert.ok(agent && paths.length > 0, "keep-warm.mts names its user agent and its paths");
  for (const page of paths) assert.deepEqual(await access(page, agent), { allowed: true, botId: null }, `${agent} on ${page}`);
});

test("bots: the middleware refuses before it renders, with a response no cache keeps", async () => {
  process.env.QA_BOT_TOKEN_HASHES = `merlin-qa=${await sha256Hex(QA_TOKEN)}`;
  const { NextRequest } = await import("next/server");
  const { middleware } = await import("../src/middleware.ts");
  const visit = (page, headers) => middleware(new NextRequest(`https://internationallegalpartner.com${page}`, { headers }));

  const refused = await visit("/lawyer", { "user-agent": QA_BOT });
  assert.equal(refused.status, 403);
  assert.equal(refused.headers.get("x-ilp-blocked"), "automated_on_portal");
  assert.equal(refused.headers.get("cache-control"), "private, no-store");
  assert.equal(refused.headers.get("content-security-policy"), null);

  const crawler = await visit("/", { "user-agent": "Mozilla/5.0 (compatible; GPTBot/1.2)" });
  assert.equal(crawler.status, 403);
  assert.equal(crawler.headers.get("x-ilp-blocked"), "unwanted_crawler");

  const person = await visit("/lawyer", { "user-agent": CHROME });
  assert.equal(person.status, 200);
  assert.equal(person.headers.get("x-ilp-blocked"), null);
  assert.equal(person.headers.get("x-ilp-bot"), null);
  assert.match(person.headers.get("content-security-policy-report-only") ?? person.headers.get("content-security-policy"), /'nonce-/);

  const qaBot = await visit("/lawyer", { "user-agent": QA_BOT, [QA_TOKEN_HEADER]: QA_TOKEN });
  assert.equal(qaBot.status, 200);
  assert.equal(qaBot.headers.get("x-ilp-bot"), "merlin-qa");
});
