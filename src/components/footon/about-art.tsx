const C = {
  ground: "#0B1E17",
  panel: "#11281F",
  panel2: "#183327",
  line: "#224236",
  lineStrong: "#284A3C",
  ink: "#04170E",
  ball: "#F3F8F4",
  ballShade: "#C9D4CE",
  lime: "#43B883",
  limeShade: "#2E8F63",
  amber: "#FFA83E",
  gold: "#F5C451",
  goldShade: "#C99A2E",
  muted: "#9DB1A6",
};

/** The stadium at night behind the About hero: curved stands, crowd dots, floodlights and the pitch. Decorative. */
export function AboutStadiumArt({ className }: { className?: string }) {
  const tiers = [88, 98, 108];
  const crowd = ["#9DB1A6", "#62786D", "#9DB1A6", "#43B883", "#62786D", "#F5C451"];
  return (
    <svg viewBox="0 0 390 156" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={className}>
      {/* floodlight cones, flat and faint */}
      <path d="M26 33 154 156H0Z" fill={C.ball} opacity="0.035" />
      <path d="M364 33 236 156h154Z" fill={C.ball} opacity="0.035" />

      {/* the far stand */}
      <path d="M0 78Q195 6 390 78v38Q195 62 0 116Z" fill="#0E241B" />
      {tiers.map((edge, r) => (
        <path key={edge} d={`M0 ${edge} Q195 ${edge - 66} 390 ${edge}`} fill="none" stroke={r === 0 ? C.line : "#1B382B"} strokeWidth="1.3" />
      ))}
      {tiers.flatMap((edge, r) =>
        Array.from({ length: 13 }, (_, i) => {
          const t = (i + 0.5) / 13;
          const x = 390 * t;
          const y = (1 - t) * (1 - t) * edge + 2 * (1 - t) * t * (edge - 66) + t * t * edge;
          return <circle key={`${edge}-${i}`} cx={x} cy={y} r={r === 1 ? 1.7 : 1.4} fill={crowd[(i + r * 2) % crowd.length]} opacity={r === 1 ? 0.85 : 0.6} />;
        }),
      )}
      <path d="M0 76Q195 4 390 76" fill="none" stroke={C.lineStrong} strokeWidth="2" />

      {/* floodlight towers */}
      <g stroke={C.line} strokeWidth="3" strokeLinecap="round">
        <path d="M34 114V39" />
        <path d="M356 114V39" />
      </g>
      <rect x="22" y="26" width="26" height="13" rx="3.5" fill={C.panel} stroke={C.lineStrong} strokeWidth="1.4" />
      <rect x="342" y="26" width="26" height="13" rx="3.5" fill={C.panel} stroke={C.lineStrong} strokeWidth="1.4" />
      {[29, 35, 41].map((x) => (
        <circle key={x} cx={x} cy="32.5" r="1.7" fill={C.ball} />
      ))}
      {[349, 355, 361].map((x) => (
        <circle key={x} cx={x} cy="32.5" r="1.7" fill={C.ball} />
      ))}

      {/* scoreboard hanging at the back */}
      <rect x="163" y="8" width="64" height="25" rx="8" fill={C.ground} stroke={C.lineStrong} strokeWidth="1.4" />
      <circle cx="175" cy="17" r="2.4" fill={C.amber} />
      <rect x="182" y="14" width="34" height="3" rx="1.5" fill={C.muted} opacity="0.65" />
      <rect x="182" y="21" width="22" height="3" rx="1.5" fill={C.lineStrong} />

      {/* the pitch */}
      <path d="M0 114Q195 66 390 114v42H0Z" fill="#0D2C1D" />
      <path d="M0 114Q195 66 390 114v8Q195 74 0 122Z" fill="#103423" />
      <path d="M0 132Q195 84 390 132v8Q195 92 0 140Z" fill="#103423" />
      <path d="M0 118Q195 70 390 118" fill="none" stroke={C.ball} strokeWidth="1.4" opacity="0.14" />
      <path d="M195 94V156" stroke={C.ball} strokeWidth="1.4" opacity="0.11" />
      <ellipse cx="195" cy="124" rx="34" ry="12" fill="none" stroke={C.ball} strokeWidth="1.4" opacity="0.12" />
      <path d="M0 150Q13 148 18 142M390 150Q377 148 372 142" fill="none" stroke={C.ball} strokeWidth="1.4" opacity="0.12" />
    </svg>
  );
}

/** A minimal match-ball tile for the Profile → About shortcut. Decorative. */
export function AboutShortcutArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 56" aria-hidden="true" className={className}>
      <defs>
        <clipPath id="about-shortcut-ball">
          <circle cx="28" cy="30" r="13" />
        </clipPath>
      </defs>
      <rect x="0.75" y="0.75" width="54.5" height="54.5" rx="15.25" fill={C.panel} stroke={C.lineStrong} strokeWidth="1.5" />
      <path d="M4 43Q28 26 52 43" fill="none" stroke={C.lineStrong} strokeWidth="2" strokeLinecap="round" />
      <path d="M28 23V49" stroke={C.line} strokeWidth="1.4" strokeDasharray="2 4" strokeLinecap="round" opacity="0.7" />
      <g clipPath="url(#about-shortcut-ball)">
        <circle cx="28" cy="30" r="13" fill={C.ball} />
        <path d="M44 34A17 17 0 0 1 22 48L46 46Z" fill={C.ballShade} />
        <polygon points="28,23.6 33.4,27.5 31.3,33.8 24.7,33.8 22.6,27.5" fill={C.ink} />
        <g stroke={C.ink} strokeWidth="1.8" strokeLinecap="round">
          <path d="M28 23.6V17M22.6 27.5 17.2 25.3M33.4 27.5 38.8 25.3M24.7 33.8 21.7 39M31.3 33.8 34.3 39" />
        </g>
      </g>
      <circle cx="28" cy="30" r="13" fill="none" stroke={C.ink} strokeWidth="2.4" />
      <path d="M43 11.5c.5 3 1.6 4.1 4.5 4.5-2.9.5-4 1.6-4.5 4.5-.5-2.9-1.6-4-4.5-4.5 2.9-.4 4-1.5 4.5-4.5Z" fill={C.lime} />
    </svg>
  );
}

export type FeatureKind = "live" | "friends" | "trophy" | "fair";

/** Four small sticker-style illustrations for the "what is Lucky Fan" tiles. Decorative; the title says what they mean. */
export function FeatureArt({ kind }: { kind: FeatureKind }) {
  return (
    <svg viewBox="0 0 56 56" aria-hidden="true" className="size-14">
      <rect width="56" height="56" rx="16" fill={C.panel} />
      {kind === "live" && (
        <>
          <path d="M8 22c-3 5-3 11 0 16M48 22c3 5 3 11 0 16" fill="none" stroke={C.amber} strokeWidth="3" strokeLinecap="round" />
          <circle cx="28" cy="30" r="13" fill={C.ball} stroke={C.ink} strokeWidth="2.5" />
          <path d="M28 24.5 32.8 28l-1.8 5.5h-6L23.2 28Z" fill={C.ink} />
          <g stroke={C.ink} strokeWidth="2" strokeLinecap="round">
            <path d="M28 24.5 28 18.5M23.2 28l-5-3.2M32.8 28l5-3.2M25 33.5l-3 5M31 33.5l3 5" />
          </g>
          <path d="M28 43.8a13 13 0 0 0 10.6-5.5" fill="none" stroke={C.ballShade} strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {kind === "friends" && (
        <>
          <path d="M11 12h24a7 7 0 0 1 7 7v6a7 7 0 0 1-7 7H21l-6 5v-5h-4a7 7 0 0 1-7-7v-6a7 7 0 0 1 7-7Z" fill={C.panel2} stroke={C.lineStrong} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="16" cy="22" r="2" fill={C.muted} />
          <circle cx="24" cy="22" r="2" fill={C.muted} />
          <circle cx="32" cy="22" r="2" fill={C.muted} />
          <path d="M20 23h29a7 7 0 0 1 7 7v5a7 7 0 0 1-7 7h-2v5l-6-5H33a7 7 0 0 1-7-7v-5" fill={C.lime} stroke={C.ink} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="32" cy="32.5" r="2" fill={C.ink} />
          <circle cx="40" cy="32.5" r="2" fill={C.ink} />
          <circle cx="48" cy="32.5" r="2" fill={C.ink} />
        </>
      )}
      {kind === "trophy" && (
        <>
          <path d="M20 13h16v7h-3v10h-4v8h6v4H21v-4h6v-8h-4V20h-3Z" fill={C.gold} stroke={C.ink} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M33 20h-4v10h4Z" fill={C.goldShade} opacity="0.75" />
          <path d="M20 17h-6v4c0 4 3 7 7 7M36 17h6v4c0 4-3 7-7 7" fill="none" stroke={C.gold} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M28 18.5 29.4 21.5l3.3.4-2.4 2.3.6 3.2-2.9-1.6-2.9 1.6.6-3.2-2.4-2.3 3.3-.4Z" fill={C.ink} />
          <rect x="19" y="40" width="18" height="4" rx="2" fill={C.goldShade} />
        </>
      )}
      {kind === "fair" && (
        <>
          <path d="M28 9 43 15v12c0 9-6 15.5-15 19-9-3.5-15-10-15-19V15Z" fill={C.panel2} stroke={C.lineStrong} strokeWidth="2" strokeLinejoin="round" />
          <path d="M28 9 43 15v12c0 9-6 15.5-15 19Z" fill="#1F3D30" opacity="0.7" />
          <path d="m19.5 28 6 6 11-12" fill="none" stroke={C.lime} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}
