import type { Metadata } from "next";

import { AdminShell } from "@/components/admin/shell";

export const metadata: Metadata = { title: "مدیریت لاکی فن", robots: { index: false } };

/** The admin panel. `src/proxy.ts` lets only a signed-in admin reach it (see `lib/server/admin-session.ts`). */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
