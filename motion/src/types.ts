// Props written by motion_video.py. All times are already in frames,
// relative to the start of the scene they belong to.

export type ActorKind =
  | "eel" | "frog" | "fisherman" | "net" | "pad"
  | "person" | "crowd" | "shadow" | "cow" | "stake" | "bike"
  | "sign" | "card" | "calendar" | "clock" | "gauge" | "pump" | "stairs" | "podium";
export type Mood = "idle" | "sweat" | "cry" | "laugh" | "shock" | "sleep" | "cheer" | "shiver";
export type Pose = "stand" | "raise" | "point" | "both-up" | "call" | "wave" | "shiver" | "hold" | "sit";
export type Background = "pond" | "field" | "stage" | "dry" | "road" | "night" | "wall";

// How a person looks (all optional).
export interface Look {
  skin?: string;
  beard?: "white" | "black" | "grey" | "none";
  cap?: "tupi" | "pagri" | "helmet" | "mathal" | "none";
  shirt?: string; // panjabi colour
  pants?: string;
  shawl?: string;
  glasses?: boolean;
  mustache?: boolean;
  hair?: string;
}
export type Enter = "pop" | "slide-left" | "slide-right" | "drop" | "rise" | "none";

export interface Move {
  at: number; // frame the move starts
  dur: number; // length in frames
  x: number; // target position (px, 1080x1920 frame)
  y: number;
  arc?: number; // jump height in px (positive = up)
  rot?: number; // target rotation in degrees
}

export interface MoodChange {
  at: number;
  mood: Mood;
}

export interface PoseChange {
  at: number;
  pose: Pose;
}

export interface Actor {
  id: string;
  kind: ActorKind;
  x: number; // anchor = bottom centre (eel: centre)
  y: number;
  scale?: number;
  flip?: boolean; // face left instead of right
  rot?: number;
  enter?: Enter;
  enterAt?: number;
  exitAt?: number;
  onPad?: boolean; // bobs with the water like the lily pad under it
  moves?: Move[];
  moods?: MoodChange[];
  // person
  look?: Look;
  poses?: PoseChange[];
  // crowd
  count?: number;
  // cow: rope tied to a stake (global point), snapping at a frame
  rope?: { x: number; y: number };
  snapAt?: number;
  // bike
  riders?: Look[];
  spin?: boolean; // wheels always turning
  light?: boolean; // headlight beam
  // sign / card / calendar / clock / gauge / stairs
  text?: string;
  stamp?: string;
  stampAt?: number;
  pages?: string[];
  labels?: string[];
  level?: number;
  levelTo?: number;
  levelAt?: number;
}

export interface Bubble {
  actor: string;
  text: string;
  at: number;
  dur: number;
  side?: "left" | "right";
}

export interface Line {
  speaker: string; // "narrator" or an actor id
  text: string;
  highlight: string[];
  start: number;
  dur: number;
  audio: string | null; // path under public/
  quote?: boolean; // show in quotes (default: everyone but the narrator)
}

export interface Sfx {
  name: string; // file under public/sfx without extension
  at: number;
  volume?: number;
}

export interface Scene {
  tag: string;
  bg: Background;
  bank?: boolean;
  scroll?: boolean; // road scenes: the road moves (riding)
  durationInFrames: number;
  lines: Line[];
  actors: Actor[];
  bubbles: Bubble[];
  sfx: Sfx[];
}

export interface StoryProps {
  title: string;
  music: string | null;
  musicVolume: number;
  voiceover?: string | null; // one audio track for the whole video (own-audio mode)
  voiceVolume?: number;
  scenes: Scene[];
  [key: string]: unknown;
}
