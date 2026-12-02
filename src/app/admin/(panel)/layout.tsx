import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminUnreachable } from "@/components/admin/unreachable";
import { AdminShell } from "@/components/admin/shell";
import { checkAdmin } from "@/lib/server/admin-session";

export const metadata: Metadata = { title: "مدیریت لاکی فن", robots: { index: false } };

/**
 * The admin panel. `src/proxy.ts` lets only a request with the admin cookie through; `AdminGate` asks the
 * backend whether the token still holds, and a temporary password is changed before the panel opens.
 * Only a refused token goes back to the login; a backend that doesn't answer gets a retry screen instead.
 * The check reads the request, so it sits behind a Suspense boundary (Cache Components).
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}

async function AdminGate({ children }: { children: React.ReactNode }) {
  const check = await checkAdmin();
  if (check.state === "signed-out") redirect("/admin/login");
  if (check.state === "unreachable") return <AdminUnreachable />;
  if (check.me.mustChangePassword) redirect("/admin/password");
  return <AdminShell username={check.me.username}>{children}</AdminShell>;
}
