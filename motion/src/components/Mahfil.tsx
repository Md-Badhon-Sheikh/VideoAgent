// "Mahfil" look: a waz stage with a striped canopy, fairy lights and a wooden floor,
// a big front-facing preacher behind a podium, the audience in the front row,
// and pop-up stickers (starburst, red tag, label, thought cloud, card).
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, theme } from "../theme";
import type { Actor, Look, Mood, PoseChange, Tint } from "../types";
import { actorState } from "./Actors";
import { mouthOpen } from "./parts";

const C = theme.colors;
const W = theme.layout.width;
const H = theme.layout.height;
const FONT = theme.fonts.body;
export const FLOOR_Y = 1180;

const rand = (seed: number) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};

// ---------- background ----------

const TINTS: Record<Tint, { top: string; bottom: string; glow: string; canopy: string[] }> = {
  green: { top: "#0C2F24", bottom: "#1D5743", glow: "rgba(255,236,160,0.30)", canopy: ["#1E8A5A", "#F2A21E", "#C8232C", "#FBF1D6"] },
  maroon: { top: "#2E0A10", bottom: "#6A1820", glow: "rgba(255,140,110,0.30)", canopy: ["#F2A21E", "#C8232C", "#FBF1D6", "#8E1B22"] },
  navy: { top: "#10163A", bottom: "#27317A", glow: "rgba(170,190,255,0.28)", canopy: ["#2F4FB5", "#F2A21E", "#FBF1D6", "#C8232C"] },
  sunset: { top: "#F07F22", bottom: "#FFD36B", glow: "rgba(255,255,225,0.55)", canopy: ["#1E8A5A", "#FBF1D6", "#C8232C", "#FBF1D6"] },
  night: { top: "#070B1E", bottom: "#18204A", glow: "rgba(255,230,160,0.22)", canopy: ["#1E8A5A", "#F2A21E", "#C8232C", "#FBF1D6"] },
  day: { top: "#7EC3E6", bottom: "#D8EEF6", glow: "rgba(255,255,230,0.45)", canopy: ["#1E8A5A", "#F2A21E", "#C8232C", "#FBF1D6"] },
};

const Canopy: React.FC<{ colors: string[]; frame: number }> = ({ colors, frame }) => {
  const w = 90;
  const h = 175;
  return (
    <g>
      {Array.from({ length: Math.ceil(W / w) + 1 }).map((_, i) => {
        const x = i * w;
        const dip = 34 + Math.sin(frame / 22 + i * 0.9) * 5;
        return (
          <path key={i} d={`M ${x} -10 L ${x + w} -10 L ${x + w} ${h} Q ${x + w / 2} ${h + dip} ${x} ${h} Z`}
            fill={colors[i % colors.length]} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
        );
      })}
      <rect x={0} y={-10} width={W} height={26} fill="rgba(0,0,0,0.18)" />
    </g>
  );
};

const BULBS = ["#3FA7D6", "#E84855", "#59CD90", "#FAC05E", "#B07CF0"];

const Lights: React.FC<{ frame: number }> = ({ frame }) => {
  const p0 = { x: -30, y: 232 };
  const p1 = { x: W / 2, y: 330 };
  const p2 = { x: W + 30, y: 232 };
  const at = (t: number) => ({
    x: (1 - t) ** 2 * p0.x + 2 * (1 - t) * t * p1.x + t ** 2 * p2.x,
    y: (1 - t) ** 2 * p0.y + 2 * (1 - t) * t * p1.y + t ** 2 * p2.y,
  });
  const n = 13;
  return (
    <g>
      <path d={`M ${p0.x} ${p0.y} Q ${p1.x} ${p1.y} ${p2.x} ${p2.y}`} stroke="#1B1B1B" strokeWidth={4} fill="none" opacity={0.7} />
      {Array.from({ length: n }).map((_, i) => {
        const p = at((i + 0.5) / n);
        const tw = 0.55 + 0.45 * Math.sin(frame / 6 + i * 1.3);
        const col = BULBS[i % BULBS.length];
        return (
          <g key={i}>
            <circle cx={p.x} cy={p.y + 14} r={26} fill={col} opacity={0.18 * tw} />
            <circle cx={p.x} cy={p.y + 14} r={12} fill={col} opacity={0.45 + 0.55 * tw} />
          </g>
        );
      })}
    </g>
  );
};

export const MahfilBackground: React.FC<{ tint?: Tint }> = ({ tint = "green" }) => {
  const frame = useCurrentFrame();
  const t = TINTS[tint] ?? TINTS.green;
  const id = `mah-${tint}`;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute" }}>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={t.top} />
          <stop offset="1" stopColor={t.bottom} />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={t.glow} />
          <stop offset="1" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={W} height={FLOOR_Y} fill={`url(#${id}-bg)`} />
      {tint === "sunset" && (
        <g>
          <circle cx={830} cy={470} r={150} fill="rgba(255,250,220,0.35)" />
          <circle cx={830} cy={470} r={105} fill="#FFF3CF" />
        </g>
      )}
      {tint === "night" &&
        Array.from({ length: 24 }).map((_, i) => (
          <circle key={i} cx={rand(i) * W} cy={360 + rand(i + 40) * 700} r={2 + rand(i + 7) * 3} fill="#FFF6D8"
            opacity={0.35 + 0.6 * Math.abs(Math.sin(frame / 14 + i))} />
        ))}
      <ellipse cx={W / 2} cy={760 + Math.sin(frame / 30) * 6} rx={560} ry={560} fill={`url(#${id}-glow)`} />
      {/* wooden stage floor */}
      <rect x={0} y={FLOOR_Y} width={W} height={H - FLOOR_Y} fill="#55290F" />
      {Array.from({ length: 11 }).map((_, i) => (
        <line key={i} x1={0} y1={FLOOR_Y + 40 + i * 68} x2={W} y2={FLOOR_Y + 40 + i * 68} stroke="#3E1D09" strokeWidth={5} />
      ))}
      {Array.from({ length: 22 }).map((_, i) => {
        const row = i % 11;
        const x = (rand(i + 3) * W + row * 137) % W;
        return <line key={`v${i}`} x1={x} y1={FLOOR_Y + 40 + row * 68} x2={x} y2={FLOOR_Y + 108 + row * 68} stroke="#3E1D09" strokeWidth={5} />;
      })}
      <rect x={0} y={FLOOR_Y - 6} width={W} height={12} fill="#7A4220" stroke={C.ink} strokeWidth={4} />
      <Lights frame={frame} />
      <Canopy colors={t.canopy} frame={frame} />
    </svg>
  );
};

// ---------- the preacher (big, front view) ----------
// Local origin = top centre of the podium. Everything above it is negative y.

export type HujurPose = "rest" | "finger" | "three" | "both-up" | "open" | "fist" | "cup" | "sip" | "pour" | "point" | "vip" | "puff" | "hide";

// [upper, lower] arm angles (deg): 0 = hanging down, 180 = straight up; lower adds to upper.
const ARMS: Record<HujurPose, [[number, number], [number, number]]> = {
  rest: [[12, -40], [12, -40]],
  finger: [[12, -40], [42, 148]],
  three: [[12, -40], [42, 148]],
  "both-up": [[150, 12], [150, 12]],
  open: [[48, 58], [48, 58]],
  fist: [[12, -40], [50, 135]],
  cup: [[12, -40], [28, 122]],
  sip: [[12, -40], [-20, 228]],
  vip: [[12, -40], [110, 60]],
  puff: [[12, -40], [-20, 228]],
  hide: [[12, -40], [10, 235]],
  pour: [[12, -40], [40, 70]],
  point: [[12, -40], [78, 12]],
};

function hujurPose(poses: PoseChange[] | undefined, frame: number) {
  let cur: HujurPose = "rest";
  let prev: HujurPose = "rest";
  let at = -100;
  for (const p of poses ?? []) {
    if (frame >= p.at) {
      prev = cur;
      cur = (p.pose as HujurPose) in ARMS ? (p.pose as HujurPose) : "rest";
      at = p.at <= 0 ? -100 : p.at;
    }
  }
  const t = interpolate(frame, [at, at + 8], [0, 1], { ...clamp, easing: theme.ease.out });
  const a = ARMS[prev];
  const b = ARMS[cur];
  const mix = (i: 0 | 1, j: 0 | 1) => a[i][j] + (b[i][j] - a[i][j]) * t;
  return { pose: cur, arms: [[mix(0, 0), mix(0, 1)], [mix(1, 0), mix(1, 1)]] as [[number, number], [number, number]] };
}

// rising smoke wisps from a point (global coordinates of the actor drawing)
const Smoke: React.FC<{ x: number; y: number; frame: number; n?: number; big?: boolean; side?: boolean }> = ({ x, y, frame, n = 3, big, side }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const period = big ? 40 : 30;
      const k = ((frame + (i * period) / n) % period) / period;
      const r = (big ? 22 : 12) + k * (big ? 40 : 22);
      return <circle key={i} cx={x + Math.sin(k * 5 + i) * 18 + k * (side ? 220 : 30)} cy={y - k * (side ? 50 : big ? 150 : 120)} r={r}
        fill="rgba(235,235,240,0.55)" opacity={Math.sin(k * Math.PI)} />;
    })}
  </g>
);

const lastAt = (poses: PoseChange[] | undefined, frame: number) => {
  let at = -100;
  for (const p of poses ?? []) if (frame >= p.at) at = p.at;
  return at;
};

const dirOf = (deg: number, side: number) => {
  const r = (deg * Math.PI) / 180;
  return { x: Math.sin(r) * side, y: Math.cos(r) };
};

const BigArm: React.FC<{
  side: number; upper: number; lower: number; coat: string; skin: string; hand: "open" | "finger" | "three" | "fist" | "cup" | "cig" | "hidecig";
  frame: number; cupTilt?: number;
}> = ({ side, upper, lower, coat, skin, hand, frame, cupTilt = 0 }) => {
  const sx = 190 * side;
  const sy = -200;
  const d1 = dirOf(upper, side);
  const ex = sx + d1.x * 118;
  const ey = sy + d1.y * 118;
  const d2 = dirOf(upper + lower, side);
  const hx = ex + d2.x * 112;
  const hy = ey + d2.y * 112;
  const path = `M ${sx} ${sy} L ${ex} ${ey} L ${hx} ${hy}`;
  // fingers are drawn pointing up; turn them along the forearm
  const handRot = hand === "cup" ? cupTilt : (180 - (upper + lower)) * side;
  const lip = { x: hx + Math.sin((cupTilt * Math.PI) / 180) * 82, y: hy - Math.cos((cupTilt * Math.PI) / 180) * 82 };
  return (
    <g>
      <path d={path} stroke={C.ink} strokeWidth={68} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={path} stroke={coat} strokeWidth={56} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {hand === "cup" && Math.abs(cupTilt) > 60 && (
        <path d={`M ${lip.x} ${lip.y} Q ${lip.x - 40 + Math.sin(frame / 3) * 6} ${lip.y + 160} ${lip.x - 30} ${lip.y + 640}`}
          stroke="#A0602C" strokeWidth={16} fill="none" strokeLinecap="round" opacity={0.95} />
      )}
      <g transform={`translate(${hx} ${hy}) rotate(${handRot})`}>
        {hand === "cig" && (
          <g>
            <rect x={-7} y={-104} width={14} height={66} rx={4} fill="#FAFAF5" stroke={C.ink} strokeWidth={4} />
            <rect x={-7} y={-50} width={14} height={16} rx={3} fill="#E59A3A" stroke={C.ink} strokeWidth={4} />
            <circle cx={0} cy={-106} r={8} fill="#FF5A2A" opacity={0.7 + 0.3 * Math.sin(frame / 3)} />
          </g>
        )}
        {hand === "finger" && <rect x={-9} y={-70} width={18} height={50} rx={9} fill={skin} stroke={C.ink} strokeWidth={5} />}
        {hand === "three" && [-18, 0, 18].map((fx) => (
          <rect key={fx} x={fx - 8} y={-66 + Math.abs(fx) * 0.3} width={16} height={46} rx={8} fill={skin} stroke={C.ink} strokeWidth={5} />
        ))}
        {hand === "cup" && (
          <g transform="translate(0 -46)">
            <path d="M -38 -36 L 38 -36 L 30 22 Q 0 32 -30 22 Z" fill="#FFFFFF" stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
            <path d="M 36 -22 Q 62 -20 56 0 Q 52 14 32 12" stroke={C.ink} strokeWidth={6} fill="none" />
            <ellipse cx={0} cy={-36} rx={38} ry={9} fill="#9A5B2B" stroke={C.ink} strokeWidth={5} />
            {[0, 1].map((i) => {
              const k = ((frame + i * 18) % 36) / 36;
              return <path key={i} d={`M ${-10 + i * 20} ${-50 - k * 50} q 10 -12 0 -24 q -10 -12 0 -24`} stroke="rgba(255,255,255,0.8)"
                strokeWidth={5} fill="none" strokeLinecap="round" opacity={Math.sin(k * Math.PI)} />;
            })}
          </g>
        )}
        <circle cx={0} cy={0} r={30} fill={skin} stroke={C.ink} strokeWidth={6} />
        {(hand === "fist" || hand === "hidecig") && <path d="M -16 -8 L 16 -8 M -16 6 L 16 6" stroke={C.ink} strokeWidth={4} strokeLinecap="round" />}
        {hand === "cig" && <path d="M -22 -10 L 22 -10" stroke={C.ink} strokeWidth={4} strokeLinecap="round" />}
      </g>
      {hand === "cig" && (
        <Smoke x={hx + Math.sin((handRot * Math.PI) / 180) * 108} y={hy - Math.cos((handRot * Math.PI) / 180) * 108} frame={frame} />
      )}
      {hand === "hidecig" && <Smoke x={hx} y={hy - 34} frame={frame} n={4} />}
    </g>
  );
};

const BigEye: React.FC<{ x: number; mood: Mood; frame: number; skin: string }> = ({ x, mood, frame, skin }) => {
  const y = -386;
  if (mood === "laugh" || mood === "cheer" || mood === "sleep" || mood === "groove") {
    const d = mood === "sleep" ? `M ${x - 26} ${y} Q ${x} ${y + 18} ${x + 26} ${y}` : `M ${x - 28} ${y + 8} Q ${x} ${y - 24} ${x + 28} ${y + 8}`;
    return <path d={d} stroke={C.ink} strokeWidth={9} fill="none" strokeLinecap="round" />;
  }
  const blink = frame % 104 > 99 ? 0.12 : 1;
  const r = mood === "shock" ? 40 : 33;
  const look = Math.sin(frame / 40) * 5;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={r} ry={r * blink} fill="#FFFFFF" stroke={C.ink} strokeWidth={6} />
      {blink > 0.5 && <circle cx={x + look} cy={y + 2} r={mood === "shock" ? 11 : 16} fill={C.ink} />}
      {blink > 0.5 && <circle cx={x + look + 5} cy={y - 4} r={4} fill="#FFFFFF" />}
      {mood === "smug" && <path d={`M ${x - r - 4} ${y - r - 4} L ${x + r + 4} ${y - r - 4} L ${x + r + 4} ${y - 4} Q ${x} ${y + 4} ${x - r - 4} ${y - 4} Z`}
        fill={skin} stroke={C.ink} strokeWidth={6} />}
      {mood === "angry" && <path d={`M ${x - r - 4} ${y - r - 6} L ${x + r + 4} ${y - r - 6} L ${x + r + 4} ${y - r * 0.5 + (x < 0 ? 18 : -6)} L ${x - r - 4} ${y - r * 0.5 + (x < 0 ? -6 : 18)} Z`}
        fill={skin} />}
    </g>
  );
};

export const Hujur: React.FC<{ look?: Look; poses?: PoseChange[]; mood: Mood; frame: number; talking: boolean; podium?: boolean }> = (
  { look = {}, poses, mood, frame, talking, podium = true },
) => {
  const skin = look.skin ?? "#EDB48A";
  const coat = look.shirt ?? "#1F8A70";
  const beard = look.beard === "white" ? "#F2EFE8" : look.beard === "grey" ? "#9E9890" : "#2A201C";
  const browColor = look.beard === "white" ? "#B9B2A6" : look.beard === "grey" ? "#6E6860" : "#241A15";
  const trim = look.beardStyle === "trim";
  const long = look.face === "long";
  const fx = long ? 108 : 122; // face half-width
  const vest = look.vest ?? "#F2A51E";
  const cap = look.cap ?? "tupi";
  const capColor = look.capColor ?? (cap === "tupi" ? "#1F8A70" : "#F7F7F2");
  const { pose, arms } = hujurPose(poses, frame);
  const open = mouthOpen(frame, talking);
  const angry = mood === "angry";
  // head bob while talking (stronger when angry), slow sway otherwise
  const groove = mood === "groove";
  const tilt = groove ? Math.sin(frame / 4) * 8 : talking ? Math.sin(frame / 8) * (angry ? 4 : 2.5) : Math.sin(frame / 40) * 1.2;
  const nod = talking ? Math.abs(Math.sin(frame / 5)) * (angry ? 8 : 4) : 0;
  const breathe = 1 + Math.sin(frame / 22) * 0.008;
  const gesture = talking && (pose === "finger" || pose === "three" || pose === "fist") ? Math.sin(frame / 4) * (angry ? 9 : 6) : 0;
  const L = arms[0];
  const R = arms[1];
  const rightHand = pose === "finger" || pose === "point" ? "finger" : pose === "three" ? "three" : pose === "fist" ? "fist"
    : pose === "cup" || pose === "pour" || pose === "sip" ? "cup"
    : pose === "vip" || pose === "puff" ? "cig" : pose === "hide" ? "hidecig" : "open";
  const cupTilt = pose === "pour" ? interpolate(frame, [lastAt(poses, frame), lastAt(poses, frame) + 10], [0, -110], clamp)
    : pose === "sip" ? -28 : 0;
  const browY = mood === "shock" ? -452 : -436;
  const brows = angry
    ? "M -96 -448 L -22 -420 M 96 -448 L 22 -420"
    : mood === "sweat" || mood === "cry" || mood === "shiver"
      ? "M -90 -420 L -24 -440 M 90 -420 L 24 -440"
      : mood === "smug"
        ? `M -88 ${browY + 6} Q -54 ${browY - 6} -20 ${browY + 6} M 88 ${browY - 14} Q 54 ${browY - 30} 20 ${browY - 10}`
        : `M -88 ${browY} Q -54 ${browY - 16} -20 ${browY} M 88 ${browY} Q 54 ${browY - 16} 20 ${browY}`;
  return (
    <g>
      {/* body */}
      <g transform={`translate(0 ${-nod * 0.4}) scale(${breathe})`}>
        <path d="M -98 -250 Q -200 -238 -232 -150 L -258 30 L 258 30 L 232 -150 Q 200 -238 98 -250 Z" fill={coat} stroke={C.ink} strokeWidth={7} strokeLinejoin="round" />
        {vest === "none" ? (
          <g>
            <path d="M -40 -250 Q 0 -232 40 -250" stroke={C.ink} strokeWidth={6} fill="none" />
            <path d="M 0 -240 L 0 -60" stroke={C.ink} strokeWidth={4} opacity={0.5} />
            {[-205, -160, -115].map((y) => <circle key={y} cx={0} cy={y} r={7} fill="#E9E4D6" stroke={C.ink} strokeWidth={3} />)}
          </g>
        ) : (
          <g>
            <path d="M -46 -252 L 46 -252 L 54 30 L -54 30 Z" fill={vest} stroke={C.ink} strokeWidth={6} />
            {[-180, -125, -70].map((y) => <circle key={y} cx={0} cy={y} r={8} fill="#FFFFFF" stroke={C.ink} strokeWidth={3} />)}
          </g>
        )}
        {look.shawl !== "none" && (
          <path d="M -104 -252 Q -180 -236 -208 -160 L -222 30 L -132 30 Q -124 -120 -58 -238 Z" fill={look.shawl ?? "#F6E7C6"} stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
        )}
      </g>
      {podium && (
        <g>
          <path d="M -250 10 L 250 10 L 238 330 L -238 330 Z" fill="#7A3E16" stroke={C.ink} strokeWidth={7} strokeLinejoin="round" />
          <rect x={-190} y={50} width={380} height={210} rx={16} fill="#8C4A1C" stroke="#E9B13C" strokeWidth={7} />
          <path d="M 18 110 A 52 52 0 1 0 18 214 A 40 40 0 1 1 18 110 Z" fill="#F2BE3C" />
          <rect x={-278} y={-20} width={556} height={36} rx={10} fill="#93501F" stroke={C.ink} strokeWidth={7} />
        </g>
      )}
      {/* head */}
      <g transform={`translate(0 ${-nod}) rotate(${tilt} 0 -240)`}>
        <ellipse cx={-fx - 2} cy={-372} rx={24} ry={32} fill={skin} stroke={C.ink} strokeWidth={6} />
        <ellipse cx={fx + 2} cy={-372} rx={24} ry={32} fill={skin} stroke={C.ink} strokeWidth={6} />
        <ellipse cx={0} cy={long ? -366 : -370} rx={fx} ry={long ? 150 : 140} fill={skin} stroke={C.ink} strokeWidth={7} />
        <ellipse cx={-78} cy={-328} rx={24} ry={13} fill="#F0846E" opacity={0.45} />
        <ellipse cx={78} cy={-328} rx={24} ry={13} fill="#F0846E" opacity={0.45} />
        {/* beard with the mouth inside it */}
        {trim ? (
          <path d={`M ${-fx} -380 Q ${-fx - 6} -262 -54 -214 Q 0 -192 54 -214 Q ${fx + 6} -262 ${fx} -380 Q ${fx - 10} -330 70 -300 Q 50 -254 0 -250 Q -50 -254 -70 -300 Q ${-fx + 10} -330 ${-fx} -380 Z`}
            fill={beard} stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
        ) : (
          <g>
            <path d="M -124 -392 Q -140 -250 -62 -200 Q 0 -168 62 -200 Q 140 -250 124 -392 Q 112 -326 66 -316 Q 0 -302 -66 -316 Q -112 -326 -124 -392 Z"
              fill={beard} stroke={C.ink} strokeWidth={7} strokeLinejoin="round" />
            <path d="M -70 -300 Q -84 -246 -44 -212 M 70 -300 Q 84 -246 44 -212" stroke={look.beard === "white" ? "rgba(150,140,125,0.6)" : "rgba(255,255,255,0.75)"} strokeWidth={6} fill="none" strokeLinecap="round" />
          </g>
        )}
        {open > 0.05 ? (
          <g>
            <ellipse cx={0} cy={-280} rx={34 + open * 8} ry={9 + open * 26} fill="#6E1622" stroke={C.ink} strokeWidth={5} />
            <rect x={-26 - open * 6} y={-288 - open * 20} width={52 + open * 12} height={11} rx={5} fill="#FFFFFF" />
            <ellipse cx={0} cy={-268 + open * 12} rx={18 + open * 4} ry={6 + open * 4} fill="#E2737E" />
          </g>
        ) : mood === "laugh" || mood === "cheer" || mood === "smug" ? (
          <path d={mood === "smug" ? "M -30 -284 Q 6 -268 34 -290" : "M -40 -292 Q 0 -244 40 -292 Z"} fill={mood === "smug" ? "none" : "#6E1622"}
            stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
        ) : (
          <path d={angry || mood === "sweat" ? "M -28 -274 Q 0 -290 28 -274" : "M -28 -286 Q 0 -272 28 -286"} stroke={C.ink} strokeWidth={6} fill="none" strokeLinecap="round" />
        )}
        {(!trim || look.mustache) && (
          <path d="M -62 -314 Q -30 -342 0 -324 Q 30 -342 62 -314 Q 30 -304 0 -314 Q -30 -304 -62 -314 Z" fill={beard} stroke={C.ink} strokeWidth={4} />
        )}
        <circle cx={0} cy={-340} r={long ? 20 : 23} fill={skin} stroke={C.ink} strokeWidth={5} />
        <circle cx={0} cy={-340} r={long ? 20 : 23} fill="rgba(150,60,30,0.22)" />
        {look.glasses ? (
          <g>
            <rect x={-96} y={-412} width={84} height={52} rx={18} fill="#15171C" stroke={C.ink} strokeWidth={5} />
            <rect x={12} y={-412} width={84} height={52} rx={18} fill="#15171C" stroke={C.ink} strokeWidth={5} />
            <path d="M -12 -396 Q 0 -404 12 -396" stroke="#E9B13C" strokeWidth={6} fill="none" />
            <path d="M -84 -400 L -60 -400 M 24 -400 L 48 -400" stroke="rgba(255,255,255,0.55)" strokeWidth={6} strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <BigEye x={-52} mood={mood} frame={frame} skin={skin} />
            <BigEye x={52} mood={mood} frame={frame} skin={skin} />
            {look.specs && (
              <g fill="rgba(220,240,255,0.18)" stroke="#3A2E26" strokeWidth={6}>
                <circle cx={-52} cy={-386} r={44} />
                <circle cx={52} cy={-386} r={44} />
                <path d="M -8 -390 Q 0 -398 8 -390" fill="none" />
              </g>
            )}
          </g>
        )}
        <path d={brows} stroke={browColor} strokeWidth={13} fill="none" strokeLinecap="round" />
        {cap === "tupi" && (
          <g>
            {/* tupi with a coloured band */}
            <path d="M -120 -440 Q -118 -548 0 -552 Q 118 -548 120 -440 Z" fill="#FBFBF7" stroke={C.ink} strokeWidth={7} />
            <path d="M -60 -536 Q 0 -548 60 -536" stroke="#DCD7C8" strokeWidth={5} fill="none" />
            <path d="M -124 -470 Q 0 -486 124 -470 L 126 -436 Q 0 -452 -126 -436 Z" fill={capColor} stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
            {Array.from({ length: 7 }).map((_, i) => {
              const x = -90 + i * 30;
              const y = -459 - (1 - (x / 124) ** 2) * 8;
              return <path key={i} d={`M ${x} ${y - 9} L ${x + 8} ${y} L ${x} ${y + 9} L ${x - 8} ${y} Z`} fill="#F2BE3C" />;
            })}
          </g>
        )}
        {cap === "net" && (
          <g>
            {/* plain white crochet cap */}
            <path d={`M ${-fx - 2} -444 Q ${-fx} -546 0 -550 Q ${fx} -546 ${fx + 2} -444 Q 0 -462 ${-fx - 2} -444 Z`} fill="#FBFBF7" stroke={C.ink} strokeWidth={7} />
            {Array.from({ length: 18 }).map((_, i) => (
              <circle key={i} cx={-80 + (i % 6) * 32 + (Math.floor(i / 6) % 2) * 16} cy={-525 + Math.floor(i / 6) * 26} r={4} fill="#D8D2C2" />
            ))}
          </g>
        )}
        {cap === "pagri" && (
          <g>
            {/* wrapped turban with a fan of cloth on top */}
            <path d="M -70 -560 Q -112 -612 -84 -652 Q -52 -620 -40 -596 Q -38 -640 -6 -664 Q 6 -616 -6 -574 Z" fill={capColor} stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
            <path d={`M ${-fx - 22} -432 Q ${-fx - 40} -560 -20 -584 Q ${fx + 50} -590 ${fx + 22} -432 Q 0 -462 ${-fx - 22} -432 Z`} fill={capColor} stroke={C.ink} strokeWidth={7} strokeLinejoin="round" />
            <path d={`M ${-fx - 14} -470 Q 0 -532 ${fx + 18} -500 M ${-fx - 18} -510 Q -10 -566 ${fx + 12} -548 M ${-fx + 10} -452 Q 20 -500 ${fx + 20} -462`}
              stroke="rgba(0,0,0,0.16)" strokeWidth={6} fill="none" strokeLinecap="round" />
          </g>
        )}
        {look.earbuds && [-1, 1].map((sd) => (
          <g key={sd}>
            <path d={`M ${sd * 132} -356 Q ${sd * 150} -260 ${sd * 70} -170`} stroke="#F4F4F4" strokeWidth={6} fill="none" />
            <ellipse cx={sd * 130} cy={-370} rx={15} ry={19} fill="#FFFFFF" stroke={C.ink} strokeWidth={5} />
          </g>
        ))}
        {mood === "cry" && [-52, 52].map((x) => [0, 1, 2].map((i) => {
          const k = ((frame + i * 8) % 24) / 24;
          return <ellipse key={`${x}${i}`} cx={x + Math.sign(x) * (30 + k * 16)} cy={-344 + k * 90} rx={8} ry={11} fill={C.tear} stroke={C.ink} strokeWidth={2} opacity={1 - k * 0.7} />;
        }))}
        {mood === "sweat" && (
          <path transform={`translate(112 ${-440 + ((frame % 30) / 30) * 30})`} d="M 0 -18 Q 13 4 0 13 Q -13 4 0 -18 Z" fill={C.tear} stroke={C.ink} strokeWidth={4} />
        )}
        {mood === "angry" && (
          <g transform="translate(118 -520)" stroke="#E23B3B" strokeWidth={9} strokeLinecap="round">
            <path d="M -18 -6 Q -6 -6 -6 -18 M 6 -18 Q 6 -6 18 -6 M 18 6 Q 6 6 6 18 M -6 18 Q -6 6 -18 6" fill="none" />
          </g>
        )}
      </g>
      {/* microphone */}
      <path d="M 64 0 L 64 -120 Q 64 -168 36 -184" stroke="#2C2C2C" strokeWidth={10} fill="none" strokeLinecap="round" />
      <ellipse cx={30} cy={-196} rx={20} ry={27} fill="#262626" stroke={C.ink} strokeWidth={4} transform="rotate(-25 30 -196)" />
      {groove && [0, 1, 2, 3].map((i) => {
        const k = ((frame + i * 11) % 44) / 44;
        const sd = i % 2 ? 1 : -1;
        return <text key={i} x={sd * (190 + k * 60)} y={-420 - k * 160} fontSize={70} fontWeight={700} fill="#FFE14D" stroke={C.ink}
          strokeWidth={3} opacity={Math.sin(k * Math.PI)} fontFamily="Segoe UI Symbol, sans-serif">{i % 2 ? "♫" : "♪"}</text>;
      })}
      {(pose === "vip" || pose === "puff") && !talking && <Smoke x={150} y={-262} frame={frame + 7} n={2} big side />}
      <BigArm side={-1} upper={L[0]} lower={L[1]} coat={coat} skin={skin} hand="open" frame={frame} />
      <BigArm side={1} upper={R[0] + gesture} lower={R[1]} coat={coat} skin={skin} hand={rightHand} frame={frame} cupTilt={cupTilt} />
    </g>
  );
};

// ---------- the audience (front row, seen from behind) ----------

export const Audience: React.FC<{ count?: number; mood: Mood; frame: number; signs?: string; signK: number }> = (
  { count = 9, mood, frame, signs, signK },
) => {
  const span = 1240;
  const gap = span / (count - 1);
  return (
    <g>
      {signs && signK > 0.01 && [-1, 1].map((side) => {
        const x = side * 340;
        const y = -170 - signK * 90 + Math.sin(frame / 4 + side) * 8;
        return (
          <g key={side} transform={`translate(${x} ${y}) rotate(${side * 6 + Math.sin(frame / 5 + side) * 4}) scale(${signK * 1.3})`}>
            <rect x={-6} y={0} width={12} height={130} fill="#8A5A2B" stroke={C.ink} strokeWidth={4} />
            <rect x={-110} y={-70} width={220} height={84} rx={12} fill="#FFD43B" stroke={C.ink} strokeWidth={6} />
            <text x={0} y={-12} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={50} fill={C.ink}>{signs}</text>
          </g>
        );
      })}
      {Array.from({ length: count }).map((_, i) => {
        const x = -span / 2 + i * gap;
        const bounce = mood === "cheer" ? Math.abs(Math.sin(frame / 4 + i * 1.3)) * -18 : mood === "laugh" ? Math.sin(frame / 2.5 + i) * 5 : Math.sin(frame / 20 + i) * 2;
        const shade = i % 2 ? "#1E2742" : "#2A3456";
        const cap = i % 3 !== 1;
        return (
          <g key={i} transform={`translate(${x} ${bounce})`}>
            {mood === "cheer" && (
              <g>
                <g stroke={shade} strokeWidth={30} strokeLinecap="round">
                  <path d={`M -52 -60 L -78 -150`} />
                  <path d={`M 52 -60 L 78 -150`} />
                </g>
                <circle cx={-80} cy={-156} r={17} fill="#C98B62" stroke="#10152A" strokeWidth={4} />
                <circle cx={80} cy={-156} r={17} fill="#C98B62" stroke="#10152A" strokeWidth={4} />
              </g>
            )}
            <path d="M -82 40 Q -84 -66 0 -72 Q 84 -66 82 40 Z" fill={shade} stroke="#10152A" strokeWidth={5} />
            <circle cx={0} cy={-108} r={48} fill={shade} stroke="#10152A" strokeWidth={5} />
            {cap && <path d="M -44 -120 Q -42 -162 0 -164 Q 42 -162 44 -120 Q 0 -132 -44 -120 Z" fill="#F4F2EA" stroke="#10152A" strokeWidth={4} />}
          </g>
        );
      })}
    </g>
  );
};

// ---------- stickers (HTML, so Bengali text sizes itself) ----------

export type StickerStyle = "burst" | "tag" | "label" | "thought" | "card";

const STICKER: Record<StickerStyle, { bg: string; color: string; size: number }> = {
  burst: { bg: "#FFE14D", color: C.ink, size: 54 },
  tag: { bg: "#D7263D", color: "#FFFFFF", size: 60 },
  label: { bg: "#FFF4D6", color: "#B3261E", size: 56 },
  thought: { bg: "#FFFFFF", color: C.ink, size: 54 },
  card: { bg: "#E7F7D2", color: C.ink, size: 56 },
};

const burstPath = (() => {
  const n = 16;
  let d = "";
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 0.36 : 0.5;
    d += `${i ? "L" : "M"} ${50 + Math.cos(a) * r * 100} ${50 + Math.sin(a) * r * 100} `;
  }
  return `${d}Z`;
})();

export const StickerView: React.FC<{ actor: Actor }> = ({ actor }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const st = actorState({ ...actor, enter: actor.enter === "pop" || !actor.enter ? "none" : actor.enter }, frame, fps, width);
  const local = frame - (actor.enterAt ?? 0);
  if (local < 0 || !st.visible) return null;
  const style = (actor.style as StickerStyle) ?? "burst";
  const look = STICKER[style] ?? STICKER.burst;
  const s = spring({ frame: local, fps, config: theme.spring.bouncy });
  const wobble = style === "burst" ? Math.sin(frame / 9) * 3 : Math.sin(frame / 14) * 1.5;
  const pulse = 1 + Math.sin(frame / 7) * (style === "burst" ? 0.03 : 0.012);
  const rot = (actor.rot ?? (style === "tag" ? -6 : style === "label" ? -2 : 0)) + wobble + (1 - s) * -14;
  const text = (actor.text ?? "").split("\\n").join("\n");
  const pad = style === "burst" ? "82px 96px" : style === "thought" ? "48px 64px" : "16px 40px 8px";
  return (
    <div style={{
      position: "absolute", left: st.x, top: st.y, opacity: st.opacity,
      transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${st.scale * s * pulse})`,
    }}>
      <div style={{ position: "relative", padding: pad, whiteSpace: "pre", textAlign: "center" }}>
        {style === "burst" && (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
            <path d={burstPath} fill={look.bg} stroke={C.ink} strokeWidth={6} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          </svg>
        )}
        {style === "thought" && (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
            {[[50, 50, 50, 46], [18, 40, 20, 24], [82, 40, 20, 24], [34, 18, 22, 20], [66, 18, 22, 20], [30, 80, 22, 18], [70, 80, 22, 18]].map(([cx, cy, rx, ry], i) => (
              <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill="#FFFFFF" stroke={C.ink} strokeWidth={6} vectorEffect="non-scaling-stroke" />
            ))}
            {[[50, 50, 47, 43], [18, 40, 18, 22], [82, 40, 18, 22], [34, 18, 20, 18], [66, 18, 20, 18], [30, 80, 20, 16], [70, 80, 20, 16]].map(([cx, cy, rx, ry], i) => (
              <ellipse key={`f${i}`} cx={cx} cy={cy} rx={rx} ry={ry} fill="#FFFFFF" />
            ))}
            <ellipse cx={42} cy={108} rx={5} ry={5} fill="#FFFFFF" stroke={C.ink} strokeWidth={5} vectorEffect="non-scaling-stroke" />
            <ellipse cx={36} cy={122} rx={3} ry={3} fill="#FFFFFF" stroke={C.ink} strokeWidth={5} vectorEffect="non-scaling-stroke" />
          </svg>
        )}
        {(style === "tag" || style === "label" || style === "card") && (
          <div style={{
            position: "absolute", inset: 0, background: look.bg, borderRadius: style === "tag" ? 14 : 22,
            border: style === "tag" ? "6px solid #FFFFFF" : style === "label" ? "6px solid #E9B13C" : `6px solid ${C.ink}`,
            boxShadow: style === "tag" ? `0 0 0 6px ${C.ink}, 0 12px 0 rgba(0,0,0,0.25)` : "0 10px 0 rgba(0,0,0,0.25)",
          }} />
        )}
        <div style={{
          position: "relative", fontFamily: FONT, fontWeight: 700, fontSize: (actor.scale ? 1 : 1) * look.size, lineHeight: 1.3,
          color: look.color,
        }}>{text}</div>
      </div>
    </div>
  );
};

// how far the audience's signs are up (0..1)
export const signLift = (actor: Actor, frame: number, fps: number) => {
  if (actor.signAt === undefined) return 0;
  const up = spring({ frame: frame - actor.signAt, fps, config: theme.spring.bouncy });
  const down = actor.signUntil !== undefined ? interpolate(frame, [actor.signUntil, actor.signUntil + 8], [1, 0], clamp) : 1;
  return up * down;
};
