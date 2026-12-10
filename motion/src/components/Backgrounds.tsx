import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { theme } from "../theme";
import type { Background, Tint } from "../types";
import { MahfilBackground } from "./Mahfil";
import { Room } from "./Home";

const C = theme.colors;
const L = theme.layout;
const W = L.width;
const H = L.height;

// Deterministic pseudo-random so every render is identical.
const rand = (seed: number) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};

const Sun: React.FC<{ x: number; y: number; cool?: boolean }> = ({ x, y, cool }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const spin = (frame / fps) * 12; // slow rotation of the rays
  const pulse = 1 + Math.sin(frame / 18) * 0.04;
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform={`rotate(${spin}) scale(${pulse})`}>
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={i} x1={0} y1={-92} x2={0} y2={-122} stroke={C.sunRay} strokeWidth={8}
            strokeLinecap="round" transform={`rotate(${i * 30})`} />
        ))}
      </g>
      <circle r={78} fill={C.sun} stroke={C.ink} strokeWidth={5} />
      {cool && (
        <g>
          <rect x={-52} y={-22} width={44} height={22} rx={10} fill={C.ink} />
          <rect x={8} y={-22} width={44} height={22} rx={10} fill={C.ink} />
          <path d="M -24 30 Q 0 44 24 30" stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
};

const Cloud: React.FC<{ x: number; y: number; s: number; speed: number }> = ({ x, y, s, speed }) => {
  const frame = useCurrentFrame();
  const dx = ((x + frame * speed + 200) % (W + 400)) - 200;
  return (
    <g transform={`translate(${dx} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={0} rx={70} ry={38} fill={C.cloud} stroke={C.ink} strokeWidth={4} />
      <ellipse cx={58} cy={-8} rx={56} ry={34} fill={C.cloud} stroke={C.ink} strokeWidth={4} />
      <ellipse cx={30} cy={6} rx={80} ry={30} fill={C.cloud} />
    </g>
  );
};

const Sky: React.FC<{ bottom: number; warm?: boolean }> = ({ bottom, warm }) => (
  <>
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={warm ? "#F6C766" : C.skyTop} />
        <stop offset="1" stopColor={warm ? "#F9DE9C" : C.skyBottom} />
      </linearGradient>
    </defs>
    <rect x={0} y={0} width={W} height={bottom} fill="url(#sky)" />
  </>
);

const Weed: React.FC<{ x: number; y: number; h: number; seed: number }> = ({ x, y, h, seed }) => {
  const frame = useCurrentFrame();
  const sway = Math.sin(frame / 20 + seed) * 10;
  return (
    <path d={`M ${x} ${y} Q ${x + sway} ${y - h * 0.6} ${x + sway * 1.6} ${y - h}`}
      stroke={C.weed} strokeWidth={7} fill="none" strokeLinecap="round" />
  );
};

const Pond: React.FC<{ bank?: boolean }> = ({ bank }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const waveY = (x: number) => L.waterY + Math.sin(x / 70 + frame / 10) * 6;
  let wave = `M 0 ${waveY(0)}`;
  for (let x = 20; x <= W; x += 20) wave += ` L ${x} ${waveY(x)}`;
  const waterPath = `${wave} L ${W} ${L.mudY + 20} L 0 ${L.mudY + 20} Z`;

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute" }}>
      <Sky bottom={L.waterY + 20} />
      <Sun x={150} y={190} />
      <Cloud x={560} y={540} s={0.85} speed={0.6} />
      <Cloud x={20} y={470} s={0.6} speed={0.35} />
      <defs>
        <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.waterTop} />
          <stop offset="1" stopColor={C.waterBottom} />
        </linearGradient>
      </defs>
      <path d={waterPath} fill="url(#water)" />
      <path d={wave} stroke={C.waterLine} strokeWidth={5} fill="none" />
      {/* little wave marks */}
      {Array.from({ length: 9 }).map((_, i) => {
        const x = 80 + rand(i) * 900;
        const y = 760 + rand(i + 20) * 420;
        const dx = Math.sin(frame / 25 + i) * 10;
        return <path key={i} d={`M ${x + dx} ${y} q 14 -10 28 0 q 14 10 28 0`} stroke="#A7DDE9"
          strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.8} />;
      })}
      {/* rising air bubbles */}
      {Array.from({ length: 10 }).map((_, i) => {
        const period = fps * (3 + rand(i + 5) * 3);
        const t = ((frame + rand(i) * period) % period) / period;
        const x = 60 + rand(i + 40) * 760 + Math.sin(t * 8 + i) * 8;
        const y = L.mudY - t * (L.mudY - L.waterY - 20);
        return <circle key={i} cx={x} cy={y} r={5 + rand(i + 9) * 5} fill="none" stroke="#D8F1F7"
          strokeWidth={3} opacity={1 - t * 0.6} />;
      })}
      {/* mud floor */}
      <rect x={0} y={L.mudY} width={W} height={H - L.mudY} fill={C.mud} />
      <path d={`M 0 ${L.mudY} Q 270 ${L.mudY - 16} 540 ${L.mudY} T ${W} ${L.mudY}`} stroke={C.mudDark}
        strokeWidth={6} fill={C.mud} />
      {Array.from({ length: 14 }).map((_, i) => (
        <ellipse key={i} cx={40 + rand(i + 60) * 1000} cy={L.mudY + 40 + rand(i + 80) * 140}
          rx={14} ry={7} fill="none" stroke={C.pebble} strokeWidth={4} />
      ))}
      {Array.from({ length: 8 }).map((_, i) => (
        <Weed key={i} x={50 + i * 110 + rand(i) * 40} y={L.mudY + 6} h={50 + rand(i + 3) * 40} seed={i} />
      ))}
      {bank && (
        <g>
          <path d={`M ${L.bankX} ${L.waterY - 10} Q ${L.bankX - 14} ${L.mudY} ${L.bankX - 6} ${H} L ${W} ${H} L ${W} ${L.waterY - 10} Z`}
            fill={C.bank} stroke={C.ink} strokeWidth={5} />
          <path d={`M ${L.bankX - 12} ${L.waterY - 4} Q ${L.bankX + 30} ${L.waterY - 34} ${W} ${L.waterY - 26} L ${W} ${L.waterY + 6} L ${L.bankX - 4} ${L.waterY + 10} Z`}
            fill={C.bankTop} stroke={C.ink} strokeWidth={5} />
        </g>
      )}
    </svg>
  );
};

const Field: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute" }}>
      <Sky bottom={L.groundY + 20} />
      <Sun x={150} y={190} />
      <Cloud x={600} y={540} s={0.85} speed={0.5} />
      <rect x={0} y={L.groundY} width={W} height={H - L.groundY} fill={C.grass} />
      <path d={`M 0 ${L.groundY} Q 540 ${L.groundY - 30} ${W} ${L.groundY}`} fill={C.grass} stroke={C.grassDark} strokeWidth={6} />
      {Array.from({ length: 22 }).map((_, i) => {
        const x = 30 + rand(i) * 1020;
        const y = L.groundY + 50 + rand(i + 30) * 520;
        const s = Math.sin(frame / 16 + i) * 4;
        return <path key={i} d={`M ${x} ${y} l ${-8 + s} -26 M ${x} ${y} l ${8 + s} -26`} stroke={C.grassDark}
          strokeWidth={5} strokeLinecap="round" />;
      })}
    </svg>
  );
};

const Stage: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute" }}>
      <rect x={0} y={0} width={W} height={H} fill={C.stageWall} />
      {Array.from({ length: 12 }).map((_, i) => (
        <line key={i} x1={i * 95} y1={0} x2={i * 95} y2={1250} stroke="#7E5040" strokeWidth={4} />
      ))}
      {Array.from({ length: 10 }).map((_, i) => {
        const tw = 0.5 + 0.5 * Math.sin(frame / 10 + i * 1.7);
        return <path key={i} transform={`translate(${120 + rand(i) * 840} ${120 + rand(i + 4) * 400}) scale(${0.6 + tw * 0.5})`}
          d="M 0 -16 L 4 -4 L 16 0 L 4 4 L 0 16 L -4 4 L -16 0 L -4 -4 Z" fill="#FFE08A" />;
      })}
      <path d="M 0 0 L 170 0 Q 120 700 40 1250 L 0 1250 Z" fill={C.curtain} stroke={C.curtainDark} strokeWidth={6} />
      <path d={`M ${W} 0 L ${W - 170} 0 Q ${W - 120} 700 ${W - 40} 1250 L ${W} 1250 Z`} fill={C.curtain} stroke={C.curtainDark} strokeWidth={6} />
      <rect x={0} y={1250} width={W} height={H - 1250} fill={C.stageFloor} />
      {Array.from({ length: 8 }).map((_, i) => (
        <line key={i} x1={0} y1={1300 + i * 80} x2={W} y2={1300 + i * 80} stroke="#5A3826" strokeWidth={4} />
      ))}
    </svg>
  );
};

const Dry: React.FC = () => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute" }}>
    <Sky bottom={L.groundY + 20} warm />
    <Sun x={860} y={300} cool />
    <rect x={0} y={L.groundY} width={W} height={H - L.groundY} fill="#E3B062" />
    {Array.from({ length: 14 }).map((_, i) => {
      const x = 40 + rand(i) * 980;
      const y = L.groundY + 60 + rand(i + 7) * 520;
      return <path key={i} d={`M ${x} ${y} l 18 22 l -12 16 l 20 20`} stroke="#A8752F" strokeWidth={5}
        fill="none" strokeLinecap="round" />;
    })}
  </svg>
);

// Road scenes: ground line at ROAD_Y (bike wheels / feet stand on it).
export const ROAD_Y = 1290;

const Road: React.FC<{ night?: boolean; scroll?: boolean }> = ({ night, scroll }) => {
  const frame = useCurrentFrame();
  const shift = scroll ? (frame * 22) % 160 : 0;
  const sky = night ? ["#0E1630", "#26365F"] : [C.skyTop, C.skyBottom];
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute" }}>
      <defs>
        <linearGradient id="roadSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={1120} fill="url(#roadSky)" />
      {night ? (
        <g>
          {Array.from({ length: 26 }).map((_, i) => (
            <circle key={i} cx={rand(i) * W} cy={60 + rand(i + 50) * 820} r={2 + rand(i + 9) * 3} fill="#FFF6D8"
              opacity={0.4 + 0.6 * Math.abs(Math.sin(frame / 14 + i))} />
          ))}
          <circle cx={880} cy={210} r={120} fill="rgba(255,244,200,0.10)" />
          <circle cx={880} cy={210} r={70} fill="#FFF2C2" stroke={C.ink} strokeWidth={4} />
          <circle cx={912} cy={190} r={62} fill={sky[0]} />
        </g>
      ) : (
        <g>
          <Sun x={150} y={190} />
          <Cloud x={600} y={540} s={0.85} speed={0.5} />
        </g>
      )}
      {/* distant trees */}
      {Array.from({ length: 9 }).map((_, i) => {
        const x = ((i * 140 + 40 - (scroll ? frame * 3 : 0)) % (W + 200) + W + 200) % (W + 200) - 100;
        const h = 90 + rand(i + 3) * 60;
        return (
          <g key={i}>
            <rect x={x - 8} y={1110 - 30} width={16} height={40} fill={night ? "#1A1A22" : "#6E4B2A"} />
            <ellipse cx={x} cy={1100 - h / 2} rx={60} ry={h / 1.6} fill={night ? "#16251E" : "#4E9A45"} stroke={C.ink} strokeWidth={night ? 0 : 4} />
          </g>
        );
      })}
      <rect x={0} y={1110} width={W} height={H - 1110} fill={night ? "#1C3326" : C.grass} />
      <rect x={0} y={ROAD_Y - 110} width={W} height={180} fill={night ? "#343A42" : "#7D838A"} stroke={C.ink} strokeWidth={5} />
      {Array.from({ length: 9 }).map((_, i) => (
        <rect key={i} x={i * 160 - shift} y={ROAD_Y - 28} width={90} height={14} rx={6} fill={night ? "#9A9070" : "#F4F1E4"} />
      ))}
      {night &&
        [0, 1, 2].map((i) => {
          const x = ((frame * (0.8 + i * 0.4) + i * 400) % (W + 900)) - 450;
          return <ellipse key={i} cx={x} cy={950 + i * 150} rx={460} ry={70} fill="rgba(220,230,245,0.16)" />;
        })}
    </svg>
  );
};

const Wall: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute" }}>
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F6E7CB" />
          <stop offset="1" stopColor="#EBCFA2" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="url(#wall)" />
      {Array.from({ length: 14 }).map((_, i) => (
        <path key={i} d={`M ${i * 110 - 400} 0 L ${i * 110 + 400} ${H}`} stroke="rgba(180,130,70,0.08)" strokeWidth={34} />
      ))}
      {Array.from({ length: 8 }).map((_, i) => {
        const tw = 0.5 + 0.5 * Math.sin(frame / 12 + i * 1.9);
        return <path key={i} transform={`translate(${80 + rand(i + 11) * 920} ${520 + rand(i + 2) * 600}) scale(${0.5 + tw * 0.5})`}
          d="M 0 -16 L 4 -4 L 16 0 L 4 4 L 0 16 L -4 4 L -16 0 L -4 -4 Z" fill="#E8A93B" opacity={0.6} />;
      })}
      <rect x={0} y={1380} width={W} height={H - 1380} fill="#C99A62" />
      <line x1={0} y1={1380} x2={W} y2={1380} stroke={C.ink} strokeWidth={5} />
    </svg>
  );
};

export const SceneBackground: React.FC<{ bg: Background; bank?: boolean; scroll?: boolean; tint?: Tint }> = ({ bg, bank, scroll, tint }) => (
  <AbsoluteFill>
    {bg === "pond" && <Pond bank={bank} />}
    {bg === "field" && <Field />}
    {bg === "stage" && <Stage />}
    {bg === "dry" && <Dry />}
    {bg === "road" && <Road scroll={scroll} />}
    {bg === "night" && <Road night scroll={scroll} />}
    {bg === "wall" && <Wall />}
    {bg === "mahfil" && <MahfilBackground tint={tint} />}
    {bg === "room" && <Room tint={tint} />}
  </AbsoluteFill>
);

// Mud drawn OVER the actors, so a fish can dive into it and disappear.
export const MudFront: React.FC<{ bank?: boolean }> = ({ bank }) => {
  const right = bank ? L.bankX - 4 : W;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute" }}>
      <path d={`M 0 ${L.mudY} Q ${right / 4} ${L.mudY - 16} ${right / 2} ${L.mudY} T ${right} ${L.mudY} L ${right} ${H} L 0 ${H} Z`}
        fill={C.mud} stroke={C.mudDark} strokeWidth={6} />
      {Array.from({ length: 12 }).map((_, i) => (
        <ellipse key={i} cx={40 + rand(i + 60) * (right - 80)} cy={L.mudY + 40 + rand(i + 80) * 140}
          rx={14} ry={7} fill="none" stroke={C.pebble} strokeWidth={4} />
      ))}
      {Array.from({ length: 7 }).map((_, i) => (
        <Weed key={i} x={50 + i * (right / 7) + rand(i) * 40} y={L.mudY + 6} h={50 + rand(i + 3) * 40} seed={i} />
      ))}
    </svg>
  );
};
