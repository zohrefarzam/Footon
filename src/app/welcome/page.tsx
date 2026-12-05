import { Suspense } from "react";
import type { Metadata } from "next";

import { onboarding } from "@/lib/mock-data";
import { OnboardingFlow } from "./onboarding-flow";

export const metadata: Metadata = {
  title: "به لاکی فن خوش اومدی",
};

/** Reads the query string (runtime data), so it lives inside a Suspense boundary. */
async function Flow({ searchParams }: { searchParams: PageProps<"/welcome">["searchParams"] }) {
  const { next } = await searchParams;
  // after onboarding, go where the player was headed (an invite link): only a path on this app, never another site
  const path = typeof next === "string" ? next : "";
  const after = path.startsWith("/") && !path.startsWith("//") && !/^\/(welcome|login)(\/|\?|$)/.test(path) ? path : "/";
  return <OnboardingFlow data={onboarding} after={after} />;
}

/** First run: brand splash, then three steps (try a question, pick clubs, claim coins). */
export default function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  return (
    <main className="min-h-dvh bg-background">
      <Suspense fallback={null}>
        <Flow searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
