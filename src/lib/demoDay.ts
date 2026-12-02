/**
 * The day the demo screens count their dates from.
 *
 * Public pages are built once at deploy, so their HTML holds the dates of the
 * build day. The browser's first render has to show the same dates, or React
 * reports a hydration mismatch (#418, QA 2026-12-02). useDemoDate() gives the
 * build day for that first render and today right after it.
 *
 * next.config.mjs sets NEXT_PUBLIC_BUILD_DAY when the site is built.
 */
import { useMemo, useSyncExternalStore } from "react";

/** "2026-12-02" for a date, in the reader's own time zone. */
export function dayOf(date: Date): string {
  const twoDigits = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
}

/** Noon of that day, so counting whole days from it never lands a day off. */
export function demoDate(day: string): Date {
  const [year, month, dayOfMonth] = day.split("-").map(Number);
  return new Date(year, month - 1, dayOfMonth, 12);
}

const today = () => dayOf(new Date());
const buildDay = () => process.env.NEXT_PUBLIC_BUILD_DAY || today();
const neverChanges = () => () => {};

/** The date demo screens count from: the build day while the page hydrates, today after. */
export function useDemoDate(): Date {
  const day = useSyncExternalStore(neverChanges, today, buildDay);
  return useMemo(() => demoDate(day), [day]);
}
