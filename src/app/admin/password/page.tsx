import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminPassword } from "@/components/admin/password";
import { AdminUnreachable } from "@/components/admin/unreachable";
import { checkAdmin } from "@/lib/server/admin-session";

export const metadata: Metadata = { title: "عوض کردن رمز", robots: { index: false } };

/** Outside the panel layout, so a temporary password can be changed before the panel opens. */
export default function AdminPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <PasswordForm />
    </Suspense>
  );
}

async function PasswordForm() {
  const check = await checkAdmin();
  if (check.state === "signed-out") redirect("/admin/login");
  if (check.state === "unreachable") return <AdminUnreachable />;
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-5 py-10">
      <AdminPassword username={check.me.username} forced={check.me.mustChangePassword} />
    </main>
  );
}
