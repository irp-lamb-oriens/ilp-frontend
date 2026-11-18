// Run: npm test. The partner sign-in (/partners) in one language at a time,
// with an English / Español switch (QA 15 Nov: the screen mixed both).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";

register("./tsResolve.mjs", import.meta.url);

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const { LOGIN_EN, LOGIN_ES, LOGIN_STRINGS, LOGIN_LANGS, PARTNER_LOGIN, pickLoginLang } = await import("../src/components/auth/loginStrings.ts");

// The entries that are sentences with a value in them, and a value to try each with.
const ARGS = { resendIn: 12, footer: 2026, codeSub: "ana@example.com", sentNotice: "ana@example.com" };
const lines = (set) => Object.entries(set).flatMap(([k, v]) => (Array.isArray(v) ? v : typeof v === "boolean" ? [] : [typeof v === "function" ? v(ARGS[k]) : v]));
const linesOf = (set, key) => lines({ [key]: set[key] });

test("Spanish sign-in covers every English entry, in Spanish", () => {
  assert.deepEqual(Object.keys(LOGIN_ES).sort(), Object.keys(LOGIN_EN).sort());
  for (const key of Object.keys(LOGIN_EN)) {
    const en = LOGIN_EN[key];
    const es = LOGIN_ES[key];
    assert.equal(typeof es, typeof en, key);
    if (key === "serverText") continue;
    if (typeof en === "function") assert.ok(key in ARGS, `${key}: add a sample value to ARGS`);
    assert.equal(linesOf(LOGIN_ES, key).length, linesOf(LOGIN_EN, key).length, `${key}: same number of lines`);
    linesOf(LOGIN_ES, key).forEach((line, i) => {
      assert.ok(typeof line === "string" && line.trim().length > 0, `${key} is empty`);
      assert.notEqual(line, linesOf(LOGIN_EN, key)[i], `${key} is still English`);
    });
  }
  // The API answers in English, so the Spanish screen never shows its sentences.
  assert.equal(LOGIN_ES.serverText, false);
  assert.equal(LOGIN_EN.serverText, true);
  // Values written into a sentence appear in it.
  assert.match(LOGIN_ES.sentNotice("ana@example.com"), /ana@example\.com/);
  assert.match(LOGIN_ES.codeSub("ana@example.com"), /ana@example\.com/);
  assert.match(LOGIN_ES.resendIn(12), /12/);
  assert.match(LOGIN_ES.footer(2026), /2026/);
});

test("copy rules hold in both languages: no dashes, no English left in the Spanish set", () => {
  for (const line of [...lines(LOGIN_EN), ...lines(LOGIN_ES), ...Object.values(PARTNER_LOGIN).flatMap((p) => [p.title, p.sub])]) {
    assert.doesNotMatch(line, /[—–]/, line);
  }
  for (const line of [...lines(LOGIN_ES), PARTNER_LOGIN.es.title, PARTNER_LOGIN.es.sub]) {
    assert.doesNotMatch(line, /\b(the|your|code is|sign in|try again|email address)\b/i, line);
  }
  assert.doesNotMatch(PARTNER_LOGIN.en.sub, /Ingrese|código/);
});

test("sign-in language: saved choice, then the browser, then Spanish", () => {
  assert.equal(pickLoginLang("en", ["es-CR"]), "en");
  assert.equal(pickLoginLang("es", ["en-US"]), "es");
  assert.equal(pickLoginLang(null, ["en-US", "es"]), "en");
  assert.equal(pickLoginLang(null, ["es-CR", "en"]), "es");
  assert.equal(pickLoginLang(null, ["fr-FR", "en-GB"]), "en", "first language that is one of the two");
  assert.equal(pickLoginLang(null, ["pt-BR"]), "es");
  assert.equal(pickLoginLang(undefined), "es");
  assert.equal(pickLoginLang("fr", ["en"]), "en", "an unknown saved value is ignored");
  assert.deepEqual(LOGIN_LANGS.map((l) => l.value).sort(), Object.keys(LOGIN_STRINGS).sort());
});

test("the shared form has no wording of its own left", () => {
  const form = read("components/auth/PortalLogin.tsx");
  const body = form.slice(form.indexOf("function describe"));
  for (const phrase of ["Send code", "Sign in\"", "Sign-in code", "Resend code", "Use a different email", "Enter a valid email", '"6-digit code"', "Check spam", "Too many attempts. Request", "Too many requests from", "Something went wrong", "Could not reach ILP"]) {
    assert.ok(!body.includes(phrase), `PortalLogin still hard-codes "${phrase}"`);
  }
  assert.match(form, /strings: t = LOGIN_EN/, "English stays the default for every other portal");
  assert.doesNotMatch(form, /Ingrese su correo/, "no two-language line");
  const shell = read("components/auth/AuthShell.tsx");
  assert.match(shell, /fix=\{fix\}/);
  assert.match(shell, /<main className=\{styles\.auth\} lang=\{lang\}>/);
});

test("/partners: the switch, one language on the sign-in, and its own errors", () => {
  const portal = read("components/partners/PartnerPortal.tsx");
  assert.match(portal, /strings=\{LOGIN_STRINGS\[lang\]\}/);
  assert.match(portal, /title=\{copy\.title\}/);
  assert.match(portal, /aria-pressed=\{lang === l\.value\}/);
  assert.match(portal, /pickLoginLang\(stored,/);
  assert.match(portal, /\{t\.retry\}/);
  assert.doesNotMatch(portal, />Retry</);
  const css = read("components/partners/partners.module.scss");
  assert.match(css, /\.langBtn \{[^}]*min-height: \$touch-target/s);
});
