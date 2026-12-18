"use client";

/**
 * The predictions service's live hub (`/api/predictions/hubs/match`, ASP.NET SignalR), spoken over
 * Server-Sent Events through this app's `/api` proxy: the token lives in an httpOnly cookie, so the browser
 * can't open a WebSocket to the backend itself, but an event stream through the proxy carries it.
 *
 * Hub methods (found by asking the hub; there are no docs): `SubscribeMatch(matchId)`,
 * `UnsubscribeMatch(matchId)`, `SubscribeChallenge(challengeId)`, `UnsubscribeChallenge(challengeId)`.
 * What the server pushes isn't documented either, so a push is treated as "this changed": listeners
 * refetch over REST, which stays the source of truth. Every push's name is logged in development.
 *
 * One connection per tab, shared by every subscriber; it reconnects with backoff and subscribes again.
 */

const BASE = "/api/predictions/hubs/match";
const debug = (...a: unknown[]) => process.env.NODE_ENV !== "production" && console.debug("[hub]", ...a);
const RS = "\x1e"; // SignalR's record separator

export type Topic = { kind: "match" | "challenge"; id: string };
export type HubEvent = { target: string; args: unknown[] };
type Listener = (e: HubEvent) => void;

const key = (t: Topic) => `${t.kind}:${t.id}`;
const METHOD = { match: ["SubscribeMatch", "UnsubscribeMatch"], challenge: ["SubscribeChallenge", "UnsubscribeChallenge"] } as const;

const topics = new Map<string, { topic: Topic; listeners: Set<Listener> }>();
const statusListeners = new Set<() => void>();

let source: EventSource | null = null;
let token: string | null = null;
let connected = false;
let connecting = false;
let retry = 0;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let invocation = 0;
/** Bumped on every disconnect: a connect still waiting on its negotiate gives up when it changed. */
let generation = 0;
let closeTimer: ReturnType<typeof setTimeout> | undefined;

function setConnected(v: boolean) {
  if (connected === v) return;
  connected = v;
  statusListeners.forEach((l) => l());
}

async function send(message: object) {
  if (!token) return;
  await fetch(`${BASE}?id=${encodeURIComponent(token)}`, { method: "POST", body: JSON.stringify(message) + RS }).catch(() => null);
}

const invoke = (target: string, id: string) => send({ type: 1, invocationId: String(++invocation), target, arguments: [id] });

function onFrame(raw: string) {
  for (const part of raw.split(RS)) {
    if (!part) continue;
    let m: { type?: number; target?: string; arguments?: unknown[]; error?: string };
    try {
      m = JSON.parse(part);
    } catch {
      continue;
    }
    if (m.type === undefined) {
      // the handshake reply ({} when accepted): now it's safe to subscribe
      if (m.error) return drop(`handshake: ${m.error}`);
      retry = 0;
      debug("connected", [...topics.keys()]);
      setConnected(true);
      for (const { topic } of topics.values()) void invoke(METHOD[topic.kind][0], topic.id);
    } else if (m.type === 1 && m.target) {
      const e = { target: m.target, args: m.arguments ?? [] };
      debug("push", e.target, e.args);
      // pushes don't say (in a way we know) which topic they're for: every subscriber hears it and refetches
      for (const { listeners } of topics.values()) listeners.forEach((l) => l(e));
    } else if (m.type === 7) {
      drop(`closed by server ${m.error ?? ""}`); // the server closed the connection
    }
  }
}

function drop(reason = "") {
  debug("dropped", reason);
  source?.close();
  source = null;
  token = null;
  connecting = false;
  setConnected(false);
  if (!topics.size) return;
  // 1s, 2s, 4s … up to 30s, so a backend that's down isn't hammered
  const wait = Math.min(30_000, 1000 * 2 ** retry++);
  clearTimeout(retryTimer);
  retryTimer = setTimeout(connect, wait);
}

async function connect() {
  if (source || connecting || !topics.size || typeof EventSource === "undefined") return;
  connecting = true;
  const gen = generation;
  const neg = await fetch(`${BASE}/negotiate?negotiateVersion=1`, { method: "POST" })
    .then((r) => (r.ok ? (r.json() as Promise<{ connectionToken?: string }>) : null))
    .catch(() => null);
  if (gen !== generation) return; // disconnected meanwhile; a newer connect owns the connection
  if (!neg?.connectionToken || !topics.size) {
    connecting = false;
    if (topics.size) drop();
    return;
  }
  token = neg.connectionToken;
  const es = new EventSource(`${BASE}?id=${encodeURIComponent(token)}`);
  source = es;
  es.onmessage = (e) => onFrame(e.data);
  es.onerror = () => {
    if (source === es) drop(`stream error (state ${es.readyState})`);
  };
  es.onopen = () => {
    connecting = false;
    void send({ protocol: "json", version: 1 });
  };
}

function disconnect() {
  debug("disconnect");
  generation++;
  clearTimeout(retryTimer);
  source?.close();
  source = null;
  token = null;
  connecting = false;
  retry = 0;
  setConnected(false);
}

/** Listen to one match or challenge. Returns the unsubscribe. */
export function subscribe(topic: Topic, listener: Listener) {
  const k = key(topic);
  let entry = topics.get(k);
  if (!entry) {
    entry = { topic, listeners: new Set() };
    topics.set(k, entry);
    if (connected) void invoke(METHOD[topic.kind][0], topic.id);
  }
  entry.listeners.add(listener);
  clearTimeout(closeTimer);
  void connect();
  return () => {
    const e = topics.get(k);
    if (!e) return;
    e.listeners.delete(listener);
    if (e.listeners.size) return;
    topics.delete(k);
    if (connected) void invoke(METHOD[topic.kind][1], topic.id);
    // a short grace: switching tabs (or React mounting twice in development) resubscribes on the same connection
    if (!topics.size) {
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => !topics.size && disconnect(), 2000);
    }
  };
}

/** For `useSyncExternalStore`: whether pushes are arriving right now. */
export const hubStatus = {
  subscribe(l: () => void) {
    statusListeners.add(l);
    return () => statusListeners.delete(l);
  },
  get: () => connected,
  getServer: () => false,
};
