// Run: npm test. ACTIVITY: the words each portal reads in its Activity page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ACTIVITY_PATH, CATEGORIES_FOR, ago, detailText, fieldsText, howText, whereText } from "../src/components/activity/activityModel.ts";

const item = (over = {}) => ({
  id: "a1",
  at: "2026-11-14T15:00:00.000Z",
  who: { name: "Ana", role: "staff", via: "direct", you: false },
  what: { label: "Added note", category: "note", fields: [], details: {} },
  where: { portal: "dashboard", page: "/dashboard/members/c1" },
  how: { device: "Chrome on Mac" },
  ...over,
});

test("activity: details and fields in words", () => {
  assert.equal(detailText({ stage: "legal_review", consent: true }), "Stage: legal review · Recording: yes");
  assert.equal(fieldsText(["dueAt", "stage"]), "Changed: due at, stage");
  assert.equal(fieldsText([]), "");
  assert.equal(fieldsText(["a", "b", "c", "d", "e", "f", "g", "h"]), "Changed: a, b, c, d, e, f and 2 more");
});

test("activity: when, where and how", () => {
  const now = Date.parse("2026-11-14T15:04:00.000Z");
  assert.equal(ago("2026-11-14T15:00:00.000Z", now), "4 min ago");
  assert.equal(ago("2026-11-01T15:00:00.000Z", now), "", "older than a week: the date says it");
  assert.equal(whereText(item()), "Staff dashboard, /dashboard/members/c1");
  assert.equal(howText(item({ how: { device: "Safari on iPhone", method: "POST", status: 201, ip: "203.0.113.9" }, who: { name: "Ana", role: "staff", via: "staff_bypass", you: false } })), "Safari on iPhone · POST 201 · 203.0.113.9 · as ILP staff");
});

test("activity: members and lawyers are never offered internal categories", () => {
  for (const internal of ["note", "task", "opportunity", "finance", "settings", "contact"]) {
    assert.ok(!CATEGORIES_FOR.member.includes(internal), `member: ${internal}`);
    assert.ok(!CATEGORIES_FOR.lawyer.includes(internal), `lawyer: ${internal}`);
  }
  assert.equal(ACTIVITY_PATH.member, "/api/client-status/me/activity");
});

test("activity: every portal links its Activity page", () => {
  const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
  assert.match(src("components/dashboard/staff/StaffSession.tsx"), /\/dashboard\/activity/);
  assert.match(src("components/csm/CsmFrame.tsx"), /\/csm\/activity/);
  assert.match(src("components/shell/navConfig.ts"), /\/lawyer\/activity/);
  assert.match(src("components/status/StatusApp.tsx"), /\/status\/activity/);
});
