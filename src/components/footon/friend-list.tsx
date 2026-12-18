import { EmptyState } from "@/components/footon/empty-state";
import { Card, CardRow } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";

export type FriendClub = { id: number; name: string; logo?: string };
export type Friend = { id: string; username: string; name?: string; clubs: FriendClub[] };

/** Crests shown before the rest fold into «+N». */
const SHOWN = 3;

/**
 * A friend's favourite clubs as a row of overlapping crests (the first club on top), each on a light disc so dark
 * crests still read on the dark card. More than three: the first two and a «+N» disc. One `aria-label` names them all.
 */
function ClubStack({ clubs }: { clubs: FriendClub[] }) {
  const shown = clubs.length > SHOWN ? clubs.slice(0, SHOWN - 1) : clubs;
  const rest = clubs.length - shown.length;
  const names = clubs.map((c) => c.name).join("، ");
  return (
    <span role="img" aria-label={`باشگاه‌های محبوب: ${names}`} title={names} className="flex shrink-0 items-center">
      {shown.map((c, i) => (
        <span
          key={c.id}
          style={{ zIndex: shown.length - i }}
          className="relative -ms-2 flex size-8 items-center justify-center rounded-full bg-foreground/95 ring-2 ring-surface first:ms-0"
        >
          {c.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.logo} alt="" loading="lazy" className="size-[22px] object-contain" />
          ) : (
            <span className="font-display text-[11px] font-bold text-background">{c.name.slice(0, 1)}</span>
          )}
        </span>
      ))}
      {rest > 0 && (
        <span className="relative -ms-2 flex size-8 items-center justify-center rounded-full bg-surface-3 font-display text-[12px] font-bold text-muted-foreground ring-2 ring-surface">
          +{formatNumber(rest)}
        </span>
      )}
    </span>
  );
}

/** Profile's Friends tab: one divided card, one row per friend (initial, name, @username, their favourite clubs as crests). */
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
                  {f.clubs.length > 0 && <ClubStack clubs={f.clubs} />}
                </CardRow>
              </li>
            );
          })}
        </ul>
      </Card>
    </section>
  );
}
