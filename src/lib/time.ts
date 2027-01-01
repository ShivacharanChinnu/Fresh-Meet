import { BUSINESS_TIMEZONE, BUSINESS_TZ_OFFSET_MINUTES } from "./config";

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const OFFSET_MS = BUSINESS_TZ_OFFSET_MINUTES * MINUTE_MS;

// "08:30" -> minutes since midnight
export function parseHHmm(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

// Epoch ms of 00:00 business time for the business day containing `ms`.
export function businessDayStart(ms: number): number {
  const shifted = new Date(ms + OFFSET_MS);
  return Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) - OFFSET_MS;
}

export function atBusinessTime(dayStartMs: number, hhmm: string): number {
  return dayStartMs + parseHHmm(hhmm) * MINUTE_MS;
}

export function ceilToMinutes(ms: number, minutes: number): number {
  const step = minutes * MINUTE_MS;
  return Math.ceil(ms / step) * step;
}

export function addDays(dayStartMs: number, days: number): number {
  return dayStartMs + days * DAY_MS;
}

const timeFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: BUSINESS_TIMEZONE,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const dayFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: BUSINESS_TIMEZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: BUSINESS_TIMEZONE,
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: BUSINESS_TIMEZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function formatTime(date: Date): string {
  return timeFormatter.format(date).toUpperCase();
}

export function formatDateTime(date: Date): string {
  return dateTimeFormatter.format(date).toUpperCase();
}

export function formatDate(date: Date): string {
  return dateFormatter.format(date);
}

export function formatWindow(start: Date, end: Date): string {
  return `${formatTime(start)} – ${formatTime(end)}`;
}

export function formatDayLabel(date: Date, now: Date): string {
  const days = Math.round((businessDayStart(date.getTime()) - businessDayStart(now.getTime())) / DAY_MS);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return dayFormatter.format(date);
}

export function isOpenAt(date: Date, opensAt: string, closesAt: string): boolean {
  const dayStart = businessDayStart(date.getTime());
  const ms = date.getTime();
  return ms >= atBusinessTime(dayStart, opensAt) && ms < atBusinessTime(dayStart, closesAt);
}

export function isSameBusinessDay(a: Date, b: Date): boolean {
  return businessDayStart(a.getTime()) === businessDayStart(b.getTime());
}
