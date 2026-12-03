/** One camera, palette and kind of trackside prop per page. Change a page's background here. */

export type View = "library" | "top" | "show" | "ranks" | "add" | "login" | "lost";
export type Prop = "arches" | "confetti" | "markers" | "flags" | "cones" | "tunnel" | "none";

export interface Camera {
  /** Where the horizon sits, as a share of the screen height from the top. */
  horizon: number;
  /** Where the track vanishes, as a share of the screen width. */
  vanish: number;
  /** Eye height above the track: low is a runner's view, high is from the stands. */
  eye: number;
  /** How hard the track bends: negative to the left, positive to the right. */
  bend: number;
  /** Metres a second the track comes at you. */
  speed: number;
}

export interface Colors {
  sky: string;
  glow: string;
  trackFar: string;
  trackNear: string;
  lane: string;
  stand: string;
  crowd: string;
  lamp: string;
  prop: string;
}

const day = { lane: "#fffdf5", stand: "#b9b5a4", crowd: "#1f3fe0", lamp: "#7a7666" };
const night = { lane: "#f2f1ea", stand: "#07080d", crowd: "#f5b923", lamp: "#fff6d8" };

export const VIEWS: Record<View, { camera: Camera; prop: Prop; day: Colors; night: Colors }> = {
  // The start line: straight down the home straight, under the arches.
  library: {
    camera: { horizon: 0.58, vanish: 0.5, eye: 2.2, bend: 0, speed: 5 },
    prop: "arches",
    day: { ...day, sky: "#9fb0f0", glow: "#ffb020", trackFar: "#e9a48d", trackNear: "#d9613f", prop: "#1f3fe0" },
    night: { ...night, sky: "#101a3d", glow: "#ff6a45", trackFar: "#4a1e22", trackNear: "#a63a22", prop: "#7a93ff" },
  },
  // The podium: seen from up in the stands at golden hour, with confetti.
  top: {
    camera: { horizon: 0.4, vanish: 0.24, eye: 5.5, bend: 0.004, speed: 2 },
    prop: "confetti",
    day: { ...day, sky: "#f6cf6a", glow: "#ff9d2e", trackFar: "#f0d391", trackNear: "#c98f00", prop: "#e8401c" },
    night: { ...night, sky: "#2b1d08", glow: "#f5b923", trackFar: "#3a2a0c", trackNear: "#8a6200", prop: "#f5b923" },
  },
  // A show: mid-race, low on a blue track, leaning into a bend past the distance posts.
  show: {
    camera: { horizon: 0.64, vanish: 0.68, eye: 1.5, bend: -0.011, speed: 8 },
    prop: "markers",
    day: { ...day, sky: "#b7c6f5", glow: "#ff8a65", trackFar: "#a9b8ee", trackNear: "#4a63d8", prop: "#101216" },
    night: { ...night, sky: "#1a1240", glow: "#7a93ff", trackFar: "#151d4a", trackNear: "#2a3da8", prop: "#ff6a45" },
  },
  // Ranks: a green infield bending right, lined with flags.
  ranks: {
    camera: { horizon: 0.46, vanish: 0.76, eye: 3.6, bend: 0.009, speed: 3 },
    prop: "flags",
    day: { ...day, sky: "#a8e0d2", glow: "#ffd76a", trackFar: "#a7d5b8", trackNear: "#2f9468", prop: "#e8401c" },
    night: { ...night, sky: "#06231f", glow: "#2fd0b8", trackFar: "#0c2b22", trackNear: "#14664c", prop: "#2fd0b8" },
  },
  // Adding a show: a flat-out sprint between the cones, close to the ground.
  add: {
    camera: { horizon: 0.55, vanish: 0.36, eye: 1.1, bend: 0.003, speed: 13 },
    prop: "cones",
    day: { ...day, sky: "#d6b8ee", glow: "#ff7aa8", trackFar: "#d9b4e4", trackNear: "#8a4bb0", prop: "#e8401c" },
    night: { ...night, sky: "#24103a", glow: "#e060c0", trackFar: "#26123a", trackNear: "#5c2a86", prop: "#ff6a45" },
  },
  // Signing in: the walk down the tunnel to the track.
  login: {
    camera: { horizon: 0.5, vanish: 0.5, eye: 2, bend: 0, speed: 2.5 },
    prop: "tunnel",
    day: { ...day, sky: "#cfd3dd", glow: "#ffffff", trackFar: "#c3c6ce", trackNear: "#6e7480", prop: "#4a4f5a" },
    night: { ...night, sky: "#0b0d12", glow: "#fff6d8", trackFar: "#14171e", trackNear: "#343a47", prop: "#606876" },
  },
  // Not found: off the course, in the fog.
  lost: {
    camera: { horizon: 0.7, vanish: 0.12, eye: 2.8, bend: 0.02, speed: 1 },
    prop: "none",
    day: { ...day, sky: "#c9c6b8", glow: "#e7e5da", trackFar: "#d5d2c4", trackNear: "#9a9686", prop: "#7a7666" },
    night: { ...night, sky: "#14161b", glow: "#606876", trackFar: "#15171c", trackNear: "#2b313b", prop: "#606876" },
  },
};

export function viewOf(path: string): View {
  if (path === "/") return "library";
  if (path.startsWith("/show/")) return "show";
  const page = path.slice(1);
  return page === "top" || page === "ranks" || page === "add" || page === "login" ? page : "lost";
}
