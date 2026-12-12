import { useSyncExternalStore } from "react";
import { isIos } from "../api/api";
import { readStorage, STORAGE_KEYS } from "../storage/storage";

export const VELVET_ATMOS = [
  "sky", "citrus", "peach",
  "berry", "violet", "cobalt",
] as const;
export const VELVET_MATERIALS = ["satin", "glass", "oled"] as const;
export const VELVET_SPRINGS = ["off", "calm", "jelly", "hyper"] as const;

export type VelvetAtmos = typeof VELVET_ATMOS[number];
export type VelvetMaterial = typeof VELVET_MATERIALS[number];
export type VelvetSpring = typeof VELVET_SPRINGS[number];

export interface VelvetState {
  atmos: VelvetAtmos;
  material: VelvetMaterial;
  spring: VelvetSpring;
}

const DEFAULT_STATE: VelvetState = {
  atmos: "sky",
  material: "satin",
  spring: "jelly",
};

const LEGACY_ATMOS_MAP: Record<string, VelvetAtmos> = {
  obsidian: "cobalt",
  celadon: "citrus",
  bordeaux: "berry",
  titanium: "sky",
  cashmere: "peach",
  sage: "citrus",
  terracotta: "peach",
  linen: "peach",
  abyss: "cobalt",
  gunmetal: "sky",
  indigo: "violet",
  espresso: "berry",
  moss: "citrus",
  apricot: "peach",
  morandi: "sky",
  fig: "violet",
};

function pick<T extends string>(val: unknown, list: readonly T[], fallback: T): T {
  return typeof val === "string" && (list as readonly string[]).includes(val)
    ? (val as T)
    : fallback;
}

function loadInitial(): VelvetState {
  try {
    const raw = readStorage(STORAGE_KEYS.velvet);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<Record<keyof VelvetState, unknown>>;
    const rawAtmos = typeof parsed.atmos === "string"
      ? (LEGACY_ATMOS_MAP[parsed.atmos] ?? parsed.atmos)
      : undefined;
    return {
      atmos: pick(rawAtmos, VELVET_ATMOS, DEFAULT_STATE.atmos),
      material: pick(parsed.material, VELVET_MATERIALS, DEFAULT_STATE.material),
      spring: pick(parsed.spring, VELVET_SPRINGS, DEFAULT_STATE.spring),
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

let state: VelvetState = loadInitial();
const listeners = new Set<() => void>();

function applyToDom(): void {
  if (!isIos || typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.velvet = state.atmos;
  root.dataset.velvetMat = state.material;
  root.dataset.velvetSpring = state.spring;
}

export function initVelvet(): void {
  applyToDom();
}

export function getVelvetState(): VelvetState {
  return state;
}

export function updateVelvet(patch: Partial<VelvetState>): void {
  const next: VelvetState = {
    atmos: patch.atmos ?? state.atmos,
    material: patch.material ?? state.material,
    spring: patch.spring ?? state.spring,
  };
  if (
    next.atmos === state.atmos
    && next.material === state.material
    && next.spring === state.spring
  ) {
    return;
  }
  state = next;
  applyToDom();
  try {
    localStorage.setItem(STORAGE_KEYS.velvet, JSON.stringify(state));
  } catch {
    /* keep in-memory selection when storage is unavailable */
  }
  listeners.forEach((fn) => fn());
}

export function useVelvet(): VelvetState {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => { listeners.delete(fn); };
    },
    () => state,
    () => DEFAULT_STATE,
  );
}

/** Mathematical damped harmonic oscillator used to synthesize organic jelly motion. */
interface SpringParams {
  zeta: number;       // damping ratio (< 1 = underdamped bounce)
  omega: number;      // natural angular frequency (rad/s)
  durationMs: number; // total playback duration
  shiftPx: number;    // entry translation offset
  squash: number;     // volume-preserving deformation amplitude
  tiltDeg: number;    // subtle Z-tilt during push
}

const SPRING_PRESETS: Record<Exclude<VelvetSpring, "off">, SpringParams> = {
  calm:  { zeta: 0.72, omega: 19, durationMs: 360, shiftPx: 18, squash: 0.018, tiltDeg: 0.4 },
  jelly: { zeta: 0.44, omega: 16, durationMs: 560, shiftPx: 28, squash: 0.048, tiltDeg: 0.9 },
  hyper: { zeta: 0.32, omega: 15, durationMs: 680, shiftPx: 34, squash: 0.072, tiltDeg: 1.4 },
};

function canAnimate(): boolean {
  if (!isIos || state.spring === "off" || typeof document === "undefined") return false;
  if (document.hidden) return false;
  if (document.documentElement.classList.contains("native-pip")) return false;
  return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** Sample normalized displacement x(t) ∈ (-∞, 1] starting at 1 and settling at 0. */
function springSample(u: number, zeta: number, omega: number, durationSec: number): number {
  const t = u * durationSec;
  const omegaD = omega * Math.sqrt(Math.max(0.01, 1 - zeta * zeta));
  const envelope = Math.exp(-zeta * omega * t);
  const wave = Math.cos(omegaD * t) + (zeta * omega / omegaD) * Math.sin(omegaD * t);
  return envelope * wave;
}

/** Build a smooth GPU-only WAAPI keyframe list with volume-preserving squash & stretch. */
function buildPageFrames(
  params: SpringParams,
  direction: number,
  options: { settleOnly?: boolean; safeGeometry?: boolean },
): Keyframe[] {
  const steps = 18;
  const durationSec = params.durationMs / 1000;
  const shift = options.settleOnly ? params.shiftPx * 0.35 : params.shiftPx;
  const deform = options.safeGeometry ? 0 : params.squash * (options.settleOnly ? 0.65 : 1);
  const frames: Keyframe[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = i === steps ? 0 : springSample(u, params.zeta, params.omega, durationSec);
    const tx = direction * shift * x;
    // Compress horizontally & stretch vertically on impact, then oscillate inversely
    const sx = 1 - deform * x;
    const sy = 1 / sx; // strict volume conservation: sx * sy === 1
    const opacity = options.settleOnly ? 1 : Math.min(1, 0.72 + u * 0.9);
    const rot = options.safeGeometry || options.settleOnly ? 0 : direction * params.tiltDeg * x;
    frames.push({
      offset: u,
      opacity,
      transform: `translate3d(${tx.toFixed(2)}px,0,0) rotate(${rot.toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`,
    });
  }
  return frames;
}

/** Apply organic jelly physics to a tab pane or pushed stack layer. */
export function animateJellyPage(
  el: HTMLElement | null | undefined,
  direction = 1,
  options: { settleOnly?: boolean; force?: boolean } = {},
): (() => void) | undefined {
  if (!el?.animate) return undefined;
  if (!options.force && !canAnimate()) return undefined;
  const mode = state.spring === "off" ? "jelly" : state.spring;
  const params = SPRING_PRESETS[mode];
  const safeGeometry = Boolean(document.documentElement.dataset.iosDuoBarEdge);
  const frames = buildPageFrames(params, direction, {
    settleOnly: options.settleOnly,
    safeGeometry,
  });
  const anim = el.animate(frames, {
    duration: options.settleOnly ? Math.round(params.durationMs * 0.85) : params.durationMs,
    easing: "linear",
    fill: "none",
  });
  return () => anim.cancel();
}

/** Apply a crisp jelly pop bounce to a preview card, swatch, or button. */
export function animateJellyPop(
  el: HTMLElement | null | undefined,
  force = false,
): void {
  if (!el?.animate) return;
  if (!force && !canAnimate()) return;
  const mode = state.spring === "off" ? "jelly" : state.spring;
  const params = SPRING_PRESETS[mode];
  const steps = 16;
  const durationSec = params.durationMs / 1000;
  const amp = params.squash * 2.1;
  const frames: Keyframe[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = i === steps ? 0 : springSample(u, params.zeta, params.omega, durationSec);
    const sx = 1 - amp * x;
    const sy = 1 / sx;
    frames.push({
      offset: u,
      transform: `scale(${sx.toFixed(4)},${sy.toFixed(4)})`,
    });
  }
  el.animate(frames, {
    duration: Math.round(params.durationMs * 0.9),
    easing: "linear",
    fill: "none",
  });
}

applyToDom();
