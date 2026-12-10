import React from "react";
import { AbsoluteFill, Audio, interpolate, Sequence, Series, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, theme } from "./theme";
import type { Scene, StoryProps } from "./types";
import { MudFront, SceneBackground } from "./components/Backgrounds";
import { ActorView } from "./components/Actors";
import { Finish, KeywordTag, SpeechBubble, SubtitleBox, TitlePill } from "./components/Overlay";
import { StickerView } from "./components/Mahfil";

const SceneView: React.FC<{ scene: Scene; first: boolean; mahfil: boolean }> = ({ scene, first, mahfil }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // the speaker of the line being heard right now talks (mouth moves)
  const speaking = scene.lines.find((l) => frame >= l.start && frame < l.start + l.dur)?.speaker;
  // quick scale-through into every scene after the first
  const enter = first ? 1 : interpolate(frame, [0, Math.round(fps * 0.3)], [0, 1], { ...clamp, easing: theme.ease.out });
  const byId = Object.fromEntries(scene.actors.map((a) => [a.id, a]));
  return (
    <AbsoluteFill>
      {/* punch-in cut: the new scene lands slightly zoomed and settles */}
      <AbsoluteFill style={{ transform: `scale(${1.07 - 0.07 * enter})` }}>
        <SceneBackground bg={scene.bg} bank={scene.bank} scroll={scene.scroll} tint={scene.tint} />
        {scene.actors.map((a) => a.kind === "sticker" ? null : <ActorView key={a.id} actor={a} speaker={speaking} />)}
        {scene.actors.map((a) => a.kind === "sticker" ? <StickerView key={a.id} actor={a} /> : null)}
        {scene.bg === "pond" && <MudFront bank={scene.bank} />}
        {scene.bubbles.map((b, i) => byId[b.actor] ? <SpeechBubble key={i} bubble={b} actor={byId[b.actor]} /> : null)}
      </AbsoluteFill>
      {!mahfil && <KeywordTag text={scene.tag} />}
      <SubtitleBox lines={scene.lines} first={first} variant={mahfil ? "mahfil" : "classic"} />
      {scene.lines.map((l, i) => l.audio ? (
        <Sequence key={`l${i}`} from={l.start} durationInFrames={l.dur + 2}>
          <Audio src={staticFile(l.audio)} />
        </Sequence>
      ) : null)}
      {scene.sfx.map((s, i) => (
        <Sequence key={`s${i}`} from={Math.max(0, s.at)} durationInFrames={Math.round(fps * 2)}>
          <Audio src={staticFile(`sfx/${s.name}.wav`)} volume={s.volume ?? 0.5} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

// Background music: loops, fades in and out, sits well under the voices.
const Music: React.FC<{ src: string; volume: number }> = ({ src, volume }) => {
  const { fps, durationInFrames } = useVideoConfig();
  return (
    <Audio src={staticFile(src)} loop volume={(f) =>
      volume * interpolate(f, [0, fps * 0.6, durationInFrames - fps * 1.2, durationInFrames - 2], [0, 1, 1, 0], clamp)} />
  );
};

export const Story: React.FC<StoryProps> = ({ title, look, scenes, music, musicVolume, voiceover, voiceVolume }) => (
  <AbsoluteFill style={{ background: theme.colors.skyBottom }}>
    <Series>
      {scenes.map((s, i) => (
        <Series.Sequence key={i} durationInFrames={s.durationInFrames}>
          <SceneView scene={s} first={i === 0} mahfil={look === "mahfil"} />
        </Series.Sequence>
      ))}
    </Series>
    {look !== "mahfil" && <TitlePill text={title} />}
    <Finish />
    {music && <Music src={music} volume={musicVolume} />}
    {voiceover && <Audio src={staticFile(voiceover)} volume={voiceVolume ?? 1} />}
  </AbsoluteFill>
);
