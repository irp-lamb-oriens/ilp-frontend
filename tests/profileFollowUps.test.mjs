// Run: npm test. Profile follow-ups (lib/contracts.ts PROFILE_FOLLOW_UPS): a
// field that hangs on a yes/no question is not shown, not sent and not counted
// once the answer is "no". Beta report 2026-12-19: "No" to owning property
// still asked where the property is, and the section never completed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { readFileSync, existsSync } from "node:fs";

register("./tsResolve.mjs", import.meta.url);

const { PROFILE_FOLLOW_UPS, PROFILE_SECTIONS, profileCompleteness } = await import("../src/lib/contracts.ts");
const { FIELD_META, countedFields, sectionFields, sectionPayload, shownFields } = await import("../src/components/status/profileFields.ts");

const PROPERTY_FOLLOW_UPS = ["propertyLocation", "propertyType", "propertyHolding"];
const OWNS = { ownsProperty: "yes", propertyLocation: "Nosara, Guanacaste", propertyType: "house", propertyHolding: "personal" };

test("profile: every follow-up hangs on a yes/no question shown in the same section", () => {
  for (const [followUp, question] of Object.entries(PROFILE_FOLLOW_UPS)) {
    assert.equal(FIELD_META[question]?.kind, "yesno", `${question} is a yes/no question`);
    assert.ok(FIELD_META[followUp], `${followUp} has a label`);
    const section = PROFILE_SECTIONS.find((s) => sectionFields(s).includes(followUp));
    assert.ok(section && sectionFields(section).includes(question), `${followUp} and ${question} are in one section`);
  }
});

test("profile: answering no hides the property follow-ups; yes or no answer yet shows them", () => {
  assert.deepEqual(shownFields("property", { ownsProperty: "no" }), ["ownsProperty"]);
  assert.deepEqual(shownFields("property", { ownsProperty: "yes" }), ["ownsProperty", ...PROPERTY_FOLLOW_UPS]);
  assert.deepEqual(shownFields("property", {}), ["ownsProperty", ...PROPERTY_FOLLOW_UPS]);
});

test("profile: the same rule for a company and a vehicle", () => {
  assert.deepEqual(shownFields("company", { hasCompany: "no" }), ["hasCompany"]);
  assert.deepEqual(shownFields("vehicle", { ownsVehicle: "no" }), ["ownsVehicle"]);
  assert.deepEqual(shownFields("vehicle", { ownsVehicle: "yes" }), ["ownsVehicle", "marchamoStatus"]);
});

test("profile: saving no sends the answer and clears what was typed for the follow-ups", () => {
  assert.deepEqual(sectionPayload("property", { ...OWNS, ownsProperty: "no" }), {
    ownsProperty: false,
    propertyLocation: null,
    propertyType: null,
    propertyHolding: null,
  });
});

test("profile: saving yes sends the follow-ups as typed, empty ones as null", () => {
  assert.deepEqual(sectionPayload("property", { ...OWNS, propertyHolding: "" }), {
    ownsProperty: true,
    propertyLocation: "Nosara, Guanacaste",
    propertyType: "house",
    propertyHolding: null,
  });
});

test("profile: with no property the section counts one field and is complete", () => {
  assert.deepEqual(countedFields("property", { ownsProperty: false }), ["ownsProperty"]);
  assert.deepEqual(countedFields("property", { ownsProperty: true }), ["ownsProperty", "propertyLocation"]);
  assert.equal(profileCompleteness({ ownsProperty: false }).bySection.property, 1);
  assert.equal(profileCompleteness({ ownsProperty: true }).bySection.property, 0.5);
});

test("profile: a section that has no follow-ups is unchanged", () => {
  const inputs = { maritalStatus: "married", dependents: "2" };
  assert.deepEqual(shownFields("household", inputs), sectionFields("household"));
  assert.equal(sectionPayload("household", inputs).dependents, 2);
});

test("profile: the contracts file is the same in the site and the API", { skip: !existsSync(new URL("../../server/schemas/contracts.ts", import.meta.url)) && "the server repo is not next to this one" }, () => {
  const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
  assert.equal(read("../src/lib/contracts.ts"), read("../../server/schemas/contracts.ts"));
});
