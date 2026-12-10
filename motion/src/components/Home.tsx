// A village bedroom (night or morning) and a bed with a kantha quilt.
import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { theme } from "../theme";
import type { Mood, Tint } from "../types";

const C = theme.colors;
const W = theme.layout.width;
const H = theme.layout.height;
export const ROOM_FLOOR = 1150;

const rand = (seed: number) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};

export const Room: React.FC<{ tint?: Tint }> = ({ tint = "night" }) => {
  const frame = useCurrentFrame();
  const night = tint !== "day";
  const wall = night ? ["#141A3A", "#232C5C"] : ["#F6E2B8", "#EBC98E"];
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute" }}>
      <defs>
        <linearGradient id={`room-${tint}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={wall[0]} />
          <stop offset="1" stopColor={wall[1]} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={ROOM_FLOOR} fill={`url(#room-${tint})`} />
      {/* tin-shed wall lines */}
      {Array.from({ length: 12 }).map((_, i) => (
        <line key={i} x1={i * 96 + 20} y1={0} x2={i * 96 + 20} y2={ROOM_FLOOR} stroke={night ? "rgba(255,255,255,0.04)" : "rgba(140,90,40,0.10)"} strokeWidth={8} />
      ))}
      {/* window */}
      <g transform="translate(820 420)">
        <rect x={-150} y={-160} width={300} height={320} rx={10} fill={night ? "#0A0F26" : "#9FD8F2"} stroke="#6B3E1E" strokeWidth={18} />
        {night ? (
          <g>
            <circle cx={50} cy={-60} r={46} fill="#FFF2C2" />
            <circle cx={72} cy={-74} r={40} fill="#0A0F26" />
            {Array.from({ length: 7 }).map((_, i) => (
              <circle key={i} cx={-120 + rand(i) * 240} cy={-130 + rand(i + 9) * 260} r={3} fill="#FFF6D8"
                opacity={0.4 + 0.6 * Math.abs(Math.sin(frame / 12 + i))} />
            ))}
          </g>
        ) : (
          <g>
            <circle cx={30} cy={-20} r={70} fill="#FFD43B" stroke={C.ink} strokeWidth={5} />
            {Array.from({ length: 10 }).map((_, i) => (
              <line key={i} x1={30} y1={-112} x2={30} y2={-138} stroke="#F5B800" strokeWidth={8} strokeLinecap="round"
                transform={`rotate(${i * 36 + frame * 0.6} 30 -20)`} />
            ))}
          </g>
        )}
        <line x1={0} y1={-160} x2={0} y2={160} stroke="#6B3E1E" strokeWidth={12} />
        <line x1={-150} y1={0} x2={150} y2={0} stroke="#6B3E1E" strokeWidth={12} />
      </g>
      {/* wall clock */}
      <g transform="translate(220 330)">
        <circle r={78} fill={night ? "#2E3768" : "#FFF8E8"} stroke={C.ink} strokeWidth={8} />
        <line x1={0} y1={0} x2={0} y2={-48} stroke={night ? "#E8ECFF" : C.ink} strokeWidth={8} strokeLinecap="round"
          transform={`rotate(${night ? 90 : 210})`} />
        <line x1={0} y1={0} x2={0} y2={-60} stroke={night ? "#E8ECFF" : C.ink} strokeWidth={5} strokeLinecap="round"
          transform={`rotate(${frame * 6})`} />
        <circle r={8} fill={C.ink} />
      </g>
      <rect x={0} y={ROOM_FLOOR} width={W} height={H - ROOM_FLOOR} fill={night ? "#3A2414" : "#A8703E"} />
      {Array.from({ length: 12 }).map((_, i) => (
        <line key={i} x1={0} y1={ROOM_FLOOR + 50 + i * 66} x2={W} y2={ROOM_FLOOR + 50 + i * 66} stroke={night ? "#2A190C" : "#8A5A2E"} strokeWidth={5} />
      ))}
      <rect x={0} y={ROOM_FLOOR - 6} width={W} height={12} fill={night ? "#4A2E18" : "#C08850"} stroke={C.ink} strokeWidth={4} />
      {night && <rect x={0} y={0} width={W} height={H} fill="rgba(5,8,30,0.18)" />}
    </svg>
  );
};

const KANTHA = ["#D9472B", "#F2A21E", "#2F8F5B", "#3C5DA8", "#C8406A"];

// Bed, origin = bottom centre. mood: "groove" = quilt shakes with a phone glow and music notes,
// "sleep" = the boy's head is out on the pillow. A wet patch pops up at wetAt.
export const Bed: React.FC<{ frame: number; mood: Mood; wetAt?: number }> = ({ frame, mood, wetAt }) => {
  const { fps } = useVideoConfig();
  const groove = mood === "groove" || mood === "shock";
  const shake = groove ? Math.sin(frame / 1.4) : 0;
  const wet = wetAt === undefined ? 0 : spring({ frame: frame - wetAt, fps, config: theme.spring.bouncy });
  const sleep = mood === "sleep";
  return (
    <g>
      {/* legs and frame */}
      <rect x={-392} y={-90} width={30} height={90} fill="#6B3E1E" stroke={C.ink} strokeWidth={5} />
      <rect x={362} y={-90} width={30} height={90} fill="#6B3E1E" stroke={C.ink} strokeWidth={5} />
      <rect x={-410} y={-360} width={56} height={300} rx={10} fill="#7A4622" stroke={C.ink} strokeWidth={6} />
      <rect x={-400} y={-140} width={800} height={60} rx={8} fill="#8B5229" stroke={C.ink} strokeWidth={6} />
      {/* mattress and pillow */}
      <rect x={-360} y={-190} width={740} height={60} rx={14} fill="#F4F1EA" stroke={C.ink} strokeWidth={5} />
      <ellipse cx={-270} cy={-206} rx={78} ry={36} fill="#FFFFFF" stroke={C.ink} strokeWidth={5} />
      {/* the boy's head, only in the morning */}
      {sleep && (
        <g>
          <circle cx={-250} cy={-236} r={46} fill={C.skin} stroke={C.ink} strokeWidth={5} />
          <path d="M -294 -244 Q -296 -290 -250 -288 Q -204 -290 -206 -244 Q -226 -268 -250 -266 Q -274 -268 -294 -244 Z" fill="#1E1A17" />
          <path d="M -270 -232 Q -262 -226 -254 -232 M -244 -232 Q -236 -226 -228 -232" stroke={C.ink} strokeWidth={4} fill="none" strokeLinecap="round" />
          <ellipse cx={-249} cy={-212} rx={8} ry={5} fill="#5A1820" />
        </g>
      )}
      {/* phone glow leaking out of the quilt */}
      {groove && <ellipse cx={-190} cy={-250} rx={150} ry={80} fill="rgba(120,200,255,0.35)" opacity={0.6 + 0.4 * Math.sin(frame / 2)} />}
      {/* quilt */}
      <g transform={`translate(${shake * 6} ${Math.abs(shake) * -8}) rotate(${shake * 1.5} 60 -160)`}>
        <defs>
          <pattern id="kantha" width="70" height="70" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)">
            {KANTHA.map((c, i) => <rect key={i} x={0} y={i * 14} width={70} height={14} fill={c} />)}
            <path d="M 4 7 L 24 7 M 34 21 L 54 21 M 10 35 L 30 35 M 40 49 L 60 49 M 6 63 L 26 63" stroke="#FFF6E0" strokeWidth={3} strokeDasharray="6 5" />
          </pattern>
        </defs>
        <path d={sleep
          ? "M -210 -170 Q -200 -262 -60 -258 Q 160 -280 300 -230 Q 380 -210 384 -150 L -214 -150 Z"
          : "M -330 -160 Q -330 -300 -160 -306 Q 0 -340 170 -300 Q 340 -270 384 -170 L 384 -150 L -334 -150 Z"}
          fill="url(#kantha)" stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
      </g>
      {wet > 0.01 && (
        <g transform={`translate(150 -128) scale(${wet})`}>
          <path d="M -90 0 Q -100 -26 -50 -30 Q -10 -50 30 -28 Q 90 -30 96 0 Q 70 22 20 16 Q -40 28 -90 0 Z" fill="#F1DD6A" stroke="#B89A2A" strokeWidth={5} opacity={0.9} />
        </g>
      )}
      {groove && [0, 1, 2, 3, 4].map((i) => {
        const k = ((frame + i * 9) % 45) / 45;
        return <text key={i} x={-220 + i * 110 + Math.sin(k * 6 + i) * 20} y={-330 - k * 260} fontSize={78} fontWeight={700}
          fill={i % 2 ? "#FFE14D" : "#7FE3FF"} stroke={C.ink} strokeWidth={3} opacity={Math.sin(k * Math.PI)}
          fontFamily="Segoe UI Symbol, sans-serif">{i % 2 ? "♫" : "♪"}</text>;
      })}
    </g>
  );
};
