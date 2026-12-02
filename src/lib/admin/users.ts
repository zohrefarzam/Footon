/**
 * Mock players for the admin users page. The backend has no user list yet (identity only serves `/users/me`).
 * Fictional people; times are ISO, amounts are coins (negative = spent).
 */
export type AdminActivity = { at: string; text: string; coins?: number };
export type AdminUser = {
  id: string;
  name: string;
  phone: string;
  telegram?: string;
  joined: string;
  lastSeen: string;
  level: number;
  coins: number;
  streak: number;
  predictions: number;
  right: number;
  activity: AdminActivity[];
};

export const ADMIN_USERS: AdminUser[] = [
  {
    id: "u-sara",
    name: "سارا محمدی",
    phone: "09121234567",
    telegram: "sara_m",
    joined: "2026-10-02T18:20:00Z",
    lastSeen: "2026-11-30T19:05:00Z",
    level: 9,
    coins: 12840,
    streak: 6,
    predictions: 142,
    right: 81,
    activity: [
      { at: "2026-11-30T19:05:00Z", text: "۳ پیش‌بینی روی لیورپول • اورتون ثبت کرد", coins: -450 },
      { at: "2026-11-30T18:40:00Z", text: "مأموریت «یه پیش‌بینی بکن» را تموم کرد", coins: 30 },
      { at: "2026-11-29T21:10:00Z", text: "لباس «شب ستاره‌ای» را خرید", coins: -4000 },
      { at: "2026-11-29T16:00:00Z", text: "چالش «جمعه‌شب‌ها» را ساخت", coins: -1500 },
    ],
  },
  {
    id: "u-reza",
    name: "رضا کریمی",
    phone: "09351112233",
    joined: "2026-11-11T09:00:00Z",
    lastSeen: "2026-11-30T12:30:00Z",
    level: 4,
    coins: 3120,
    streak: 2,
    predictions: 37,
    right: 15,
    activity: [
      { at: "2026-11-30T12:30:00Z", text: "به ۲ سؤال زنده جواب داد" },
      { at: "2026-11-28T20:15:00Z", text: "از جدول رایگان جایزهٔ نفر دوم گرفت", coins: 300 },
      { at: "2026-11-27T19:45:00Z", text: "به چالش «بچه‌های دانشگاه» پیوست", coins: -500 },
    ],
  },
  {
    id: "u-mina",
    name: "مینا احمدی",
    phone: "09199876543",
    telegram: "mina_fc",
    joined: "2026-09-15T14:10:00Z",
    lastSeen: "2026-11-25T22:00:00Z",
    level: 14,
    coins: 28450,
    streak: 0,
    predictions: 310,
    right: 188,
    activity: [
      { at: "2026-11-25T22:00:00Z", text: "ورزشگاه «سقف‌دار» را خرید", coins: -12000 },
      { at: "2026-11-24T20:30:00Z", text: "زنجیره‌اش با ۱۸ روز تموم شد" },
    ],
  },
  {
    id: "u-ali",
    name: "علی رضایی",
    phone: "09027654321",
    joined: "2026-11-29T08:30:00Z",
    lastSeen: "2026-11-29T08:42:00Z",
    level: 1,
    coins: 1000,
    streak: 0,
    predictions: 0,
    right: 0,
    activity: [{ at: "2026-11-29T08:42:00Z", text: "ثبت‌نام کرد و سکه‌های شروع را گرفت", coins: 1000 }],
  },
];
