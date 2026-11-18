/**
 * Every word of the email-code sign-in (PortalLogin + AuthShell), so a portal
 * can show the whole screen in one language. English is the default for all
 * portals. The partner portal (/partners) offers English or Español before
 * sign-in: referral partners are mostly Spanish speakers, and until 18 Nov
 * 2026 that screen mixed a two-language intro with English labels and errors
 * (QA, 15 Nov).
 *
 * Pure (no React, no DOM): tests/partnerLogin.test.mjs checks that the
 * Spanish set covers every English entry.
 */

export interface LoginStrings {
  emailLabel: string;
  emailPlaceholder: string;
  codeLabel: string;
  codePlaceholder: string;
  codeHint: string;
  sendCode: string;
  sendNewCode: string;
  signIn: string;
  sendingCode: string;
  checkingCode: string;
  useDifferentEmail: string;
  resend: string;
  resendIn: (seconds: number) => string;
  /** Under the title on the code step. */
  codeSub: (email: string) => string;
  sentNotice: (email: string) => string;
  invalidEmail: string;
  invalidCode: string;
  waitBeforeAnother: string;
  tooManyAttempts: string;
  tooManyRequests: string;
  wrongCode: string;
  dbDownCode: string;
  dbDownEmail: string;
  serverError: string;
  noConnection: string;
  incomplete: string;
  /** Shown for a refusal with no text of its own in this language. */
  refused: string;
  /**
   * True: show the API's own sentence for a 401 or another refusal (the API
   * answers in English). False: always use this set's sentences.
   */
  serverText: boolean;
  /** "How to fix this" under an error. */
  fixLabel: string;
  fixSteps: string[];
  footer: (year: number) => string;
}

export const LOGIN_EN: LoginStrings = {
  emailLabel: "Email",
  emailPlaceholder: "you@example.com",
  codeLabel: "Sign-in code",
  codePlaceholder: "6-digit code",
  codeHint: "Check spam if it has not arrived within a minute.",
  sendCode: "Send code",
  sendNewCode: "Send a new code",
  signIn: "Sign in",
  sendingCode: "Sending code…",
  checkingCode: "Checking code…",
  useDifferentEmail: "Use a different email",
  resend: "Resend code",
  resendIn: (s) => `Resend code in ${s}s`,
  codeSub: (email) => `Enter the 6-digit code sent to ${email}.`,
  sentNotice: (email) => `We sent a 6-digit code to ${email}. It expires in 10 minutes.`,
  invalidEmail: "Enter a valid email address.",
  invalidCode: "Enter the 6-digit code from the email.",
  waitBeforeAnother: "Please wait a moment before requesting another code.",
  tooManyAttempts: "Too many attempts. Request a new code to try again.",
  tooManyRequests: "Too many requests from your connection. Wait a minute, then enter the same code again.",
  wrongCode: "That code is not right. Check it and try again.",
  dbDownCode: "ILP's database is not answering right now. Your code is not used up: wait a few minutes and enter it again, or ask for a new one.",
  dbDownEmail: "ILP's database is not answering right now. Wait a few minutes and try again.",
  serverError: "Something went wrong on our side. Try again in a minute.",
  noConnection: "Could not reach ILP. Check your connection and try again.",
  incomplete: "Sign-in did not complete. Request a new code and try again.",
  refused: "We could not do that. Check the email address and try again.",
  serverText: true,
  fixLabel: "How to fix this",
  fixSteps: [
    "Check that the email address is the one ILP has for you, with no typing mistake.",
    "Codes expire after 10 minutes and work once. If yours is older, press Send a new code or Use a different email and send again.",
    "Look for the code email in your spam or promotions folder.",
    "After several wrong tries, wait a few minutes before you try again.",
    "Still stuck? Write to the ILP person who invited you, or reply to any ILP email.",
  ],
  footer: (year) => `© ${year} International Legal Partner. All rights reserved.`,
};

export const LOGIN_ES: LoginStrings = {
  emailLabel: "Correo electrónico",
  emailPlaceholder: "usted@ejemplo.com",
  codeLabel: "Código de acceso",
  codePlaceholder: "Código de 6 dígitos",
  codeHint: "Si no llega en un minuto, revise la carpeta de spam.",
  sendCode: "Enviar código",
  sendNewCode: "Enviar un código nuevo",
  signIn: "Entrar",
  sendingCode: "Enviando código…",
  checkingCode: "Revisando código…",
  useDifferentEmail: "Usar otro correo",
  resend: "Reenviar código",
  resendIn: (s) => `Reenviar código en ${s} s`,
  codeSub: (email) => `Escriba el código de 6 dígitos que enviamos a ${email}.`,
  sentNotice: (email) => `Enviamos un código de 6 dígitos a ${email}. Vence en 10 minutos.`,
  invalidEmail: "Escriba un correo electrónico válido.",
  invalidCode: "Escriba el código de 6 dígitos del correo.",
  waitBeforeAnother: "Espere un momento antes de pedir otro código.",
  tooManyAttempts: "Demasiados intentos. Pida un código nuevo para volver a intentar.",
  tooManyRequests: "Demasiadas solicitudes desde su conexión. Espere un minuto y escriba el mismo código otra vez.",
  wrongCode: "Ese código no es correcto. Revíselo e intente de nuevo.",
  dbDownCode: "La base de datos de ILP no responde en este momento. Su código sigue siendo válido: espere unos minutos y escríbalo otra vez, o pida uno nuevo.",
  dbDownEmail: "La base de datos de ILP no responde en este momento. Espere unos minutos e intente de nuevo.",
  serverError: "Algo falló de nuestro lado. Intente de nuevo en un minuto.",
  noConnection: "No pudimos conectar con ILP. Revise su conexión e intente de nuevo.",
  incomplete: "El ingreso no se completó. Pida un código nuevo e intente de nuevo.",
  refused: "No pudimos hacerlo. Revise el correo e intente de nuevo.",
  serverText: false,
  fixLabel: "Cómo resolverlo",
  fixSteps: [
    "Revise que el correo sea el que ILP tiene registrado para usted, sin errores al escribirlo.",
    "Los códigos vencen a los 10 minutos y sirven una sola vez. Si el suyo es más viejo, pida un código nuevo, o use otro correo y envíelo otra vez.",
    "Busque el correo del código en la carpeta de spam o de promociones.",
    "Después de varios intentos fallidos, espere unos minutos antes de volver a intentar.",
    "Si sigue sin poder entrar, escriba a la persona de ILP que lo invitó o responda a cualquier correo de ILP.",
  ],
  footer: (year) => `© ${year} International Legal Partner. Todos los derechos reservados.`,
};

// ── Partner portal: language before sign-in ─────────────────────────────────

export type LoginLang = "en" | "es";

export const LOGIN_STRINGS: Record<LoginLang, LoginStrings> = { en: LOGIN_EN, es: LOGIN_ES };

/** Title and intro of the partner sign-in, one language at a time. */
export const PARTNER_LOGIN: Record<LoginLang, { title: string; sub: string; switchLabel: string }> = {
  en: { title: "Partner portal", sub: "Enter your partner email and we will send you a sign-in code.", switchLabel: "Language" },
  es: { title: "Portal de socios", sub: "Ingrese su correo de socio y le enviamos un código para entrar.", switchLabel: "Idioma" },
};

/** Each language named in itself, in the order the switch shows them. */
export const LOGIN_LANGS: Array<{ value: LoginLang; label: string }> = [
  { value: "en", label: "English" },
  { value: "es", label: "Español" },
];

/** Where the partner's choice on the sign-in screen is kept (this browser only). */
export const PARTNER_LANG_KEY = "ilp_partner_lang";

/**
 * The sign-in language: the choice made here before, else the browser's first
 * language that is Spanish or English, else Spanish (most partners).
 */
export function pickLoginLang(stored: string | null | undefined, browser: readonly string[] = []): LoginLang {
  if (stored === "en" || stored === "es") return stored;
  for (const tag of browser) {
    const base = String(tag).toLowerCase().split("-")[0];
    if (base === "es" || base === "en") return base;
  }
  return "es";
}
