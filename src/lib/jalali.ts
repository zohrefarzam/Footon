import { faDigits } from "./format";

const MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
/** Indexed by JS weekday (0 = Sunday). */
const WEEKDAYS = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"];

/** Gregorian → Jalali (the standard arithmetic algorithm; valid for any modern date). */
export function toJalali(gy: number, gm: number, gd: number): [number, number, number] {
  const gdm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days = 355666 + 365 * gy + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + gdm[gm - 1];
  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return [jy, jm, jd];
}

/** Wall-clock parts of an instant in Tehran (UTC+3:30, no DST since 2022). */
function tehran(d: Date) {
  const t = new Date(d.getTime() + 210 * 60_000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), wd: t.getUTCDay(), h: t.getUTCHours(), min: t.getUTCMinutes() };
}

/** "شنبه ۲۹ آذر ۱۴۰۵" in Tehran time. */
export function jalaliDay(d: Date) {
  const p = tehran(d);
  const [jy, jm, jd] = toJalali(p.y, p.m, p.d);
  return `${WEEKDAYS[p.wd]} ${faDigits(jd)} ${MONTHS[jm - 1]} ${faDigits(jy)}`;
}

/** "۱۵:۳۰" in Tehran time. */
export function tehranTime(d: Date) {
  const p = tehran(d);
  return faDigits(`${String(p.h).padStart(2, "0")}:${String(p.min).padStart(2, "0")}`);
}

/** "۱۸ بهمن ۱۴۰۴" in Tehran time: a past game's date, no weekday. */
export function jalaliDate(d: Date) {
  const p = tehran(d);
  const [jy, jm, jd] = toJalali(p.y, p.m, p.d);
  return `${faDigits(jd)} ${MONTHS[jm - 1]} ${faDigits(jy)}`;
}
