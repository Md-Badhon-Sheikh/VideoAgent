// Animals, vehicles and props. Local coordinates, anchor = bottom centre unless noted.
import React from "react";
import { interpolate, spring } from "remotion";
import { clamp, theme } from "../theme";
import type { Look, Mood } from "../types";
import { Eye } from "./parts";
import { Person } from "./People";

const C = theme.colors;
const FONT = theme.fonts.body;

// ---------- cow (side view, facing right) ----------
export const COW_NECK = { x: 118, y: -176 };

export const Cow: React.FC<{ frame: number; mood: Mood; running: boolean }> = ({ frame, mood, running }) => {
  const legSwing = (phase: number) => (running ? Math.sin(frame / 2.2 + phase) * 28 : 0);
  const bob = running ? Math.abs(Math.sin(frame / 2.2)) * -10 : 0;
  const tail = Math.sin(frame / (running ? 4 : 12)) * 14;
  const chew = running ? 0 : Math.sin(frame / 4) * 2;
  const Leg: React.FC<{ x: number; phase: number }> = ({ x, phase }) => (
    <g transform={`rotate(${legSwing(phase)} ${x} -112)`}>
      <rect x={x - 13} y={-118} width={26} height={110} rx={10} fill="#F4EFE6" stroke={C.ink} strokeWidth={4} />
      <rect x={x - 14} y={-16} width={28} height={16} rx={4} fill={C.ink} />
    </g>
  );
  return (
    <g transform={`translate(0 ${bob})`}>
      <Leg x={-92} phase={Math.PI} />
      <Leg x={70} phase={0} />
      <path d={`M -138 -178 Q ${-170 + tail} -130 ${-160 + tail} -86`} stroke={C.ink} strokeWidth={6} fill="none" strokeLinecap="round" />
      <ellipse cx={-160 + tail} cy={-82} rx={10} ry={16} fill="#6B4A2E" />
      <ellipse cx={0} cy={-160} rx={145} ry={72} fill="#F4EFE6" stroke={C.ink} strokeWidth={5} />
      <ellipse cx={-60} cy={-178} rx={46} ry={34} fill="#7A5232" />
      <ellipse cx={38} cy={-136} rx={34} ry={26} fill="#7A5232" />
      <ellipse cx={-100} cy={-128} rx={22} ry={18} fill="#7A5232" />
      <ellipse cx={0} cy={-160} rx={145} ry={72} fill="none" stroke={C.ink} strokeWidth={5} />
      <Leg x={-58} phase={0} />
      <Leg x={100} phase={Math.PI} />
      {/* head */}
      <g transform={`rotate(${running ? 6 : chew} 120 -190)`}>
        <path d="M 128 -236 Q 118 -268 98 -270 Q 120 -258 120 -236 Z" fill="#EFE3C2" stroke={C.ink} strokeWidth={3} />
        <path d="M 172 -236 Q 184 -268 204 -270 Q 182 -258 180 -236 Z" fill="#EFE3C2" stroke={C.ink} strokeWidth={3} />
        <ellipse cx={112} cy={-222} rx={22} ry={11} fill="#7A5232" stroke={C.ink} strokeWidth={3} transform="rotate(-20 112 -222)" />
        <ellipse cx={152} cy={-196} rx={46} ry={44} fill="#F4EFE6" stroke={C.ink} strokeWidth={5} />
        <ellipse cx={184} cy={-170} rx={30} ry={22} fill="#F2B5B0" stroke={C.ink} strokeWidth={4} />
        <circle cx={176} cy={-172} r={4} fill={C.ink} />
        <circle cx={192} cy={-172} r={4} fill={C.ink} />
        <Eye x={150} y={-206} r={11} mood={mood} frame={frame} look={1} />
      </g>
    </g>
  );
};

export const Stake: React.FC = () => (
  <g>
    <ellipse cx={0} cy={0} rx={34} ry={9} fill="rgba(0,0,0,0.18)" />
    <path d="M -12 0 L -12 -84 L 12 -84 L 12 0 Z" fill="#8A6440" stroke={C.ink} strokeWidth={4} />
    <ellipse cx={0} cy={-84} rx={12} ry={5} fill="#B08458" stroke={C.ink} strokeWidth={3} />
  </g>
);

// ---------- motorbike (side view, facing right), riders sit on it ----------
export const Bike: React.FC<{ frame: number; mood: Mood; spinning: boolean; light?: boolean; riders?: Look[]; talkingRider: number }> = (
  { frame, mood, spinning, light, riders = [], talkingRider },
) => {
  const sputter = mood === "shock";
  const shake = sputter ? Math.sin(frame * 2.3) * 3 : spinning ? Math.sin(frame * 1.4) * 1.2 : 0;
  const spokeRot = spinning ? frame * 24 : 0;
  const Wheel: React.FC<{ x: number }> = ({ x }) => (
    <g transform={`translate(${x} -56)`}>
      <circle r={54} fill="none" stroke={C.ink} strokeWidth={16} />
      <circle r={40} fill="none" stroke="#9AA3AD" strokeWidth={4} />
      <g transform={`rotate(${spokeRot})`}>
        {[0, 45, 90, 135].map((a) => (
          <line key={a} x1={-38} y1={0} x2={38} y2={0} stroke="#9AA3AD" strokeWidth={3} transform={`rotate(${a})`} />
        ))}
      </g>
      <circle r={9} fill="#5B636B" stroke={C.ink} strokeWidth={3} />
    </g>
  );
  return (
    <g transform={`translate(0 ${shake})`}>
      {light && <path d="M 150 -168 L 620 -290 L 620 -40 Z" fill="rgba(255,236,150,0.22)" />}
      {/* exhaust puffs */}
      {(spinning || sputter) &&
        [0, 1, 2, 3].map((i) => {
          const period = sputter ? 14 : 18;
          const t = ((frame + i * (period / 4)) % period) / period;
          return <circle key={i} cx={-160 - t * 120} cy={-74 - t * 40} r={10 + t * 22}
            fill={sputter ? "rgba(60,55,55,0.55)" : "rgba(220,225,230,0.6)"} opacity={1 - t} />;
        })}
      {/* riders behind the bike body */}
      {riders.map((look, i) => ({ look, i })).reverse().map(({ look, i }) => (
        <g key={i} transform={`translate(${-12 - i * 78} ${-112 - i * 6}) scale(0.72)`}>
          <Person look={look} poses={[{ at: -1, pose: "sit" }]} mood={mood === "shock" ? "shock" : "idle"} frame={frame + i * 31}
            talking={talkingRider === i} />
        </g>
      ))}
      <Wheel x={-118} />
      <Wheel x={122} />
      <path d="M -160 -96 Q -118 -128 -70 -110" stroke={C.ink} strokeWidth={10} fill="none" strokeLinecap="round" />
      <path d="M -150 -74 L -20 -80" stroke="#C9CED4" strokeWidth={14} strokeLinecap="round" />
      <path d="M -150 -74 L -20 -80" stroke={C.ink} strokeWidth={3} fill="none" />
      <rect x={-40} y={-118} width={84} height={58} rx={10} fill="#6B737C" stroke={C.ink} strokeWidth={4} />
      <path d="M -120 -56 L -20 -120 L 60 -122 L 122 -56" stroke={C.ink} strokeWidth={9} fill="none" strokeLinejoin="round" />
      <path d="M -112 -150 L -12 -150 Q -6 -136 -16 -128 L -112 -130 Q -122 -140 -112 -150 Z" fill="#2B2420" stroke={C.ink} strokeWidth={4} />
      <path d="M -8 -152 Q 20 -186 70 -170 Q 88 -150 70 -128 L -4 -126 Z" fill="#D2312A" stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
      <path d="M 10 -160 Q 34 -176 60 -166" stroke="#F3A39E" strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d="M 122 -56 L 92 -188" stroke={C.ink} strokeWidth={10} strokeLinecap="round" />
      <path d="M 92 -188 L 62 -206" stroke={C.ink} strokeWidth={9} strokeLinecap="round" />
      <path d="M 96 -96 Q 128 -112 156 -96" stroke={C.ink} strokeWidth={8} fill="none" />
      <circle cx={118} cy={-166} r={17} fill="#FFE27A" stroke={C.ink} strokeWidth={4} />
    </g>
  );
};

// ---------- signs and cards ----------
export const Sign: React.FC<{ text?: string; stamp?: string }> = ({ text = "", stamp }) => {
  const w = Math.max(220, text.length * 30 + 90, (stamp?.length ?? 0) * 21 + 70);
  return (
    <g>
      <rect x={-10} y={-300} width={20} height={300} fill="#8A6440" stroke={C.ink} strokeWidth={4} />
      <path d={`M ${-w / 2} -400 L ${w / 2 - 10} -400 L ${w / 2 + 34} -350 L ${w / 2 - 10} -300 L ${-w / 2} -300 Z`}
        fill="#3D8A4E" stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
      <path d={`M ${-w / 2 + 10} -390 L ${w / 2 - 14} -390 L ${w / 2 + 20} -350 L ${w / 2 - 14} -310 L ${-w / 2 + 10} -310 Z`}
        fill="none" stroke="#E8F2E0" strokeWidth={3} />
      <text x={0} y={-336} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={50} fill="#FFFFFF">{text}</text>
      {stamp && (
        <g>
          <rect x={-w / 2 + 20} y={-286} width={w - 40} height={64} rx={8} fill="#F7E7B4" stroke={C.ink} strokeWidth={4} />
          <text x={0} y={-242} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={36} fill={C.ink}>{stamp}</text>
        </g>
      )}
    </g>
  );
};

// A card with a word, and an optional rubber stamp slammed onto it (anchor = centre).
export const Card: React.FC<{ text?: string; stamp?: string; stampAt?: number; frame: number; fps: number }> = (
  { text = "", stamp, stampAt, frame, fps },
) => {
  const w = Math.max(380, text.length * 40 + 120);
  const s = stampAt === undefined ? 1 : spring({ frame: frame - stampAt, fps, config: { damping: 12, stiffness: 220, mass: 0.6 } });
  const slam = interpolate(s, [0, 1], [2.2, 1]);
  return (
    <g>
      <rect x={-w / 2 + 8} y={-82} width={w} height={164} rx={28} fill="rgba(43,33,24,0.25)" />
      <rect x={-w / 2} y={-90} width={w} height={164} rx={28} fill={C.cream} stroke={C.ink} strokeWidth={5} />
      <text x={0} y={stamp ? -12 : 10} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={64} fill={C.ink}>{text}</text>
      {stamp && (stampAt === undefined || frame >= stampAt) && (() => {
        const sw = stamp.length * 25 + 100;
        return (
          <g transform={`translate(0 56) rotate(-7) scale(${slam})`} opacity={Math.min(1, s * 3)}>
            <rect x={-sw / 2} y={-38} width={sw} height={76} rx={14} fill="rgba(236,248,238,0.96)" stroke="#2F8C4A" strokeWidth={6} />
            <path d={`M ${-sw / 2 + 22} 0 L ${-sw / 2 + 36} 14 L ${-sw / 2 + 60} -14`} stroke="#2F8C4A" strokeWidth={8} fill="none"
              strokeLinecap="round" strokeLinejoin="round" />
            <text x={30} y={14} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={40} fill="#2F8C4A">{stamp}</text>
          </g>
        );
      })()}
    </g>
  );
};

// Wall calendar (anchor = centre); flips through `pages` one by one if given.
export const Calendar: React.FC<{ text?: string; stamp?: string; pages?: string[]; local: number }> = ({ text = "", stamp, pages, local }) => {
  const per = 9;
  const idx = pages?.length ? Math.min(pages.length - 1, Math.max(0, Math.floor(local / per))) : -1;
  const shown = idx >= 0 ? pages![idx] : text;
  const flip = idx >= 0 && idx < pages!.length - 1 ? (local % per) / per : 0;
  return (
    <g>
      <rect x={-150} y={-170} width={300} height={330} rx={18} fill="#FFFFFF" stroke={C.ink} strokeWidth={5} />
      <rect x={-150} y={-170} width={300} height={80} rx={18} fill="#D9472B" stroke={C.ink} strokeWidth={5} />
      {[-80, 0, 80].map((x) => <rect key={x} x={x - 7} y={-190} width={14} height={40} rx={7} fill="#5B636B" stroke={C.ink} strokeWidth={3} />)}
      {stamp && <text x={0} y={-114} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={40} fill="#FFFFFF">{stamp}</text>}
      <text x={0} y={70} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={shown.length > 3 ? 96 : 150} fill={C.ink}>{shown}</text>
      {flip > 0 && (
        <path d={`M -150 -90 L 150 -90 L 150 ${-90 + 250 * (1 - flip)} Q 0 ${-90 + 250 * (1 - flip) + 40} -150 ${-90 + 250 * (1 - flip)} Z`}
          fill="#F2EEE6" stroke={C.ink} strokeWidth={3} opacity={0.9} />
      )}
    </g>
  );
};

export const Clock: React.FC<{ hour: number; frame: number }> = ({ hour, frame }) => {
  const hourAngle = (hour % 12) * 30;
  const sec = frame * 6 * (1 / 5);
  return (
    <g>
      <circle r={120} fill="#FFFDF6" stroke={C.ink} strokeWidth={8} />
      {Array.from({ length: 12 }).map((_, i) => (
        <line key={i} x1={0} y1={-100} x2={0} y2={-86} stroke={C.ink} strokeWidth={6} transform={`rotate(${i * 30})`} />
      ))}
      <line x1={0} y1={0} x2={0} y2={-58} stroke={C.ink} strokeWidth={12} strokeLinecap="round" transform={`rotate(${hourAngle})`} />
      <line x1={0} y1={0} x2={0} y2={-88} stroke={C.ink} strokeWidth={8} strokeLinecap="round" />
      <line x1={0} y1={10} x2={0} y2={-92} stroke="#D9472B" strokeWidth={4} transform={`rotate(${sec})`} />
      <circle r={9} fill="#D9472B" stroke={C.ink} strokeWidth={3} />
    </g>
  );
};

// Fuel gauge (anchor = centre of the dial).
export const Gauge: React.FC<{ level: number; text?: string }> = ({ level, text }) => {
  const a = -90 + 180 * Math.min(1, Math.max(0, level));
  return (
    <g>
      <path d="M -150 0 A 150 150 0 0 1 150 0 Z" fill="#FFFDF6" stroke={C.ink} strokeWidth={8} />
      <path d="M -130 0 A 130 130 0 0 1 -92 -92" stroke="#D9472B" strokeWidth={18} fill="none" />
      <path d="M 92 -92 A 130 130 0 0 1 130 0" stroke="#3D8A4E" strokeWidth={18} fill="none" />
      <text x={-108} y={-24} textAnchor="middle" fontFamily="sans-serif" fontWeight={800} fontSize={34} fill="#D9472B">E</text>
      <text x={108} y={-24} textAnchor="middle" fontFamily="sans-serif" fontWeight={800} fontSize={34} fill="#3D8A4E">F</text>
      <line x1={0} y1={0} x2={0} y2={-118} stroke={C.ink} strokeWidth={9} strokeLinecap="round" transform={`rotate(${a})`} />
      <circle r={16} fill={C.ink} />
      {text && <text x={0} y={64} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={48} fill={C.ink}>{text}</text>}
    </g>
  );
};

export const Pump: React.FC = () => (
  <g>
    <rect x={-80} y={-330} width={160} height={330} rx={16} fill="#D2312A" stroke={C.ink} strokeWidth={6} />
    <rect x={-56} y={-300} width={112} height={74} rx={8} fill="#1F2A33" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={-250} textAnchor="middle" fontFamily="sans-serif" fontWeight={800} fontSize={34} fill="#7CFF9B">00.00</text>
    <rect x={-56} y={-200} width={112} height={50} rx={8} fill="#FFFFFF" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={-163} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={34} fill={C.ink}>তেল</text>
    <path d="M 80 -150 Q 140 -140 130 -60 Q 126 -20 96 -26" stroke={C.ink} strokeWidth={10} fill="none" strokeLinecap="round" />
    <rect x={70} y={-200} width={40} height={62} rx={8} fill="#2B2420" stroke={C.ink} strokeWidth={4} />
  </g>
);

// Staircase going down to the right. Anchor = top-left corner of the first step.
export const STEP = { w: 170, h: 120 };
export const Stairs: React.FC<{ labels?: string[] }> = ({ labels = ["", "", "", ""] }) => {
  const n = labels.length;
  const colors = ["#8CCB6A", "#B9D86A", "#F2C14E", "#EE8A4A", "#D9472B", "#B32F22"];
  return (
    <g>
      {labels.map((label, i) => {
        const x = i * STEP.w;
        const y = i * STEP.h;
        const fill = colors[Math.min(colors.length - 1, Math.round((i / Math.max(1, n - 1)) * (colors.length - 1)))];
        return (
          <g key={i}>
            <rect x={x} y={y} width={STEP.w} height={n * STEP.h + 400 - y} fill={fill} stroke={C.ink} strokeWidth={5} />
            <rect x={x} y={y} width={STEP.w} height={18} fill="rgba(255,255,255,0.35)" />
            {label && (
              <text x={x + STEP.w / 2} y={y + 58} textAnchor="middle" fontFamily={FONT} fontWeight={700}
                fontSize={label.length > 7 ? 30 : 38} fill={label.endsWith("!") ? "#FFFFFF" : C.ink}>{label}</text>
            )}
          </g>
        );
      })}
    </g>
  );
};

// Wooden lectern with a microphone.
export const Podium: React.FC = () => (
  <g>
    <path d="M 40 -196 Q 52 -236 22 -262" stroke={C.ink} strokeWidth={7} fill="none" strokeLinecap="round" />
    <ellipse cx={18} cy={-268} rx={13} ry={18} fill="#2B2420" transform="rotate(-30 18 -268)" />
    <path d="M -120 -200 L 120 -200 L 96 0 L -96 0 Z" fill="#B07A3E" stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
    <rect x={-132} y={-214} width={264} height={26} rx={8} fill="#C98F4C" stroke={C.ink} strokeWidth={5} />
    <path d="M -70 -150 L 70 -150 L 58 -40 L -58 -40 Z" fill="#9A6732" stroke={C.ink} strokeWidth={4} />
    <circle cx={0} cy={-96} r={18} fill="#E9C46A" stroke={C.ink} strokeWidth={4} />
  </g>
);
