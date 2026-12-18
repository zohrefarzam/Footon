import { EmptyState } from "@/components/footon/empty-state";
import { Card, CardRow } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";

export type Friend = { id: string; username: string; name?: string; club?: { name: string; logo?: string } };

/** Profile's Friends tab: one divided card, one row per friend (initial, name, @username, favourite club). */
export function FriendList({ friends }: { friends: Friend[] }) {
  if (!friends.length)
    return <EmptyState title="هنوز دوستی اینجا نیست" body="یک چالش بساز و دوستانت را دعوت کن." action={{ label: "ساختن چالش", href: "/challenges/new" }} />;

  return (
    <section aria-labelledby="friends-title" className="flex flex-col gap-2">
      <h2 id="friends-title" className="px-1 text-[13px] font-medium text-muted-foreground">
        {formatNumber(friends.length)} دوست
      </h2>
      <Card className="overflow-hidden">
        <ul>
          {friends.map((f) => {
            const name = f.name?.trim() || f.username;
            return (
              <li key={f.id}>
                <CardRow>
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-3 font-display text-base font-bold" aria-hidden="true">
                    {name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold">{name}</p>
                    {name !== f.username && (
                      <p dir="ltr" lang="en" className="truncate text-end font-mono text-[11px] font-medium text-muted-foreground">
                        @{f.username}
                      </p>
                    )}
                  </div>
                  {f.club && (
                    <span className="flex max-w-[40%] shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                      {f.club.logo && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={f.club.logo} alt="" className="size-5 object-contain" />
                      )}
                      <span className="truncate">{f.club.name}</span>
                    </span>
                  )}
                </CardRow>
              </li>
            );
          })}
        </ul>
      </Card>
    </section>
  );
}
