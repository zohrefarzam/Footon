"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Plus, X } from "lucide-react";

import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { COSTS, formatCoins } from "@/lib/economy";
import { cn } from "@/lib/utils";
import { YOU_INITIAL } from "@/lib/mock-data";
import { Coin } from "./coin";
import { formatNumber } from "@/lib/format";

type Member = { name: string; initial: string; you?: boolean };
type Answer = "yes" | "no";
export type FriendQuestion = { id: string; from: string; initial: string; text: string; closes: string; you?: boolean; yourCall?: Answer };
export type ChatData = {
  messages: { from: string; initial: string; text: string; you?: boolean }[];
  questions: FriendQuestion[];
  reactions: string[];
};

type Item = { kind: "msg"; from: string; initial: string; text: string; you?: boolean } | ({ kind: "q" } & FriendQuestion);

const MAX_Q = 60;

/** A friend's (or your) Yes/No question inline in the thread. Answering records your pick. */
function QuestionItem({ q }: { q: FriendQuestion }) {
  const [pick, setPick] = useState<Answer | undefined>(q.yourCall);
  const answered = q.you || pick;
  return (
    // in RTL friends sit on the left (avatar at the outer edge) and your own questions on the right
    <div className={cn("flex items-start gap-2", !q.you && "flex-row-reverse")}>
      {!q.you && (
        <Avatar className="size-[26px]">
          <AvatarFallback className="bg-surface-3">{q.initial}</AvatarFallback>
        </Avatar>
      )}
      <div
        className={cn(
          "flex flex-1 items-center gap-2.5 rounded-[16px] border py-2.5 ps-3 pe-2.5",
          q.you ? "max-w-[88%] border-primary-line bg-primary-soft" : "border-line-strong bg-surface-2",
        )}
      >
        <div className="min-w-0 flex-1">
          <p className="text-[11px] text-muted-foreground">
            {q.you ? "تو پرسیدی" : `${q.from} می‌پرسه`} • تا {q.closes}
          </p>
          <p className="mt-0.5 text-sm font-semibold">{q.text}</p>
        </div>
        {answered ? (
          <span className="shrink-0 rounded-full border border-primary-line bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">
            {q.you ? "نظر تو" : "تو"}: {(q.you ? q.yourCall : pick) === "yes" ? "بله" : "نه"}
          </span>
        ) : (
          <>
            <Button size="sm" className="h-[34px] rounded-sm" onClick={() => setPick("yes")} aria-label={`بله به ${q.text}`}>
              بله
            </Button>
            <Button size="sm" variant="secondary" className="h-[34px] rounded-sm border-0" onClick={() => setPick("no")} aria-label={`نه به ${q.text}`}>
              نه
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * The league's chat as a match-page section: who's watching, the thread (yours
 * right in soft-lime), friends' questions as inline Yes/No cards, quick
 * reactions, and a composer pinned to the bottom of the screen. The + turns the
 * composer into "ask a prediction": a short question and your own Yes / No.
 */
export function LeagueChat({
  chat,
  members,
  closes = "دقیقهٔ ۹۰",
  onSend,
  pinned,
  pinnedKey,
}: {
  chat: ChatData;
  members: Member[];
  closes?: string;
  /** The live question, kept at the end of the thread (the newest thing in it). */
  pinned?: React.ReactNode;
  /** Changes when the pinned item does (a new question, its result): the thread follows it like a new message. */
  pinnedKey?: string;
  /** Backend: messages come from `chat` (the server's thread) and go out through here. Friends' questions are off. Resolves false when it didn't send. */
  onSend?: (text: string) => Promise<boolean>;
}) {
  const live = !!onSend;
  const endRef = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<Item[]>(() => [
    ...chat.messages.map((m) => ({ kind: "msg" as const, ...m })),
    ...chat.questions.map((q) => ({ kind: "q" as const, ...q })),
  ]);
  const [text, setText] = useState("");
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState("");
  const [call, setCall] = useState<Answer | undefined>();
  const [seq, setSeq] = useState(0);
  const askRef = useRef<HTMLInputElement>(null);
  const all = live ? chat.messages.map((m) => ({ kind: "msg" as const, ...m })) : items;

  // follow the thread only when a message arrives, never on opening the tab (that threw the page to the bottom)
  const shown = useRef<number | null>(null);
  useEffect(() => {
    if (shown.current !== null && all.length > shown.current) endRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    shown.current = all.length;
  }, [all.length]);
  const pinnedSeen = useRef(pinnedKey);
  useEffect(() => {
    if (pinnedKey && pinnedKey !== pinnedSeen.current) endRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    pinnedSeen.current = pinnedKey;
  }, [pinnedKey]);
  useEffect(() => {
    if (asking) askRef.current?.focus();
  }, [asking]);

  const send = (t: string) => {
    const v = t.trim();
    if (!v) return;
    if (onSend) {
      void onSend(v).then((ok) => ok && setText(""));
      return;
    }
    setItems((xs) => [...xs, { kind: "msg", from: "تو", initial: YOU_INITIAL, text: v, you: true }]);
    setText("");
  };
  const post = () => {
    const v = question.trim();
    if (!v || !call) return;
    setItems((xs) => [...xs, { kind: "q", id: `mine-${seq}`, from: "تو", initial: YOU_INITIAL, text: /[?؟]$/.test(v) ? v : `${v}؟`, closes, you: true, yourCall: call }]);
    setSeq((n) => n + 1);
    setQuestion("");
    setCall(undefined);
    setAsking(false);
  };

  return (
    <section aria-label="چت لیگ" className="flex min-h-[calc(100dvh-180px)] flex-col">
      <div className="flex items-center gap-2 pb-3">
        <AvatarGroup className="[&>[data-slot=avatar]]:ring-background">
          {members.map((m) => (
            <Avatar key={m.name} className="size-[22px]">
              <AvatarFallback className={cn("text-[10px]", m.you && "bg-primary text-primary-foreground")}>{m.initial}</AvatarFallback>
            </Avatar>
          ))}
        </AvatarGroup>
        <span className="text-xs text-muted-foreground">{formatNumber(members.length)} نفر در لیگ</span>
      </div>

      <div className="flex flex-1 flex-col pb-3" aria-live="polite">
        <div aria-hidden="true" className="mt-auto" />
        {all.map((it, i) => {
          // a run = messages in a row from one sender: the name once on top, the avatar once at the bottom
          const prev = all[i - 1];
          const next = all[i + 1];
          const same = (o: Item | undefined) => !!o && o.kind === "msg" && it.kind === "msg" && o.from === it.from && !!o.you === !!it.you;
          const first = !same(prev);
          const last = !same(next);
          const gap = i === 0 ? "" : first ? "mt-3" : "mt-1";
          if (it.kind === "q") return <div key={it.id} className={i === 0 ? "" : "mt-3"}><QuestionItem q={it} /></div>;
          return it.you ? (
            <p
              key={i}
              className={cn(
                // your messages sit on the start (right in RTL), friends' on the end
                "me-auto max-w-[80%] rounded-[16px] border border-primary/55 bg-primary/30 px-3 py-2 text-sm text-foreground",
                last && "rounded-es-[4px]",
                gap,
              )}
            >
              <span className="sr-only">تو: </span>
              {it.text}
            </p>
          ) : (
            <div key={i} className={cn("flex flex-row-reverse items-end gap-2", gap)}>
              {last ? (
                <Avatar className="size-[28px]">
                  <AvatarFallback className="bg-surface-3 text-[11px]">{it.initial}</AvatarFallback>
                </Avatar>
              ) : (
                <span aria-hidden="true" className="w-[28px] shrink-0" />
              )}
              <div className="flex max-w-[80%] flex-col items-start gap-1">
                {first && (
                  <span dir="auto" className="max-w-full truncate ps-1 text-xs font-semibold text-muted-foreground">
                    {it.from}
                  </span>
                )}
                <p className={cn("rounded-[16px] border border-line-strong bg-surface-2 px-3 py-2 text-sm", last && "rounded-ee-[4px]")}>
                  {!first && <span className="sr-only">{it.from}: </span>}
                  {it.text}
                </p>
              </div>
            </div>
          );
        })}
        {pinned && <div className={all.length ? "mt-4" : ""}>{pinned}</div>}
        <div ref={endRef} className="scroll-mb-40" />
      </div>

      <div className="sticky bottom-0 -mx-5 flex flex-col gap-2.5 border-t border-line bg-background px-5 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {asking ? (
          <form
            className="animate-in-up flex flex-col gap-2.5"
            aria-label="یک پیش‌بینی بپرس"
            onSubmit={(e) => {
              e.preventDefault();
              post();
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-muted-foreground">از لیگ بپرس • تا {closes}</span>
              <Button type="button" variant="ghost" size="icon-sm" aria-label="بستن سؤال" onClick={() => setAsking(false)}>
                <X />
              </Button>
            </div>
            <div className="relative">
              <label htmlFor="ask-input" className="sr-only">
                سؤال تو
              </label>
              <input
                ref={askRef}
                id="ask-input"
                value={question}
                maxLength={MAX_Q}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="پنالتی قبل از دقیقهٔ ۶۰؟"
                className="h-11 w-full rounded-md border border-line-strong bg-surface-2 ps-3.5 pe-14 text-sm outline-none placeholder:text-subtle focus-visible:border-ring"
              />
              <span className="pointer-events-none absolute end-3.5 top-1/2 -translate-y-1/2 font-mono text-[11px] text-muted-foreground">
                {formatNumber(question.length)}/{formatNumber(MAX_Q)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span id="your-call" className="text-xs text-muted-foreground">
                نظر تو
              </span>
              <div role="radiogroup" aria-labelledby="your-call" className="flex gap-1.5">
                {(["yes", "no"] as const).map((a) => (
                  <button
                    key={a}
                    type="button"
                    role="radio"
                    aria-checked={call === a}
                    onClick={() => setCall(a)}
                    className={cn(
                      "h-9 w-14 rounded-sm border text-sm font-semibold outline-none transition-[transform,background-color,border-color,color] duration-150 ease-spring active:scale-95 focus-visible:ring-[3px] focus-visible:ring-ring/60",
                      call === a ? "border-primary-line bg-primary-soft text-primary" : "border-line-strong bg-surface-2 text-muted-foreground",
                    )}
                  >
                    {a === "yes" ? "بله" : "نه"}
                  </button>
                ))}
              </div>
              <Button type="submit" variant="soft" className="ms-auto h-9 rounded-sm px-3.5" disabled={!question.trim() || !call}>
                بفرست
                <span className="flex items-center gap-1 font-display text-[15px] font-bold">
                  {formatCoins(COSTS.chatQuestion)}
                  <Coin className="size-4 text-[8px]" />
                  <span className="sr-only">سکه</span>
                </span>
              </Button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
              {chat.reactions.map((r) => (
                <Button key={r} variant="outline" size="sm" className="h-[30px] shrink-0 text-xs text-silver" onClick={() => send(r)}>
                  {r}
                </Button>
              ))}
            </div>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                send(text);
              }}
            >
              {!live && (
                <Button type="button" variant="soft" size="icon" aria-label="از دوستانت یک پیش‌بینی بپرس" onClick={() => setAsking(true)}>
                  <Plus strokeWidth={2.4} />
                </Button>
              )}
              <label htmlFor="chat-input" className="sr-only">
                پیام
              </label>
              <input
                id="chat-input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="یک چیزی بگو…"
                className="h-11 min-w-0 flex-1 rounded-md border border-line-strong bg-surface-2 px-3.5 text-sm outline-none placeholder:text-subtle focus-visible:border-ring"
              />
              <Button type="submit" variant="secondary" size="icon" aria-label="فرستادن پیام">
                <ArrowUp />
              </Button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
