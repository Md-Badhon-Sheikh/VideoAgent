import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, theme } from "../theme";
import type { Actor, ActorKind, Mood } from "../types";
import { Eye, mouthOpen } from "./parts";
import { Crowd, Person, Shadow } from "./People";
import { Audience, Hujur, signLift } from "./Mahfil";
import { Bed } from "./Home";
import { Bike, Calendar, Card, Clock, Cow, COW_NECK, Gauge, Podium, Pump, Sign, Stairs, Stake } from "./Things";

const C = theme.colors;

export interface ActorState {
  x: number;
  y: number;
  rot: number;
  scale: number;
  sx: number; // squash/stretch
  sy: number;
  opacity: number;
  mood: Mood;
  visible: boolean;
}

// Where the head is, in the actor's own drawing (before transform).
const HEAD: Record<ActorKind, { x: number; y: number }> = {
  eel: { x: 175, y: -20 },
  frog: { x: 0, y: -125 },
  fisherman: { x: 0, y: -330 },
  net: { x: 0, y: 0 },
  pad: { x: 0, y: 0 },
  person: { x: 0, y: -300 },
  crowd: { x: 0, y: -118 },
  shadow: { x: 0, y: -250 },
  cow: { x: 152, y: -205 },
  stake: { x: 0, y: -84 },
  bike: { x: -12, y: -328 },
  sign: { x: 0, y: -400 },
  card: { x: 0, y: -90 },
  calendar: { x: 0, y: -170 },
  clock: { x: 0, y: -120 },
  gauge: { x: 0, y: -150 },
  pump: { x: 0, y: -330 },
  stairs: { x: 0, y: 0 },
  podium: { x: 0, y: -200 },
  hujur: { x: 0, y: -380 },
  audience: { x: 0, y: -160 },
  sticker: { x: 0, y: 0 },
  bed: { x: -250, y: -250 },
};

export function actorState(a: Actor, frame: number, fps: number, width: number): ActorState {
  const enterAt = a.enterAt ?? 0;
  let x = a.x;
  let y = a.y;
  let rot = a.rot ?? 0;
  let sx = 1;
  let sy = 1;

  // keyframed moves, applied in order
  for (const m of a.moves ?? []) {
    if (frame < m.at) break;
    const p = interpolate(frame, [m.at, m.at + m.dur], [0, 1], { ...clamp, easing: theme.ease.jump });
    const nx = x + (m.x - x) * p;
    const ny = y + (m.y - y) * p - (m.arc ?? 0) * 4 * p * (1 - p);
    const nr = m.rot === undefined ? rot : rot + (m.rot - rot) * p;
    if (m.arc) {
      // stretch while flying, squash on landing
      const flying = p > 0 && p < 1;
      const land = frame - (m.at + m.dur);
      if (flying) {
        sy = 1 + 0.18 * Math.sin(p * Math.PI);
        sx = 1 - 0.1 * Math.sin(p * Math.PI);
      } else if (land >= 0 && land < 10) {
        const k = interpolate(land, [0, 10], [1, 0], { ...clamp, easing: theme.ease.out });
        sy = 1 - 0.22 * k;
        sx = 1 + 0.16 * k;
      }
    }
    x = nx;
    y = ny;
    rot = nr;
  }

  // entrance
  const s = spring({ frame: frame - enterAt, fps, config: theme.spring.bouncy });
  const sSmooth = spring({ frame: frame - enterAt, fps, config: theme.spring.smooth });
  let scale = a.scale ?? 1;
  let opacity = 1;
  switch (a.enter ?? "pop") {
    case "pop":
      scale *= s;
      opacity = Math.min(1, s * 2);
      break;
    case "slide-left":
      x += interpolate(sSmooth, [0, 1], [-(a.x + 350), 0]);
      break;
    case "slide-right":
      x += interpolate(sSmooth, [0, 1], [width - a.x + 350, 0]);
      break;
    case "drop":
      y += interpolate(s, [0, 1], [-(a.y + 300), 0]);
      break;
    case "rise":
      y += interpolate(sSmooth, [0, 1], [220, 0]);
      opacity = Math.min(1, sSmooth * 1.6);
      break;
    case "none":
      break;
  }

  // exit: faster than the entrance
  if (a.exitAt !== undefined && frame >= a.exitAt) {
    const e = interpolate(frame, [a.exitAt, a.exitAt + 9], [1, 0], { ...clamp, easing: theme.ease.in });
    scale *= e;
    opacity *= e;
  }

  let mood: Mood = "idle";
  for (const m of a.moods ?? []) if (frame >= m.at) mood = m.mood;

  return { x, y, rot, scale, sx, sy, opacity, mood, visible: frame >= enterAt && opacity > 0.01 };
}

// A point of the actor's own drawing, in frame coordinates.
export function toGlobal(a: Actor, st: ActorState, px: number, py: number): { x: number; y: number } {
  const flip = a.flip ? -1 : 1;
  const lx = px * flip * st.scale * st.sx;
  const ly = py * st.scale * st.sy;
  const r = (st.rot * Math.PI) / 180;
  return { x: st.x + lx * Math.cos(r) - ly * Math.sin(r), y: st.y + lx * Math.sin(r) + ly * Math.cos(r) };
}

export function headPosition(a: Actor, st: ActorState): { x: number; y: number } {
  const h = HEAD[a.kind];
  return toGlobal(a, st, h.x, h.y);
}

// ---------- characters (drawn in local coordinates) ----------

const Eel: React.FC<{ frame: number; mood: Mood; talking: boolean }> = ({ frame, mood, talking }) => {
  const len = 400;
  const n = 28;
  const top: string[] = [];
  const bottom: string[] = [];
  const speed = mood === "laugh" || mood === "shock" ? 2.2 : 5;
  for (let i = 0; i <= n; i++) {
    const u = i / n; // 0 tail .. 1 head
    const x = -len / 2 + u * len;
    const amp = 22 * (1 - u) ** 1.4;
    const y = Math.sin(u * 6 - frame / speed) * amp;
    const w = u < 0.85 ? 8 + 26 * Math.min(1, u * 2.2) : 34 * Math.sqrt(Math.max(0, (1 - u) / 0.15));
    top.push(`${x},${y - w}`);
    bottom.unshift(`${x},${y + w}`);
  }
  const tailY = Math.sin(-frame / speed) * 22;
  const open = mouthOpen(frame, talking) * 14;
  return (
    <g>
      <path d={`M ${-len / 2 + 4} ${tailY} L ${-len / 2 - 36} ${tailY - 26} L ${-len / 2 - 30} ${tailY + 26} Z`}
        fill={C.eelDark} stroke={C.ink} strokeWidth={4} strokeLinejoin="round" />
      <polygon points={[...top, ...bottom].join(" ")} fill={C.eel} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
      {Array.from({ length: 7 }).map((_, i) => {
        const u = 0.18 + i * 0.09;
        const x = -len / 2 + u * len;
        const y = Math.sin(u * 6 - frame / speed) * 22 * (1 - u) ** 1.4;
        return <circle key={i} cx={x} cy={y - 6 + (i % 2) * 10} r={4} fill={C.eelDark} />;
      })}
      {/* pink tuft on the head */}
      <circle cx={160} cy={-38} r={9} fill="#F28DB2" stroke={C.ink} strokeWidth={3} />
      <Eye x={172} y={-12} r={16} mood={mood} frame={frame} look={1} />
      {open > 1 ? (
        <ellipse cx={196} cy={12} rx={8} ry={open / 2 + 2} fill="#7A1F2B" stroke={C.ink} strokeWidth={3} />
      ) : (
        <path d="M 186 12 Q 196 18 204 10" stroke={C.ink} strokeWidth={4} fill="none" strokeLinecap="round" />
      )}
    </g>
  );
};

const Frog: React.FC<{ frame: number; mood: Mood; talking: boolean }> = ({ frame, mood, talking }) => {
  const breathe = 1 + Math.sin(frame / 14) * 0.025;
  const open = mouthOpen(frame, talking);
  return (
    <g>
      <g transform={`scale(${1 / breathe} ${breathe})`}>
        {/* back legs */}
        <ellipse cx={-62} cy={-18} rx={34} ry={20} fill={C.frogDark} stroke={C.ink} strokeWidth={4} />
        <ellipse cx={62} cy={-18} rx={34} ry={20} fill={C.frogDark} stroke={C.ink} strokeWidth={4} />
        <ellipse cx={0} cy={-58} rx={82} ry={60} fill={C.frog} stroke={C.ink} strokeWidth={5} />
        <ellipse cx={0} cy={-40} rx={50} ry={34} fill={C.frogBelly} />
        {/* front feet */}
        <path d="M -40 -4 l -14 4 m 14 -4 l 0 6 m 0 -6 l 12 4" stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
        <path d="M 40 -4 l -12 4 m 12 -4 l 0 6 m 0 -6 l 14 4" stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
        {/* eye bumps */}
        <circle cx={-40} cy={-112} r={30} fill={C.frog} stroke={C.ink} strokeWidth={5} />
        <circle cx={40} cy={-112} r={30} fill={C.frog} stroke={C.ink} strokeWidth={5} />
        <Eye x={-40} y={-114} r={20} mood={mood} frame={frame} />
        <Eye x={40} y={-114} r={20} mood={mood} frame={frame} />
        {open > 0.05 ? (
          <path d={`M -42 -76 Q 0 ${-76 + 10 + open * 30} 42 -76 Q 0 -66 -42 -76 Z`} fill="#8A2232" stroke={C.ink} strokeWidth={4} />
        ) : mood === "sweat" || mood === "cry" ? (
          <path d="M -30 -64 Q 0 -80 30 -64" stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" />
        ) : (
          <path d="M -42 -76 Q 0 -54 42 -76" stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" />
        )}
        <circle cx={-56} cy={-78} r={9} fill="#F49AB0" opacity={0.7} />
        <circle cx={56} cy={-78} r={9} fill="#F49AB0" opacity={0.7} />
      </g>
    </g>
  );
};

const Fisherman: React.FC<{ frame: number; mood: Mood; talking: boolean }> = ({ frame, mood, talking }) => {
  const open = mouthOpen(frame, talking);
  const sway = Math.sin(frame / 20) * 2;
  return (
    <g>
      {/* legs */}
      <rect x={-34} y={-46} width={20} height={46} rx={6} fill={C.skin} stroke={C.ink} strokeWidth={4} />
      <rect x={14} y={-46} width={20} height={46} rx={6} fill={C.skin} stroke={C.ink} strokeWidth={4} />
      <g transform={`rotate(${sway} 0 -100)`}>
        {/* checked lungi */}
        <defs>
          <pattern id="lungi" width="26" height="26" patternUnits="userSpaceOnUse">
            <rect width="26" height="26" fill={C.lungiA} />
            <rect width="13" height="26" fill={C.lungiB} opacity={0.55} />
            <rect width="26" height="13" fill={C.lungiB} opacity={0.55} />
          </pattern>
        </defs>
        <path d="M -60 -170 L 60 -170 L 66 -40 L -66 -40 Z" fill="url(#lungi)" stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
        {/* vest */}
        <path d="M -58 -272 Q 0 -290 58 -272 L 62 -166 L -62 -166 Z" fill={C.shirt} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
        {/* arms */}
        <path d="M -58 -262 Q -92 -210 -78 -160" stroke={C.ink} strokeWidth={26} fill="none" strokeLinecap="round" />
        <path d="M -58 -262 Q -92 -210 -78 -160" stroke={C.skin} strokeWidth={18} fill="none" strokeLinecap="round" />
        <path d="M 58 -262 Q 92 -210 78 -160" stroke={C.ink} strokeWidth={26} fill="none" strokeLinecap="round" />
        <path d="M 58 -262 Q 92 -210 78 -160" stroke={C.skin} strokeWidth={18} fill="none" strokeLinecap="round" />
        {/* red gamchha */}
        <path d="M -50 -278 Q 0 -250 52 -280 L 60 -230 Q 40 -240 30 -262 Q 0 -246 -46 -262 Z" fill={C.gamchha} stroke={C.ink} strokeWidth={4} />
        {/* head */}
        <circle cx={0} cy={-322} r={46} fill={C.skin} stroke={C.ink} strokeWidth={5} />
        <Eye x={-17} y={-330} r={12} mood={mood} frame={frame} />
        <Eye x={17} y={-330} r={12} mood={mood} frame={frame} />
        <path d="M -24 -306 Q -12 -296 0 -304 Q 12 -296 24 -306 Q 12 -292 0 -298 Q -12 -292 -24 -306 Z" fill={C.ink} />
        {open > 0.05 && <ellipse cx={0} cy={-290} rx={11} ry={4 + open * 9} fill="#5A1820" stroke={C.ink} strokeWidth={3} />}
        {/* conical hat */}
        <path d="M -86 -346 Q 0 -364 86 -346 L 0 -432 Z" fill={C.hat} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
        <path d="M -40 -364 L 0 -432 M 40 -364 L 0 -432 M 0 -356 L 0 -432" stroke={C.hatDark} strokeWidth={3} />
      </g>
    </g>
  );
};

const Pad: React.FC = () => (
  <g>
    <path d="M -130 6 A 130 26 0 1 0 130 6 L 24 -2 Z" fill={C.lily} stroke={C.ink} strokeWidth={4} strokeLinejoin="round" />
    <path d="M -90 8 L 10 4 M -40 22 L 10 4 M 60 20 L 10 4" stroke={C.lilyDark} strokeWidth={3} />
  </g>
);

const Net: React.FC<{ frame: number }> = ({ frame }) => {
  const swing = Math.sin(frame / 12) * 3;
  const rows = 6;
  return (
    <g transform={`rotate(${swing})`}>
      <line x1={0} y1={-120} x2={0} y2={0} stroke={C.ink} strokeWidth={4} />
      <path d="M -140 0 L 140 0 Q 120 200 0 240 Q -120 200 -140 0 Z" fill="rgba(255,255,255,0.12)" stroke={C.ink} strokeWidth={5} />
      {Array.from({ length: rows }).map((_, i) => {
        const t = (i + 1) / (rows + 1);
        const w = 140 * (1 - t * t);
        return <line key={`h${i}`} x1={-w} y1={t * 230} x2={w} y2={t * 230} stroke={C.ink} strokeWidth={2} opacity={0.6} />;
      })}
      {Array.from({ length: 9 }).map((_, i) => {
        const x = -120 + i * 30;
        return <path key={`v${i}`} d={`M ${x} 0 Q ${x * 0.6} 140 0 236`} stroke={C.ink} strokeWidth={2} fill="none" opacity={0.6} />;
      })}
    </g>
  );
};

// ---------- mood effects drawn around the head (global coordinates) ----------

const MoodFx: React.FC<{ mood: Mood; hx: number; hy: number; frame: number }> = ({ mood, hx, hy, frame }) => {
  if (mood === "sweat") {
    return (
      <g>
        {[0, 1, 2].map((i) => {
          const t = ((frame + i * 9) % 27) / 27;
          return <path key={i} transform={`translate(${hx - 30 + i * 30} ${hy - 70 + t * 18})`}
            d="M 0 -12 Q 8 2 0 8 Q -8 2 0 -12 Z" fill={C.tear} stroke={C.ink} strokeWidth={2.5} opacity={1 - t * 0.5} />;
        })}
      </g>
    );
  }
  if (mood === "cry") {
    return (
      <g>
        {[-1, 1].map((side) =>
          [0, 1, 2].map((i) => {
            const t = ((frame + i * 6) % 18) / 18;
            return <circle key={`${side}${i}`} cx={hx + side * (26 + t * 40)} cy={hy + t * 60} r={7} fill={C.tear} opacity={1 - t} />;
          }),
        )}
      </g>
    );
  }
  if (mood === "sleep") {
    return (
      <g>
        {[0, 1, 2].map((i) => {
          const t = ((frame + i * 20) % 60) / 60;
          return <text key={i} x={hx + 40 + t * 50} y={hy - 50 - t * 90} fontSize={34 + i * 6} fontWeight={800}
            fill={C.ink} opacity={Math.sin(t * Math.PI)} fontFamily="sans-serif">z</text>;
        })}
      </g>
    );
  }
  if (mood === "shock") {
    return (
      <g>
        {[-50, -20, 20, 50].map((a, i) => {
          const r = (a * Math.PI) / 180;
          const k = 1 + Math.sin(frame / 3 + i) * 0.1;
          return <line key={i} x1={hx + Math.sin(r) * 70} y1={hy - Math.cos(r) * 70} x2={hx + Math.sin(r) * 95 * k}
            y2={hy - Math.cos(r) * 95 * k} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />;
        })}
      </g>
    );
  }
  return null;
};

// Rope from a stake to the cow's neck; after `snapAt` it hangs in two broken pieces.
const Rope: React.FC<{ from: { x: number; y: number }; to: { x: number; y: number }; snapped: boolean; frame: number }> = (
  { from, to, snapped, frame },
) => {
  if (!snapped) {
    const mx = (from.x + to.x) / 2;
    const my = Math.max(from.y, to.y) + 40;
    return <path d={`M ${from.x} ${from.y} Q ${mx} ${my} ${to.x} ${to.y}`} stroke="#C8A165" strokeWidth={7} fill="none" strokeLinecap="round" />;
  }
  const w = Math.sin(frame / 3) * 10;
  const dx = Math.sign(from.x - to.x) || -1;
  return (
    <g stroke="#C8A165" strokeWidth={7} fill="none" strokeLinecap="round">
      <path d={`M ${from.x} ${from.y} q ${-dx * 30} 30 ${-dx * 20} 70`} />
      <path d={`M ${to.x} ${to.y} q ${dx * 40} ${20 + w} ${dx * 80} ${10 - w}`} />
    </g>
  );
};

export const ActorView: React.FC<{ actor: Actor; speaker?: string }> = ({ actor, speaker }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const st = actorState(actor, frame, fps, width);
  if (!st.visible) return null;
  const talking = speaker === actor.id;
  const talkingRider = speaker && speaker.startsWith(`${actor.id}.`) ? Number(speaker.slice(actor.id.length + 1)) : -1;
  const moving = (actor.moves ?? []).some((m) => frame >= m.at && frame < m.at + m.dur);
  const flip = actor.flip ? -1 : 1;
  // idle float + emotion shake
  const shake = actor.kind === "hujur" || actor.kind === "audience" || actor.kind === "bed" ? 0
    : st.mood === "laugh" || st.mood === "shock" ? Math.sin(frame * 1.7) * 4
    : st.mood === "shiver" ? Math.sin(frame * 3.1) * 3 : 0;
  const local = frame - (actor.enterAt ?? 0);
  let level = actor.level ?? 1;
  if (actor.levelTo !== undefined && actor.levelAt !== undefined) {
    const k = interpolate(frame, [actor.levelAt, actor.levelAt + fps * 0.9], [0, 1], { ...clamp, easing: theme.ease.inOut });
    level += (actor.levelTo - level) * k;
  }
  const neck = actor.kind === "cow" ? toGlobal(actor, st, COW_NECK.x, COW_NECK.y) : null;
  const float = actor.kind === "eel" ? Math.sin(frame / 16) * 6 : (actor.onPad || actor.kind === "pad") && !(actor.moves ?? []).some((m) => frame >= m.at)
    ? Math.sin(frame / 10) * 4 : 0;
  const head = headPosition(actor, st);
  return (
    <svg width={width} height={1920} viewBox={`0 0 ${width} 1920`} style={{ position: "absolute", overflow: "visible" }}>
      {neck && actor.rope && (
        <Rope from={actor.rope} to={{ x: neck.x + shake, y: neck.y }} snapped={actor.snapAt !== undefined && frame >= actor.snapAt} frame={frame} />
      )}
      <g opacity={st.opacity}
        transform={`translate(${st.x + shake} ${st.y + float}) rotate(${st.rot}) scale(${flip * st.scale * st.sx} ${st.scale * st.sy})`}>
        {actor.kind === "eel" && <Eel frame={frame} mood={st.mood} talking={talking} />}
        {actor.kind === "frog" && <Frog frame={frame} mood={st.mood} talking={talking} />}
        {actor.kind === "pad" && <Pad />}
        {actor.kind === "fisherman" && <Fisherman frame={frame} mood={st.mood} talking={talking} />}
        {actor.kind === "net" && <Net frame={frame} />}
        {actor.kind === "person" && <Person look={actor.look} poses={actor.poses} mood={st.mood} frame={frame} talking={talking} />}
        {actor.kind === "crowd" && <Crowd count={actor.count} mood={st.mood} frame={frame} />}
        {actor.kind === "shadow" && <Shadow frame={frame} mood={st.mood} />}
        {actor.kind === "cow" && <Cow frame={frame} mood={st.mood} running={moving} />}
        {actor.kind === "stake" && <Stake />}
        {actor.kind === "bike" && (
          <Bike frame={frame} mood={st.mood} spinning={moving || !!actor.spin} light={actor.light} riders={actor.riders} talkingRider={talkingRider} />
        )}
        {actor.kind === "sign" && <Sign text={actor.text} stamp={actor.stamp} />}
        {actor.kind === "card" && <Card text={actor.text} stamp={actor.stamp} stampAt={actor.stampAt} frame={frame} fps={fps} />}
        {actor.kind === "calendar" && <Calendar text={actor.text} stamp={actor.stamp} pages={actor.pages} local={local} />}
        {actor.kind === "clock" && <Clock hour={Number(actor.text ?? 3)} frame={frame} />}
        {actor.kind === "gauge" && <Gauge level={level} text={actor.text} />}
        {actor.kind === "pump" && <Pump />}
        {actor.kind === "stairs" && <Stairs labels={actor.labels} />}
        {actor.kind === "podium" && <Podium />}
        {actor.kind === "hujur" && <Hujur look={actor.look} poses={actor.poses} mood={st.mood} frame={frame} talking={talking} podium={actor.podium} />}
        {actor.kind === "bed" && <Bed frame={frame} mood={st.mood} wetAt={actor.wetAt} />}
        {actor.kind === "audience" && <Audience count={actor.count} mood={st.mood} frame={frame} signs={actor.text} signK={signLift(actor, frame, fps)} />}
      </g>
      <g opacity={st.opacity}>
        <MoodFx mood={st.mood} hx={head.x + shake} hy={head.y + float} frame={frame} />
      </g>
    </svg>
  );
};
