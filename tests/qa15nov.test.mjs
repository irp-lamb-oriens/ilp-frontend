// Run: npm test. Checks for the fixes from the 15 Nov 2026 QA report (first
// signed-in test): tutorials opening on every page, "queue clear" beside
// overdue tasks, and the lawyer portal for a sign-in with no lawyer profile.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";

register("./tsResolve.mjs", import.meta.url);

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const { createAutoSession, createTutorialStore, MAX_SKIPS } = await import("../src/components/tutorial/storage.ts");
const { queueLine } = await import("../src/components/dashboard/today/queueLine.ts");

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

test("tutorials: one automatic opening per portal per browser session", () => {
  const tab = memoryStorage();
  const a = createAutoSession(tab);
  assert.equal(a.started("staff"), false);
  a.note("staff");
  assert.equal(a.started("staff"), true);
  assert.equal(a.started("csm"), false, "each portal has its own");
  // The next page load in the same tab reads the same session storage.
  assert.equal(createAutoSession(tab).started("staff"), true);
  // A new session starts clean.
  assert.equal(createAutoSession(memoryStorage()).started("staff"), false);
  // Blocked or corrupt storage: still one per page, never a crash.
  const blocked = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  const b = createAutoSession(blocked);
  b.note("staff");
  assert.equal(b.started("staff"), true);
  const corrupt = memoryStorage();
  corrupt.setItem("ilp_tutorials_auto", "{not json");
  assert.equal(createAutoSession(corrupt).started("staff"), false);
  assert.equal(createAutoSession(null).started("staff"), false);
});

test("tutorials: an automatic opening is recorded when it opens, not when it is closed", () => {
  const provider = read("components/tutorial/TutorialProvider.tsx");
  const start = provider.slice(provider.indexOf("const start = useCallback"), provider.indexOf("const startScene"));
  assert.match(start, /if \(opts\.auto\) \{\s*store\(\)\.markSkipped\(t\.id, t\.version\);\s*addSessionSkip\(t\.id\);/, "start() records the opening");
  const close = provider.slice(provider.indexOf("const close = useCallback"), provider.indexOf("const clearSpot"));
  assert.doesNotMatch(close, /markSkipped/, "close() must not count the same opening twice");
  const auto = read("components/tutorial/autostart.ts");
  assert.match(auto, /session\(\)\.started\(role\)/);
  assert.match(auto, /session\(\)\.note\(role\);\s*void a\.start\(t\.id, \{ auto: true \}\)/);
  // The record made at opening behaves like an early close: at most MAX_SKIPS automatic openings in all.
  const s = createTutorialStore(memoryStorage());
  for (let i = 0; i < MAX_SKIPS; i++) {
    assert.equal(s.shouldAutoStart("staff.today", 1), true);
    s.markSkipped("staff.today", 1);
    assert.equal(s.shouldAutoStart("staff.today", 1, { skippedThisSession: true }), false, "a reload in the same session does not reopen it");
  }
  assert.equal(s.shouldAutoStart("staff.today", 1), false);
});

test("tutorials: the modal says the scene is an example", () => {
  assert.match(read("components/tutorial/TutorialModal.tsx"), /Example screen\. The people and figures in it are made up/);
});

test("staff Today: never 'clear' while the team has overdue tasks", () => {
  assert.equal(queueLine({ scope: "me", open: 0, overdue: 0, teamOverdue: 7 }), "You have no open tasks. The team has 7 overdue: open the team queue to see them.");
  assert.equal(queueLine({ scope: "me", open: 0, overdue: 0, teamOverdue: 1 }), "You have no open tasks. The team has 1 overdue: open the team queue to see it.");
  assert.equal(queueLine({ scope: "me", open: 0, overdue: 0, teamOverdue: 0 }), "Your queue is clear.");
  assert.equal(queueLine({ scope: "me", open: 0, overdue: 0, teamOverdue: null }), "Your queue is clear.", "figures still loading");
  assert.equal(queueLine({ scope: "all", open: 0, overdue: 0, teamOverdue: 0 }), "No open tasks on the team.");
  assert.equal(queueLine({ scope: "me", open: 3, overdue: 2, teamOverdue: 7 }), "3 open tasks, 2 overdue.");
  assert.equal(queueLine({ scope: "all", open: 1, overdue: 0, teamOverdue: 0 }), "1 open task.");
  assert.match(read("components/dashboard/today/TodayView.tsx"), /queueLine\(\{ scope, open: openCount, overdue, teamOverdue:/);
});

test("lawyer portal: a sign-in with no lawyer profile gets an explanation, not failing pages", () => {
  const gate = read("components/lawyer/LawyerGate.tsx");
  assert.match(gate, /if \(!USING_MOCKS && !state\.me\.providerId\)/);
  assert.match(gate, /This sign-in has no lawyer profile/);
  // The explanation is returned before the pages (children) are rendered.
  assert.ok(gate.indexOf("!state.me.providerId") < gate.lastIndexOf("return shell(state.me, children)"));
});
