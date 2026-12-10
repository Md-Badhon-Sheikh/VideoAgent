import React from "react";
import { theme } from "../theme";
import type { Mood } from "../types";

const C = theme.colors;

export const mouthOpen = (frame: number, talking: boolean) =>
  talking ? Math.abs(Math.sin(frame / 2.6)) * (0.6 + 0.4 * Math.abs(Math.sin(frame / 7.3))) : 0;

export const Eye: React.FC<{ x: number; y: number; r: number; mood: Mood; frame: number; look?: number }> = ({ x, y, r, mood, frame, look = 0 }) => {
  if (mood === "laugh" || mood === "sleep") {
    // closed, happy or sleepy eyes
    const d = mood === "laugh" ? `M ${x - r * 0.7} ${y + 2} Q ${x} ${y - r * 0.8} ${x + r * 0.7} ${y + 2}`
      : `M ${x - r * 0.7} ${y} Q ${x} ${y + r * 0.6} ${x + r * 0.7} ${y}`;
    return <path d={d} stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" />;
  }
  const blink = frame % 96 > 91 ? 0.15 : 1;
  const big = mood === "shock" ? 1.2 : 1;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={r * big} ry={r * big * blink} fill={C.white} stroke={C.ink} strokeWidth={4} />
      {blink > 0.5 && <circle cx={x + look * r * 0.35} cy={y} r={r * (mood === "shock" ? 0.3 : 0.45)} fill={C.ink} />}
    </g>
  );
};

