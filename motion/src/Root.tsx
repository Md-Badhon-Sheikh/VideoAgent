import React from "react";
import { Composition } from "remotion";
import { Story } from "./Story";
import { theme } from "./theme";
import type { StoryProps } from "./types";

// Shown in Remotion Studio when no props file is passed.
const preview: StoryProps = {
  title: "অ ব্যাঙ ভাই",
  music: null,
  musicVolume: 0.12,
  scenes: [{
    tag: "পুকুর", bg: "pond", bank: true, durationInFrames: 120,
    lines: [{ speaker: "narrator", text: "এক পুকুরে থাকত এক অলস ব্যাঙ।", highlight: ["অলস ব্যাঙ"], start: 0, dur: 110, audio: null }],
    actors: [
      { id: "pad", kind: "pad", x: 330, y: 662, enter: "pop" },
      { id: "frog", kind: "frog", x: 330, y: 656, onPad: true, enter: "pop", enterAt: 6, moods: [{ at: 0, mood: "sleep" }] },
      { id: "eel", kind: "eel", x: 560, y: 1080, enter: "slide-left", enterAt: 12 },
      { id: "man", kind: "fisherman", x: 975, y: 628, scale: 0.9, flip: true, enter: "slide-right", enterAt: 20 },
    ],
    bubbles: [{ actor: "eel", text: "হুঁ...", at: 40, dur: 50 }],
    sfx: [],
  }],
};

export const Root: React.FC = () => (
  <Composition
    id="Story"
    component={Story}
    width={theme.layout.width}
    height={theme.layout.height}
    fps={30}
    durationInFrames={120}
    defaultProps={preview}
    calculateMetadata={({ props }) => ({
      durationInFrames: Math.max(1, props.scenes.reduce((sum, s) => sum + s.durationInFrames, 0)),
    })}
  />
);
