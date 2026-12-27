import { AppShell } from "@/components/footon/app-shell";
import { BackButton } from "@/components/footon/back-button";
import { StarterMissionList, WeeklyMissionList } from "@/components/footon/gamification/quests";

/**
 * Missions from `/wallet/missions`: the first week's starter missions and this
 * week's missions. Reached from Home's quests tile. No lime CTA: missions move
 * by playing.
 */
export default function QuestsPage() {
  return (
    <AppShell className="pt-3.5">
      <header className="flex items-center gap-3">
        <BackButton href="/" />
        <h1 className="text-[22px] leading-tight font-bold">مأموریت‌ها</h1>
      </header>
      <StarterMissionList title="هفتهٔ اول" />
      <WeeklyMissionList title="این هفته" feature="weeklyQuests" />
    </AppShell>
  );
}
