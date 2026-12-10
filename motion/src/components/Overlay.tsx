import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, theme } from "../theme";
import type { Actor, Bubble, Line } from "../types";
import { actorState, headPosition } from "./Actors";

const C = theme.colors;

// Fixed blue title pill (the only hero-coloured element).
export const TitlePill: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: theme.spring.bouncy });
  const breathe = 1 + Math.sin(frame / 24) * 0.012;
  return (
    <AbsoluteFill style={{ alignItems: "center", top: 300, height: 130 }}>
      <div style={{
        background: C.titleBg, color: C.titleText, fontFamily: theme.fonts.title, fontWeight: 800,
        fontSize: 82, lineHeight: 1.05, padding: "14px 48px 6px", borderRadius: 26,
        boxShadow: "0 8px 0 rgba(20,60,110,0.35)",
        transform: `translateY(${interpolate(s, [0, 1], [-40, 0])}px) scale(${s * breathe})`, opacity: Math.min(1, s * 2),
      }}>{text}</div>
    </AbsoluteFill>
  );
};

// Small keyword tag at the top; pops whenever the scene changes.
export const KeywordTag: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - 2, fps, config: theme.spring.snappy });
  return (
    <AbsoluteFill style={{ alignItems: "center", top: 150, height: 100 }}>
      <div style={{
        background: C.cream, color: C.ink, fontFamily: theme.fonts.body, fontWeight: 700, fontSize: 44,
        padding: "8px 34px 2px", borderRadius: 999, border: `5px solid ${C.tagBorder}`,
        transform: `translateY(${interpolate(s, [0, 1], [-18, 0])}px) scale(${interpolate(s, [0, 1], [0.7, 1])})`,
        opacity: Math.min(1, s * 2),
      }}>{text}</div>
    </AbsoluteFill>
  );
};

// Splits a line into plain and highlighted pieces (longest phrase first).
function splitHighlights(text: string, phrases: string[]): { t: string; hi: boolean }[] {
  const sorted = [...phrases].filter(Boolean).sort((a, b) => b.length - a.length);
  let parts: { t: string; hi: boolean }[] = [{ t: text, hi: false }];
  for (const p of sorted) {
    parts = parts.flatMap((part) => {
      if (part.hi || !part.t.includes(p)) return [part];
      const out: { t: string; hi: boolean }[] = [];
      part.t.split(p).forEach((chunk, i, arr) => {
        if (chunk) out.push({ t: chunk, hi: false });
        if (i < arr.length - 1) out.push({ t: p, hi: true });
      });
      return out;
    });
  }
  return parts;
}

// The box stays on screen across scenes (it only slides in once, at the very start);
// the text inside changes with every line.
// mahfil look: dark navy box with a gold border; yellow box for the crowd and stage notes
const BOX = {
  classic: { top: 1450, bg: C.cream, border: `5px solid ${C.ink}`, radius: 30, color: C.ink, hi: C.highlight, weight: 600, shadow: "0 10px 0 rgba(43,33,24,0.28)" },
  mahfil: { top: 1440, bg: "#161A2E", border: "6px solid #F2A81D", radius: 22, color: "#FFFFFF", hi: "#FFD54A", weight: 700, shadow: "0 10px 0 rgba(0,0,0,0.35)" },
  yellow: { top: 1440, bg: "#FFD43B", border: `6px solid ${C.ink}`, radius: 22, color: C.ink, hi: "#B3261E", weight: 700, shadow: "0 10px 0 rgba(0,0,0,0.35)" },
};

export const SubtitleBox: React.FC<{ lines: Line[]; first: boolean; variant?: "classic" | "mahfil" }> = ({ lines, first, variant = "classic" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const base = BOX[variant];
  const boxIn = first ? spring({ frame, fps, config: theme.spring.smooth }) : 1;
  if (!lines.length) return null;
  // the line on screen = last one that has started; a first line that starts within
  // ~0.4s shows from the cut, a later one waits (empty box) so text never runs ahead of speech
  let idx = lines[0].start <= Math.round(fps * 0.4) ? 0 : -1;
  lines.forEach((l, i) => { if (frame >= l.start) idx = i; });
  if (idx < 0) {
    return (
      <AbsoluteFill style={{ alignItems: "center", top: base.top, height: 300, justifyContent: "flex-start" }}>
        <div style={{ width: 940, minHeight: 170, boxSizing: "border-box", background: base.bg, border: base.border, borderRadius: base.radius,
          boxShadow: base.shadow, opacity: Math.min(1, boxIn * 2),
          transform: `translateY(${interpolate(boxIn, [0, 1], [80, 0])}px)` }} />
      </AbsoluteFill>
    );
  }
  const line = lines[idx];
  const local = idx === 0 ? frame : frame - line.start;
  const tIn = spring({ frame: local, fps, config: theme.spring.snappy });
  const quoted = line.quote ?? (variant === "classic" && line.speaker !== "narrator");
  const parts = splitHighlights(line.text, line.highlight);
  const box = variant === "mahfil" && line.box === "yellow" ? BOX.yellow : base;
  return (
    <AbsoluteFill style={{ alignItems: "center", top: box.top, height: 300, justifyContent: "flex-start" }}>
      <div style={{
        width: 940, minHeight: 170, boxSizing: "border-box", padding: "26px 40px 18px",
        background: box.bg, border: box.border, borderRadius: box.radius,
        boxShadow: box.shadow, display: "flex", alignItems: "center", justifyContent: "center",
        transform: `translateY(${interpolate(boxIn, [0, 1], [80, 0])}px)`, opacity: Math.min(1, boxIn * 2),
      }}>
        <div style={{
          fontFamily: theme.fonts.body, fontWeight: box.weight, fontSize: 50, lineHeight: 1.45, color: box.color, textAlign: "center", whiteSpace: "pre-line",
          transform: `translateY(${interpolate(tIn, [0, 1], [16, 0])}px)`, opacity: Math.min(1, tIn * 1.6),
        }}>
          {quoted && "“"}
          {parts.map((p, i) => (
            <span key={i} style={p.hi ? { color: box.hi, fontWeight: 700 } : undefined}>{p.t}</span>
          ))}
          {quoted && "”"}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const SpeechBubble: React.FC<{ bubble: Bubble; actor: Actor }> = ({ bubble, actor }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const local = frame - bubble.at;
  if (local < 0 || local > bubble.dur) return null;
  const st = actorState(actor, frame, fps, width);
  const head = headPosition(actor, st);
  const side = bubble.side ?? (head.x > width / 2 ? "left" : "right");
  const s = spring({ frame: local, fps, config: theme.spring.bouncy });
  const out = interpolate(local, [bubble.dur - 7, bubble.dur], [1, 0], { ...clamp, easing: theme.ease.in });
  const k = s * out;
  const dir = side === "left" ? -1 : 1;
  // above the head if there is room under the title; otherwise beside the head.
  // Always inside the frame and away from the edges.
  const above = head.y - 110 - 100 >= 450;
  const bx = Math.min(width - 150, Math.max(150, head.x + dir * (above ? 110 : 200)));
  const by = above ? head.y - 110 : Math.max(560, head.y + 40);
  return (
    <div style={{
      position: "absolute", left: bx, top: by, transform: `translate(-50%, -100%) scale(${k}) rotate(${(1 - s) * -8 * dir}deg)`,
      transformOrigin: side === "left" ? "100% 100%" : "0% 100%", opacity: Math.min(1, k * 2),
    }}>
      <div style={{
        position: "relative", background: C.white, border: `5px solid ${C.ink}`, borderRadius: 34,
        padding: "8px 30px 0", fontFamily: theme.fonts.body, fontWeight: 700, fontSize: 46, color: C.ink, whiteSpace: "nowrap",
        boxShadow: "0 6px 0 rgba(43,33,24,0.22)",
      }}>
        {bubble.text}
        <svg width={60} height={50} style={{ position: "absolute", top: "100%", marginTop: -6, [side === "left" ? "right" : "left"]: 24 }}>
          <path d={side === "left" ? "M 8 0 L 52 46 L 40 0" : "M 52 0 L 8 46 L 20 0"} fill={C.white} stroke={C.ink}
            strokeWidth={5} strokeLinejoin="round" />
          <rect x={side === "left" ? 4 : 16} y={0} width={42} height={7} fill={C.white} />
        </svg>
      </div>
    </div>
  );
};

export const Finish: React.FC = () => {
  const frame = useCurrentFrame();
  const noise = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E")`;
  return (
    <>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(255,240,210,0.06), rgba(60,30,10,0.06))" }} />
      <AbsoluteFill style={{
        backgroundImage: noise, backgroundSize: "220px", opacity: 0.05, mixBlendMode: "multiply",
        backgroundPosition: `${(frame * 7) % 220}px ${(frame * 13) % 220}px`,
      }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 60%, rgba(0,0,0,0.18) 100%)" }} />
    </>
  );
};
