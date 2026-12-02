import { Suspense } from "react";
import type { Metadata } from "next";

import { AdminLogin } from "@/components/admin/login";

export const metadata: Metadata = { title: "ورود به پنل مدیریت", robots: { index: false } };

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-5 py-10">
      <Suspense>
        <AdminLogin />
      </Suspense>
    </main>
  );
}
