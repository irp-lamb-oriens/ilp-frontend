// Run: npm test. Demo dates (lib/demoDay.ts): the screens in the HTML built at
// deploy count their dates from a day they are given, never from the clock, so
// the built HTML and the browser's first render agree (React #418, QA 2 Dec).
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

register("./tsResolve.mjs", import.meta.url);

const { dayOf, demoDate, useDemoDate } = await import("../src/lib/demoDay.ts");
const { memberLedger, lawyerLedger, csmLedger } = await import("../src/components/landing/ledgers.ts");
const { HERO_SCREENS, screenRoot } = await import("../src/components/landing/heroScreens.ts");
const { LAWYER_SCREENS, lawyerScreenRoot } = await import("../src/components/lawyers/lawyerScreens.ts");
const { CSM_SCREENS, csmScreenRoot } = await import("../src/components/customerSuccess/csmScreens.ts");
const { dateIn, nextInstallment } = await import("../src/tutorials/presets.ts");

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

const BUILD_DAY = demoDate("2026-12-01");

/** Everything the public pages draw from the builders, for one day. */
function everyDemoScreen(from) {
  const layouts = [false, true];
  return {
    ledgers: [memberLedger(from), lawyerLedger(from), csmLedger(from)],
    hero: HERO_SCREENS.flatMap((screen) => layouts.map((compact) => screenRoot(screen, compact, from))),
    lawyer: LAWYER_SCREENS.flatMap((screen) => layouts.map((compact) => lawyerScreenRoot(screen, compact, from))),
    csm: CSM_SCREENS.flatMap((screen) => layouts.map((compact) => csmScreenRoot(screen, compact, from))),
  };
}

test("demo dates: the screens are the same whatever the clock says", () => {
  mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-01T14:30:00Z") });
  const atBuild = JSON.stringify(everyDemoScreen(BUILD_DAY));
  mock.timers.setTime(new Date("2027-03-15T09:00:00Z").getTime());
  const monthsLater = JSON.stringify(everyDemoScreen(BUILD_DAY));
  mock.timers.reset();
  assert.equal(monthsLater, atBuild);
});

test("demo dates: they count from the day given", () => {
  assert.deepEqual(memberLedger(BUILD_DAY).rows.map((row) => row.when), ["Nov 26", "Dec 7", "Dec 31", "Feb 13"]);
  assert.deepEqual(memberLedger(demoDate("2026-12-02")).rows.map((row) => row.when), ["Nov 27", "Dec 8", "Dec 31", "Feb 14"]);
  assert.notEqual(JSON.stringify(everyDemoScreen(demoDate("2026-12-02"))), JSON.stringify(everyDemoScreen(BUILD_DAY)));
});

test("demo dates: the next municipal installment comes after the day given", () => {
  assert.equal(nextInstallment(demoDate("2026-12-30")), "Dec 31");
  assert.equal(nextInstallment(demoDate("2026-12-31")), "Mar 31");
  assert.equal(nextInstallment(demoDate("2026-07-01")), "Sep 30");
});

test("demo dates: a day survives the round trip, and whole days from noon stay on the calendar", () => {
  for (const day of ["2026-12-02", "2027-01-01", "2028-02-29"]) assert.equal(dayOf(demoDate(day)), day);
  assert.equal(dateIn(0, demoDate("2026-12-02")), "Dec 2");
  assert.equal(dateIn(-2, demoDate("2027-01-01")), "Dec 30");
  assert.equal(dateIn(1, demoDate("2028-02-28")), "Feb 29");
});

test("demo dates: the first render counts from the build day, not from today", () => {
  const Probe = () => createElement("p", null, dayOf(useDemoDate()));
  process.env.NEXT_PUBLIC_BUILD_DAY = "2026-11-30";
  assert.equal(renderToString(createElement(Probe)), "<p>2026-11-30</p>");
  delete process.env.NEXT_PUBLIC_BUILD_DAY;
  assert.equal(renderToString(createElement(Probe)), `<p>${dayOf(new Date())}</p>`);
});

test("demo dates: the build names its day, and the lint rule covers every builder", () => {
  assert.match(read("next.config.mjs"), /env: \{ NEXT_PUBLIC_BUILD_DAY: new Date\(\)\.toISOString\(\)\.slice\(0, 10\) \}/);
  const [override] = JSON.parse(read(".eslintrc.json")).overrides;
  assert.deepEqual(override.files, [
    "src/components/landing/ledgers.ts",
    "src/components/landing/heroScreens.ts",
    "src/components/lawyers/lawyerScreens.ts",
    "src/components/customerSuccess/csmScreens.ts",
  ]);
  assert.equal(override.rules["no-restricted-syntax"].length, 4, "the level plus three banned forms");
});
