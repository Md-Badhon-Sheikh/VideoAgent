// Single source of truth for colours, fonts, easings and springs.
// Flat 2D cartoon look: bright sky, teal water, brown mud, cream subtitle cards.
import { Easing } from "remotion";
import { loadFont as loadHind } from "@remotion/google-fonts/HindSiliguri";
import { loadFont as loadBaloo } from "@remotion/google-fonts/BalooDa2";

const hind = loadHind("normal", { weights: ["500", "600", "700"], subsets: ["bengali", "latin"] });
const baloo = loadBaloo("normal", { weights: ["700", "800"], subsets: ["bengali", "latin"] });

export const theme = {
  colors: {
    ink: "#2B2118", // outlines and dark text
    titleBg: "#2F8FEA", // THE hero colour: only the title pill uses it
    titleText: "#FFFFFF",
    cream: "#FBF5EA",
    tagBorder: "#C9472F",
    highlight: "#D93A2B", // red keywords in subtitles
    skyTop: "#9FD3EA",
    skyBottom: "#D7EEF5",
    sun: "#FFD43B",
    sunRay: "#F5B800",
    cloud: "#FFFFFF",
    waterTop: "#5BB8CF",
    waterBottom: "#2F8FA8",
    waterLine: "#2C6E80",
    mud: "#7A5634",
    mudDark: "#5E4026",
    pebble: "#4A321D",
    grass: "#6BB34A",
    grassDark: "#4E8F35",
    weed: "#4F9A3A",
    bank: "#8A6440",
    bankTop: "#79B94F",
    curtain: "#7A2A35",
    curtainDark: "#5A1C25",
    stageWall: "#8E5E4A",
    stageFloor: "#6B4430",
    eel: "#7DA33A",
    eelDark: "#5A7D25",
    eelBelly: "#B9D46A",
    frog: "#5FBF4A",
    frogDark: "#3E8F2F",
    frogBelly: "#C9EB9A",
    skin: "#8B5A3C",
    skinDark: "#6E4329",
    shirt: "#F3EEE2",
    lungiA: "#3C5DA8",
    lungiB: "#9DB4E6",
    gamchha: "#D9472B",
    hat: "#E3C27A",
    hatDark: "#B8954B",
    lily: "#4FA845",
    lilyDark: "#3B8634",
    white: "#FFFFFF",
    tear: "#6EC6F0",
  },
  fonts: {
    title: baloo.fontFamily,
    body: hind.fontFamily,
  },
  ease: {
    out: Easing.bezier(0.16, 1, 0.3, 1),
    inOut: Easing.bezier(0.83, 0, 0.17, 1),
    in: Easing.bezier(0.7, 0, 0.84, 0),
    jump: Easing.bezier(0.33, 0, 0.67, 1),
  },
  spring: {
    snappy: { damping: 14, stiffness: 160, mass: 0.6 },
    smooth: { damping: 20, stiffness: 90, mass: 1 },
    bouncy: { damping: 10, stiffness: 170, mass: 0.7 },
  },
  layout: {
    width: 1080,
    height: 1920,
    waterY: 650, // water surface
    mudY: 1300, // top of the mud floor
    bankX: 870, // left edge of the right-hand bank
    groundY: 1180, // ground line for land scenes
  },
} as const;

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
