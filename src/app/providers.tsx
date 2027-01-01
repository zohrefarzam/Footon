"use client";

import { useEffect, type ReactNode } from "react";
import { MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Direction } from "radix-ui";

import { CelebrationHost } from "@/components/footon/gamification/celebration-host";
import { ToastHost } from "@/components/footon/toast-host";
import { AdminApiError, adminErrorText } from "@/lib/admin/api";
import { useAdmin } from "@/lib/admin/store";
import { bindOutbox, outbox } from "@/lib/gamification/outbox";

let browserQueryClient: QueryClient | undefined;

function getQueryClient() {
  const make = () =>
    new QueryClient({
      // every failed admin write says so in a toast, with the backend's reason when it gave one; a 401 sends the admin to the login instead
      mutationCache: new MutationCache({
        onError: (e) => e instanceof AdminApiError && e.code !== "unauthorized" && useAdmin.getState().fail(adminErrorText(e)),
      }),
      defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
    });
  // keep server renders isolated; reuse one cache in the browser
  if (typeof window === "undefined") return make();
  browserQueryClient ??= make();
  return browserQueryClient;
}

/**
 * Client providers for the whole app: right-to-left for every Radix primitive
 * (sliders, tabs, switches read it for direction and arrow keys), the
 * server-state cache (TanStack Query) and the celebration host. Gamification data is fetched in the browser; the
 * launch splash covers the first load.
 */
export function Providers({ children }: { children: ReactNode }) {
  const qc = getQueryClient();

  useEffect(() => {
    bindOutbox(qc);
    // predictions that failed (or were in flight when the page closed) go again
    void outbox.getState().retryFailed();
    const online = () => void outbox.getState().retryFailed();
    window.addEventListener("online", online);
    return () => window.removeEventListener("online", online);
  }, [qc]);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
    }
  }, []);

  return (
    <Direction.Provider dir="rtl">
      <QueryClientProvider client={qc}>
        {children}
        <ToastHost />
        <CelebrationHost />
      </QueryClientProvider>
    </Direction.Provider>
  );
}
