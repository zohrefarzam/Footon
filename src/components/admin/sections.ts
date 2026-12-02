import { Crosshair, Image, Landmark, LayoutGrid, ListChecks, Shield, ShoppingBag, Users } from "lucide-react";

/** The admin's sections, in nav order. `note` is the one line under each on the overview. */
export const ADMIN_SECTIONS = [
  { href: "/admin", icon: LayoutGrid, title: "نمای کلی", note: "" },
  { href: "/admin/banners", icon: Image, title: "بنرهای اصلی", note: "بنرهای صفحهٔ خانه را عوض کن یا بنر تازه بذار" },
  { href: "/admin/predictions", icon: Crosshair, title: "پیش‌بینی‌ها", note: "نوع‌ها، حداقل شرط، زمان قفل و بازی‌های ۲ برابر" },
  { href: "/admin/shop", icon: ShoppingBag, title: "فروشگاه", note: "قیمت، سطح لازم و کالاهای تازه" },
  { href: "/admin/missions", icon: ListChecks, title: "مأموریت‌ها", note: "هدف، جایزه و روشن یا خاموش" },
  { href: "/admin/treasury", icon: Landmark, title: "خزانه‌داری", note: "قانون‌های سکه: ورودی، سوزاندن، جایزه‌ها" },
  { href: "/admin/users", icon: Users, title: "کاربران", note: "مشخصات کاربرها و کارهایی که کردن" },
  { href: "/admin/teams", icon: Shield, title: "تیم‌ها", note: "تیم‌های محبوب را مشخص کن" },
] as const;
