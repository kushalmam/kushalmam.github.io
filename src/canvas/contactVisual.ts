import { renderBayerDither } from "./dither";

export const CONTACT_FACES = ["Bungee", "Monoton", "Dela Gothic One", "Archivo"] as const;
export const CONTACT_WORDS = [
  "build.",
  "make.",
  "ship.",
  "talk.",
  "break.",
  "connect.",
] as const;

type AccentKind =
  | "none"
  | "blueprint"
  | "scan"
  | "launch"
  | "wave"
  | "slice"
  | "brackets";

interface WordStyle {
  word: (typeof CONTACT_WORDS)[number];
  family: (typeof CONTACT_FACES)[number];
  weight: 400 | 800;
  shadow: string;
  stops: readonly [string, string, string];
  accent: AccentKind;
}

const WORD_STYLES: readonly WordStyle[] = [
  {
    word: "build.",
    family: "Bungee",
    weight: 400,
    shadow: "#213358",
    stops: ["#82f7be", "#4cc9e0", "#f4f6e8"],
    accent: "blueprint",
  },
  {
    word: "make.",
    family: "Monoton",
    weight: 400,
    shadow: "#4a2538",
    stops: ["#f7cf6a", "#ed7d5e", "#f8f1e0"],
    accent: "scan",
  },
  {
    word: "ship.",
    family: "Archivo",
    weight: 800,
    shadow: "#192d5c",
    stops: ["#5ea2ff", "#6cf0ff", "#f2f8ff"],
    accent: "launch",
  },
  {
    word: "talk.",
    family: "Dela Gothic One",
    weight: 400,
    shadow: "#242a5c",
    stops: ["#74a8ff", "#5ee8ce", "#e8eaff"],
    accent: "wave",
  },
  {
    word: "break.",
    family: "Bungee",
    weight: 400,
    shadow: "#4d2024",
    stops: ["#ff7759", "#f8c05a", "#fff3dc"],
    accent: "slice",
  },
  {
    word: "connect.",
    family: "Dela Gothic One",
    weight: 400,
    shadow: "#183a2c",
    stops: ["#6bf08c", "#74e8d2", "#f6df7d"],
    accent: "brackets",
  },
];

export const CONTACT_TARGET_W = 480;
export const CONTACT_TARGET_H = 240;
export const CONTACT_GRID_W = 240;
export const CONTACT_GRID_H = 120;

const SOURCE_W = 640;
const SOURCE_H = 320;
const TARGET_W = CONTACT_TARGET_W;
const TARGET_H = CONTACT_TARGET_H;

let sourceCanvas: HTMLCanvasElement | null = null;
let targetCanvas: HTMLCanvasElement | null = null;
let bandCanvas: HTMLCanvasElement | null = null;
let sourceCtx: CanvasRenderingContext2D | null = null;

export function contactWordHasMotion(wordIndex: number): boolean {
  const idx =
    ((wordIndex % WORD_STYLES.length) + WORD_STYLES.length) % WORD_STYLES.length;
  return WORD_STYLES[idx].accent !== "none";
}

function ensureCanvases(): {
  source: HTMLCanvasElement;
  target: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (!sourceCanvas) {
    sourceCanvas = document.createElement("canvas");
    sourceCanvas.width = SOURCE_W;
    sourceCanvas.height = SOURCE_H;
    sourceCtx = sourceCanvas.getContext("2d");
  }
  if (!targetCanvas) {
    targetCanvas = document.createElement("canvas");
    targetCanvas.width = TARGET_W;
    targetCanvas.height = TARGET_H;
  }
  if (!sourceCtx) {
    sourceCtx = sourceCanvas.getContext("2d");
  }
  if (!sourceCtx) return null;
  return { source: sourceCanvas, target: targetCanvas, ctx: sourceCtx };
}

function drawFittedLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  family: string,
  weight: number,
  centerY: number,
  maxSize: number,
  maxWidth: number,
  fill: string | CanvasGradient,
  dx = 0,
  dy = 0,
): number {
  let size = maxSize;
  ctx.font = `${weight} ${size}px "${family}", Archivo, sans-serif`;
  const measured = ctx.measureText(text).width;
  if (measured > maxWidth) {
    size *= maxWidth / measured;
    ctx.font = `${weight} ${size}px "${family}", Archivo, sans-serif`;
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = fill;
  ctx.fillText(text, 28 + dx, centerY + dy);
  return Math.min(maxWidth, ctx.measureText(text).width);
}

export function renderContactSource(
  wordIndex: number,
  clock: number,
  lightMode = false,
  transition = 0,
): HTMLCanvasElement {
  const canvases = ensureCanvases();
  if (!canvases) {
    const fallback = document.createElement("canvas");
    fallback.width = SOURCE_W;
    fallback.height = SOURCE_H;
    return fallback;
  }

  const { source, ctx } = canvases;
  ctx.clearRect(0, 0, SOURCE_W, SOURCE_H);

  const idx =
    ((wordIndex % WORD_STYLES.length) + WORD_STYLES.length) % WORD_STYLES.length;
  const style = WORD_STYLES[idx];

  // Rich moving multi-stop gradient sweep (always active, full saturation).
  const sweep = Math.sin(clock * 1.15) * 110;
  const grad = ctx.createLinearGradient(
    20 + sweep,
    10,
    SOURCE_W - 40 + sweep,
    SOURCE_H - 10,
  );
  grad.addColorStop(0, style.stops[0]);
  grad.addColorStop(0.5, style.stops[1]);
  grad.addColorStop(1, style.stops[2]);

  // Transition offset amount: 0 when resting, +/-1 at transition midpoint.
  const tAbs = Math.abs(transition);
  const split = tAbs * tAbs * 26;
  const ySlide = transition * 18;
  const skew = transition * -0.14;

  ctx.save();
  ctx.translate(0, ySlide);
  if (Math.abs(skew) > 0.001) {
    ctx.transform(1, 0, skew, 1, 20 * Math.abs(skew), 0);
  }

  // Dual chromatic offset shadow layers for bold dimensional depth.
  const shadowColor = lightMode ? "rgba(24, 30, 27, 0.28)" : style.shadow;
  const rimA = lightMode ? "rgba(15, 143, 107, 0.35)" : style.stops[0];
  const rimB = lightMode ? "rgba(24, 30, 27, 0.25)" : style.stops[1];

  if (split > 0.6) {
    ctx.globalAlpha = 0.55;
    drawFittedLine(ctx, "Let’s", style.family, style.weight, 90, 108, 540, rimA, -split, 0);
    drawFittedLine(ctx, style.word, style.family, style.weight, 220, 148, 564, rimA, -split * 1.25, 0);
    drawFittedLine(ctx, "Let’s", style.family, style.weight, 90, 108, 540, rimB, split, 0);
    drawFittedLine(ctx, style.word, style.family, style.weight, 220, 148, 564, rimB, split * 1.25, 0);
    ctx.globalAlpha = 1;
  }

  // Crisp stacked offset shadow (no muddy blur).
  drawFittedLine(ctx, "Let’s", style.family, style.weight, 90, 108, 540, shadowColor, 8, 8);
  drawFittedLine(ctx, style.word, style.family, style.weight, 220, 148, 564, shadowColor, 8, 8);
  drawFittedLine(ctx, "Let’s", style.family, style.weight, 90, 108, 540, lightMode ? "#e4e2da" : "#0b0d0c", 3, 3);
  drawFittedLine(ctx, style.word, style.family, style.weight, 220, 148, 564, lightMode ? "#e4e2da" : "#0b0d0c", 3, 3);

  // Foreground vivid multi-stop gradient typography.
  drawFittedLine(ctx, "Let’s", style.family, style.weight, 90, 108, 540, grad);
  drawFittedLine(ctx, style.word, style.family, style.weight, 220, 148, 564, grad);

  // Clean diagonal specular sheen clipped strictly inside the letterforms (no stray bars).
  const sheenPhase = ((clock * 0.42) % 1.8) - 0.4;
  const sheenX = -160 + sheenPhase * (SOURCE_W + 320);
  ctx.globalCompositeOperation = "source-atop";
  const sheenGrad = ctx.createLinearGradient(sheenX, 0, sheenX + 120, 260);
  sheenGrad.addColorStop(0, "rgba(255,255,255,0)");
  sheenGrad.addColorStop(0.5, lightMode ? "rgba(255,255,255,0.45)" : "rgba(255,255,255,0.34)");
  sheenGrad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheenGrad;
  ctx.fillRect(0, 0, SOURCE_W, SOURCE_H);
  ctx.globalCompositeOperation = "source-over";

  // Subtle typographic cut inside "break." only (stays strictly inside letter height).
  if (style.accent === "slice") {
    const sliceY = 205 + Math.sin(clock * 2.8) * 14;
    ctx.fillStyle = lightMode ? "#f6f5f0" : "#10110f";
    ctx.fillRect(20, sliceY, SOURCE_W - 40, 5);
  }

  ctx.restore();

  // During transition midpoint, shear 3 horizontal bands for a kinetic glitch-wipe.
  if (tAbs > 0.04) {
    if (!bandCanvas) {
      bandCanvas = document.createElement("canvas");
      bandCanvas.width = SOURCE_W;
      bandCanvas.height = SOURCE_H;
    }
    const sc = bandCanvas.getContext("2d");
    if (sc) {
      sc.clearRect(0, 0, SOURCE_W, SOURCE_H);
      sc.drawImage(source, 0, 0);
      ctx.clearRect(0, 0, SOURCE_W, SOURCE_H);
      const bands: readonly [number, number, number][] = [
        [0, 112, 1.0],
        [112, 108, -1.35],
        [220, 100, 0.85],
      ];
      for (const [by, bh, mult] of bands) {
        const shift = transition * tAbs * 44 * mult;
        ctx.drawImage(bandCanvas, 0, by, SOURCE_W, bh, shift, by, SOURCE_W, bh);
      }
    }
  }

  return source;
}

export function renderContactVisual(
  wordIndex: number,
  clock: number,
  lightMode: boolean,
  reveal = 1,
): HTMLCanvasElement {
  const source = renderContactSource(wordIndex, clock, lightMode);
  const canvases = ensureCanvases();
  if (!canvases) {
    const fallback = document.createElement("canvas");
    fallback.width = TARGET_W;
    fallback.height = TARGET_H;
    return fallback;
  }

  renderBayerDither(source, canvases.target, {
    cellSize: 2,
    ditherAmount: 0.2,
    lightMode,
    preserveColor: true,
    edgeStrength: 0.36,
    gamma: 0.9,
    reveal,
  });

  return canvases.target;
}
