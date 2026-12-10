// People: a configurable person (preacher, grandfather, father, Kalu...), a seated
// crowd, and a smoky shadow figure. All drawn front-facing, feet at (0, 0).
import React from "react";
import { interpolate } from "remotion";
import { clamp, theme } from "../theme";
import type { Look, Mood, Pose, PoseChange } from "../types";
import { Eye, mouthOpen } from "./parts";

const C = theme.colors;

// Arm angles in degrees: [upper, lower] for [left, right]. 0 = hanging down,
// 90 = straight out to the side, 180 = straight up; lower is added to upper.
type Arms = [[number, number], [number, number]];
const POSES: Partial<Record<Pose, Arms>> & { stand: Arms } = {
  stand: [[8, 8], [8, 8]],
  raise: [[8, 8], [165, 8]],
  point: [[8, 8], [95, -8]],
  "both-up": [[150, 15], [150, 15]],
  call: [[8, 8], [135, -40]],
  wave: [[8, 8], [150, 20]],
  shiver: [[25, -95], [25, -95]],
  hold: [[35, -55], [35, -55]],
  sit: [[35, -55], [35, -55]],
};

function currentPose(poses: PoseChange[] | undefined, frame: number): { arms: Arms; pose: Pose } {
  const list = poses ?? [];
  let cur: Pose = "stand";
  let prev: Pose = "stand";
  let at = -100;
  for (const p of list) {
    if (frame >= p.at) {
      prev = cur;
      cur = p.pose;
      at = p.at <= 0 ? -100 : p.at; // a pose set at the scene start is already in place
    }
  }
  const t = interpolate(frame, [at, at + 7], [0, 1], { ...clamp, easing: theme.ease.out });
  const a = POSES[prev] ?? POSES.stand;
  const b = POSES[cur] ?? POSES.stand;
  const mix = (i: 0 | 1, j: 0 | 1) => a[i][j] + (b[i][j] - a[i][j]) * t;
  return { arms: [[mix(0, 0), mix(0, 1)], [mix(1, 0), mix(1, 1)]], pose: cur };
}

const dir = (deg: number, side: number) => {
  const r = (deg * Math.PI) / 180;
  return { x: Math.sin(r) * side, y: Math.cos(r) };
};

const Arm: React.FC<{ side: number; upper: number; lower: number; shirt: string; skin: string; finger?: boolean }> = (
  { side, upper, lower, shirt, skin, finger },
) => {
  const sx = 48 * side;
  const sy = -246;
  const d1 = dir(upper, side);
  const ex = sx + d1.x * 72;
  const ey = sy + d1.y * 72;
  const d2 = dir(upper + lower, side);
  const hx = ex + d2.x * 64;
  const hy = ey + d2.y * 64;
  const path = `M ${sx} ${sy} L ${ex} ${ey} L ${hx} ${hy}`;
  return (
    <g>
      <path d={path} stroke={C.ink} strokeWidth={30} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={path} stroke={shirt} strokeWidth={22} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {finger && (
        <rect x={hx - 5} y={hy - 34} width={10} height={30} rx={5} fill={skin} stroke={C.ink} strokeWidth={3}
          transform={`rotate(${180 - (upper + lower)} ${hx} ${hy})`} />
      )}
      <circle cx={hx} cy={hy} r={14} fill={skin} stroke={C.ink} strokeWidth={4} />
    </g>
  );
};

const BEARD: Record<string, string> = { white: "#F4F1EA", black: "#2B2420", grey: "#A9A49B" };

const Head: React.FC<{ look: Look; mood: Mood; frame: number; talking: boolean }> = ({ look, mood, frame, talking }) => {
  const skin = look.skin ?? C.skin;
  const open = mouthOpen(frame, talking);
  const beard = look.beard && look.beard !== "none" ? BEARD[look.beard] : null;
  return (
    <g>
      <circle cx={-44} cy={-300} r={10} fill={skin} stroke={C.ink} strokeWidth={4} />
      <circle cx={44} cy={-300} r={10} fill={skin} stroke={C.ink} strokeWidth={4} />
      <circle cx={0} cy={-300} r={44} fill={skin} stroke={C.ink} strokeWidth={5} />
      {beard && (
        <path d="M -42 -306 Q -50 -250 0 -226 Q 50 -250 42 -306 Q 34 -276 0 -272 Q -34 -276 -42 -306 Z"
          fill={beard} stroke={C.ink} strokeWidth={4} strokeLinejoin="round" />
      )}
      {/* eyes */}
      {look.glasses ? (
        <g>
          <ellipse cx={-17} cy={-308} rx={15} ry={11} fill={C.ink} />
          <ellipse cx={17} cy={-308} rx={15} ry={11} fill={C.ink} />
          <line x1={-3} y1={-310} x2={3} y2={-310} stroke={C.ink} strokeWidth={4} />
        </g>
      ) : (
        <g>
          <Eye x={-16} y={-308} r={10} mood={mood === "cheer" ? "laugh" : mood} frame={frame} />
          <Eye x={16} y={-308} r={10} mood={mood === "cheer" ? "laugh" : mood} frame={frame} />
        </g>
      )}
      {/* brows: worried when sweating/crying, raised when shocked */}
      {(mood === "sweat" || mood === "cry" || mood === "shiver") && (
        <path d="M -28 -326 L -8 -320 M 28 -326 L 8 -320" stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
      )}
      {mood === "shock" && <path d="M -28 -330 Q -16 -338 -6 -330 M 28 -330 Q 16 -338 6 -330" stroke={C.ink} strokeWidth={4} fill="none" />}
      {(look.mustache || beard) && (
        <path d="M -20 -288 Q -10 -280 0 -286 Q 10 -280 20 -288 Q 10 -276 0 -281 Q -10 -276 -20 -288 Z"
          fill={beard ?? C.ink} stroke={C.ink} strokeWidth={2.5} />
      )}
      {open > 0.05 ? (
        <ellipse cx={0} cy={-268} rx={10 + open * 2} ry={3 + open * 9} fill="#5A1820" stroke={C.ink} strokeWidth={3} />
      ) : mood === "laugh" || mood === "cheer" ? (
        <path d="M -14 -272 Q 0 -256 14 -272 Z" fill="#5A1820" stroke={C.ink} strokeWidth={3} />
      ) : (
        <path d={mood === "sweat" || mood === "cry" ? "M -10 -264 Q 0 -272 10 -264" : "M -10 -270 Q 0 -263 10 -270"}
          stroke={C.ink} strokeWidth={4} fill="none" strokeLinecap="round" />
      )}
      {/* headwear */}
      {(look.cap ?? "tupi") === "tupi" && (
        <g>
          <path d="M -40 -318 Q -40 -356 0 -358 Q 40 -356 40 -318 Z" fill="#FBFBF7" stroke={C.ink} strokeWidth={4} />
          <path d="M -30 -330 L 30 -330 M -22 -344 L 22 -344" stroke="#D9D4C5" strokeWidth={3} strokeDasharray="4 5" />
        </g>
      )}
      {look.cap === "pagri" && (
        <g>
          <ellipse cx={0} cy={-338} rx={54} ry={30} fill="#FBFBF7" stroke={C.ink} strokeWidth={4} />
          <path d="M -46 -330 Q 0 -350 46 -332 M -40 -346 Q 0 -364 40 -346" stroke="#D9D4C5" strokeWidth={4} fill="none" />
        </g>
      )}
      {look.cap === "helmet" && (
        <g>
          <path d="M -50 -300 Q -54 -362 0 -364 Q 54 -362 50 -300 Z" fill="#D9472B" stroke={C.ink} strokeWidth={5} />
          <path d="M -50 -318 L 50 -318" stroke={C.ink} strokeWidth={4} />
        </g>
      )}
      {look.cap === "mathal" && (
        <path d="M -86 -326 Q 0 -344 86 -326 L 0 -412 Z" fill={C.hat} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
      )}
      {look.cap === "orna" && (
        <g>
          <path d="M -60 -262 Q -70 -366 0 -366 Q 70 -366 60 -262 Q 48 -330 0 -334 Q -48 -330 -60 -262 Z"
            fill={look.shawl ?? "#D94F7A"} stroke={C.ink} strokeWidth={4} strokeLinejoin="round" />
          <path d="M -40 -330 Q -46 -308 -44 -296 M 40 -330 Q 46 -308 44 -296" stroke="#1E1A17" strokeWidth={9} strokeLinecap="round" />
        </g>
      )}
      {look.cap === "none" && (
        <path d="M -44 -306 Q -46 -352 0 -350 Q 46 -352 44 -306 Q 30 -334 0 -332 Q -30 -334 -44 -306 Z"
          fill={look.hair ?? "#1E1A17"} stroke={C.ink} strokeWidth={3} />
      )}
    </g>
  );
};

export const Person: React.FC<{ look?: Look; poses?: PoseChange[]; mood: Mood; frame: number; talking: boolean }> = (
  { look = {}, poses, mood, frame, talking },
) => {
  const { arms, pose } = currentPose(poses, frame);
  const shirt = look.shirt ?? "#F7F4EC";
  const pants = look.pants ?? "#EDE8DC";
  const skin = look.skin ?? C.skin;
  // talking gesture and waving add life to the arms
  const talkBob = talking && (pose === "stand" || pose === "raise" || pose === "point") ? Math.sin(frame / 5) * 7 : 0;
  const waveBob = pose === "wave" ? Math.sin(frame / 3) * 18 : 0;
  const L = arms[0];
  const R = arms[1];
  return (
    <g>
      {pose !== "sit" && (
        <g>
          <rect x={-32} y={-74} width={24} height={70} rx={8} fill={pants} stroke={C.ink} strokeWidth={4} />
          <rect x={8} y={-74} width={24} height={70} rx={8} fill={pants} stroke={C.ink} strokeWidth={4} />
          <ellipse cx={-22} cy={-2} rx={20} ry={9} fill={C.ink} />
          <ellipse cx={22} cy={-2} rx={20} ry={9} fill={C.ink} />
        </g>
      )}
      {/* panjabi */}
      <path d="M -52 -256 Q 0 -270 52 -256 L 64 -62 Q 0 -54 -64 -62 Z" fill={shirt} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
      <path d="M 0 -258 L 0 -196" stroke={C.ink} strokeWidth={3} opacity={0.6} />
      <circle cx={0} cy={-236} r={3} fill={C.ink} opacity={0.6} />
      <circle cx={0} cy={-216} r={3} fill={C.ink} opacity={0.6} />
      {look.shawl && (
        <path d="M -54 -258 Q 0 -232 54 -258 L 58 -196 Q 30 -214 22 -244 Q 0 -230 -22 -244 Q -30 -214 -58 -196 Z"
          fill={look.shawl} stroke={C.ink} strokeWidth={4} />
      )}
      <Arm side={-1} upper={L[0]} lower={L[1]} shirt={shirt} skin={skin} />
      <Arm side={1} upper={R[0] + talkBob + waveBob} lower={R[1]} shirt={shirt} skin={skin} finger={pose === "raise"} />
      <Head look={look} mood={mood} frame={frame} talking={talking} />
    </g>
  );
};

const CROWD_SHIRTS = ["#5FA35A", "#D9762B", "#4F7CC2", "#9A62B8", "#C9473A", "#3E9C9A"];

export const Crowd: React.FC<{ count?: number; mood: Mood; frame: number }> = ({ count = 5, mood, frame }) => {
  const gap = 150;
  const x0 = -((count - 1) * gap) / 2;
  return (
    <g>
      {Array.from({ length: count }).map((_, i) => {
        const x = x0 + i * gap;
        const bounce = mood === "cheer" ? Math.abs(Math.sin(frame / 4 + i * 1.3)) * -16 : Math.sin(frame / 18 + i) * 2;
        const shirt = CROWD_SHIRTS[i % CROWD_SHIRTS.length];
        const armsUp = mood === "cheer";
        return (
          <g key={i} transform={`translate(${x} ${bounce})`}>
            {armsUp && (
              <g>
                <path d={`M -40 -70 L -62 -150`} stroke={C.ink} strokeWidth={24} strokeLinecap="round" />
                <path d={`M -40 -70 L -62 -150`} stroke={shirt} strokeWidth={16} strokeLinecap="round" />
                <circle cx={-62} cy={-152} r={11} fill={C.skin} stroke={C.ink} strokeWidth={3} />
                <path d={`M 40 -70 L 62 -150`} stroke={C.ink} strokeWidth={24} strokeLinecap="round" />
                <path d={`M 40 -70 L 62 -150`} stroke={shirt} strokeWidth={16} strokeLinecap="round" />
                <circle cx={62} cy={-152} r={11} fill={C.skin} stroke={C.ink} strokeWidth={3} />
              </g>
            )}
            <path d="M -58 0 Q -60 -80 0 -86 Q 60 -80 58 0 Z" fill={shirt} stroke={C.ink} strokeWidth={4} />
            <circle cx={0} cy={-118} r={36} fill={C.skin} stroke={C.ink} strokeWidth={4} />
            <path d="M -32 -128 Q -32 -160 0 -160 Q 32 -160 32 -128 Z" fill="#FBFBF7" stroke={C.ink} strokeWidth={3} />
            <Eye x={-12} y={-118} r={8} mood={mood === "cheer" ? "laugh" : mood} frame={frame + i * 17} />
            <Eye x={12} y={-118} r={8} mood={mood === "cheer" ? "laugh" : mood} frame={frame + i * 17} />
            {mood === "cheer" || mood === "shock" ? (
              <ellipse cx={0} cy={-96} rx={9} ry={mood === "cheer" ? 9 + Math.abs(Math.sin(frame / 3 + i)) * 5 : 8} fill="#5A1820" stroke={C.ink} strokeWidth={3} />
            ) : (
              <path d="M -8 -98 Q 0 -92 8 -98" stroke={C.ink} strokeWidth={3} fill="none" strokeLinecap="round" />
            )}
          </g>
        );
      })}
    </g>
  );
};

// A smoky shadow figure with little horns and glowing eyes.
export const Shadow: React.FC<{ frame: number; mood: Mood }> = ({ frame, mood }) => {
  let edge = "";
  for (let i = 0; i <= 8; i++) {
    const x = 110 - i * 27.5;
    const y = Math.sin(frame / 5 + i * 1.4) * 14;
    edge += ` L ${x} ${y}`;
  }
  const grin = mood === "laugh" || mood === "cheer";
  return (
    <g>
      <ellipse cx={0} cy={-170} rx={170} ry={210} fill="rgba(110,40,140,0.18)" />
      <path d={`M -110 0 Q -130 -200 -70 -290 Q 0 -360 70 -290 Q 130 -200 110 0 ${edge} Z`} fill="#2A1B3D" stroke="#120A1C" strokeWidth={5} opacity={0.95} />
      <path d="M -52 -306 Q -70 -350 -44 -372 Q -46 -340 -30 -318 Z" fill="#2A1B3D" stroke="#120A1C" strokeWidth={4} />
      <path d="M 52 -306 Q 70 -350 44 -372 Q 46 -340 30 -318 Z" fill="#2A1B3D" stroke="#120A1C" strokeWidth={4} />
      <g>
        <ellipse cx={-30} cy={-240} rx={18} ry={11} fill="#FF4B4B" transform="rotate(14 -30 -240)" />
        <ellipse cx={30} cy={-240} rx={18} ry={11} fill="#FF4B4B" transform="rotate(-14 30 -240)" />
        <circle cx={-30} cy={-240} r={30} fill="rgba(255,75,75,0.18)" />
        <circle cx={30} cy={-240} r={30} fill="rgba(255,75,75,0.18)" />
      </g>
      <path d={grin ? "M -40 -196 Q 0 -160 40 -196 Q 0 -178 -40 -196 Z" : "M -34 -192 Q 0 -176 34 -192"} fill={grin ? "#FFF5F5" : "none"}
        stroke="#FFDADA" strokeWidth={4} />
    </g>
  );
};
