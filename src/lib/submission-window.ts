/**
 * Submission window detection — reused by both volume-based and scan-based SO.
 * Opening: 07:00–11:00  |  Closing: 11:00–23:00
 * Do NOT duplicate this logic elsewhere — import from here.
 */

import type { SubmissionWindow, SoWindowType } from "@/types/stock-opname";

const OPENING_START_HOUR = 7;
const OPENING_DEADLINE_HOUR = 11;
const CLOSING_DEADLINE_HOUR = 23;

export function getSubmissionWindow(now: Date = new Date()): SubmissionWindow {
  const base = new Date(now);

  const openingOpensAt = setHour(base, OPENING_START_HOUR);
  const openingDeadline = setHour(base, OPENING_DEADLINE_HOUR);
  const closingDeadline = setHour(base, CLOSING_DEADLINE_HOUR);

  const isAfterOpeningStart = now >= openingOpensAt;
  const isBeforeOpeningDeadline = now < openingDeadline;
  const isBeforeClosingDeadline = now < closingDeadline;

  if (isAfterOpeningStart && isBeforeOpeningDeadline) {
    return {
      windowType: "opening",
      opensAt: openingOpensAt,
      deadlineAt: openingDeadline,
      isOpen: true,
      isDeadlinePassed: false,
    };
  }

  if (now >= openingDeadline && isBeforeClosingDeadline) {
    return {
      windowType: "closing",
      opensAt: openingDeadline, // closing opens right after opening deadline
      deadlineAt: closingDeadline,
      isOpen: true,
      isDeadlinePassed: false,
    };
  }

  // Before opening window opens (before 07:00) — treat as upcoming opening
  if (now < openingOpensAt) {
    return {
      windowType: "opening",
      opensAt: openingOpensAt,
      deadlineAt: openingDeadline,
      isOpen: false,
      isDeadlinePassed: false,
    };
  }

  // After 23:00 — closing window has passed
  return {
    windowType: "closing",
    opensAt: openingDeadline,
    deadlineAt: closingDeadline,
    isOpen: false,
    isDeadlinePassed: true,
  };
}

export function isDeadlinePassed(windowType: SoWindowType, now: Date = new Date()): boolean {
  const deadlineHour = windowType === "opening" ? OPENING_DEADLINE_HOUR : CLOSING_DEADLINE_HOUR;
  const deadline = setHour(new Date(now), deadlineHour);
  return now >= deadline;
}

export function getDeadlineFor(windowType: SoWindowType, now: Date = new Date()): Date {
  const deadlineHour = windowType === "opening" ? OPENING_DEADLINE_HOUR : CLOSING_DEADLINE_HOUR;
  return setHour(new Date(now), deadlineHour);
}

function setHour(base: Date, hour: number): Date {
  const d = new Date(base);
  d.setHours(hour, 0, 0, 0);
  return d;
}
