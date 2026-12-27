import { CircleHelp, Crosshair, History, Image, Landmark, LayoutGrid, ListChecks, CalendarDays, MessageSquareText, Shield, ShoppingBag, Trophy, UserCog, Users } from "lucide-react";

/**
 * The admin's sections, in nav order. `note` is the one line under each on the overview.
 * `live`: saved on the backend admin service. The rest still edit the in-memory store (see `lib/admin/store.ts`).
 */
export const ADMIN_SECTIONS = [
  { href: "/admin", icon: LayoutGrid, title: "نمای کلی", note: "", live: false },
  { href: "/admin/banners", icon: Image, title: "بنرهای اصلی", note: "بنرهای صفحهٔ خانه را عوض کن یا بنر تازه بذار", live: true },
  { href: "/admin/predictions", icon: Crosshair, title: "پیش‌بینی‌ها", note: "نوع‌ها، حداقل شرط، زمان قفل و بازی‌های ۲ برابر", live: false },
  { href: "/admin/questions", icon: CircleHelp, title: "سؤال روز", note: "سؤال‌ها، جایزهٔ هر جواب درست، نوبت‌های روز و آمار شرکت", live: true },
  { href: "/admin/shop", icon: ShoppingBag, title: "فروشگاه", note: "قیمت، سطح لازم و کالاهای تازه", live: true },
  { href: "/admin/missions", icon: ListChecks, title: "مأموریت‌ها", note: "مأموریت‌های هفتهٔ اول: هدف، جایزه و روشن یا خاموش", live: true },
  { href: "/admin/treasury", icon: Landmark, title: "خزانه‌داری", note: "دفتر تراکنش‌ها: چقدر اضافه یا کم شد، به تفکیک نوع و روز", live: true },
  { href: "/admin/users", icon: Users, title: "کاربران", note: "مشخصات کاربرها، تعلیق حساب و کارهایی که کردن", live: true },
  { href: "/admin/feedback", icon: MessageSquareText, title: "بازخوردها", note: "پیام‌هایی که بازیکن‌ها از صفحهٔ «ما کی هستیم» فرستادن", live: true },
  { href: "/admin/teams", icon: Shield, title: "تیم‌ها", note: "اسم فارسی تیم‌ها را بنویس یا درست کن", live: true },
  { href: "/admin/competitions", icon: Trophy, title: "لیگ‌ها", note: "اسم فارسی، روشن یا خاموش و اولویت لیگ‌ها", live: true },
  { href: "/admin/matches", icon: CalendarDays, title: "بازی‌ها", note: "بازی‌ها را پیدا کن و بازی‌های ضریب‌دار (۲ تا ۱۰ برابر) را مشخص کن", live: true },
  { href: "/admin/admins", icon: UserCog, title: "ادمین‌ها", note: "حساب ادمین تازه، دسترسی‌ها و رمز", live: true },
  { href: "/admin/audit", icon: History, title: "گزارش کارها", note: "هر کاری که ادمین‌ها کردن، با نتیجه‌اش", live: true },
] as const;
