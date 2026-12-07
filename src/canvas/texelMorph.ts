import { ease, mix } from "../timeline";

interface Texel {
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
  order: number;
}

// Interleave the coordinate bits so nearby texels tend to travel together.
function spreadBits(n: number): number {
  n = (n | (n << 8)) & 0x00ff00ff;
  n = (n | (n << 4)) & 0x0f0f0f0f;
  n = (n | (n << 2)) & 0x33333333;
  return (n | (n << 1)) & 0x55555555;
}

export class TexelMorph {
  private readonly ctx: CanvasRenderingContext2D;
  private frame: ImageData | null = null;
  private from: Texel[] = [];
  private to: Texel[] = [];
  private key = "";

  constructor(private overlay: HTMLCanvasElement) {
    this.ctx = overlay.getContext("2d", { willReadFrequently: true })!;
  }

  hide(): void {
    this.overlay.hidden = true;
    this.key = "";
  }

  private sample(source: HTMLCanvasElement, bg: number[]): Texel[] {
    const { width, height } = this.overlay;
    this.ctx.fillStyle = `rgb(${bg.join(" ")})`;
    this.ctx.fillRect(0, 0, width, height);
    this.ctx.drawImage(source, 0, 0, width, height);
    const pixels = this.ctx.getImageData(0, 0, width, height).data;
    const points: Texel[] = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
        if (Math.max(Math.abs(r-bg[0]), Math.abs(g-bg[1]), Math.abs(b-bg[2])) < 7) continue;
        points.push({ x, y, r, g, b, order: spreadBits(x) | (spreadBits(y) << 1) });
      }
    }
    return points.sort((a, b) => a.order - b.order);
  }

  draw(source: HTMLCanvasElement, key: string, progress: number, light: boolean, resolution: number,
       drawFrom: () => void, drawTo: () => void): void {
    const bg = light ? [246, 245, 240] : [16, 17, 15];
    if (key !== this.key) {
      const scale = resolution / Math.max(source.width, source.height);
      this.overlay.width = Math.max(1, Math.round(source.width * scale));
      this.overlay.height = Math.max(1, Math.round(source.height * scale));
      drawFrom();
      this.from = this.sample(source, bg);
      drawTo();
      this.to = this.sample(source, bg);
      this.frame = this.ctx.createImageData(this.overlay.width, this.overlay.height);
      this.key = key;
    }
    if (!this.from.length || !this.to.length) {
      this.overlay.hidden = true;
      (progress < 0.5 ? drawFrom : drawTo)();
      return;
    }
    const edge = 0.30;
    const opacity = ease(Math.min(progress, 1 - progress) / edge);
    if (opacity < 1) (progress < 0.5 ? drawFrom : drawTo)();
    // Keep an initial velocity at both ends, including when scrolling backward.
    const t = mix(progress, ease(progress), 0.65);
    const frame = this.frame!;
    const pixels = frame.data;
    const packed = new Uint32Array(pixels.buffer);
    packed.fill((255 << 24) | (bg[2] << 16) | (bg[1] << 8) | bg[0]);
    const count = Math.max(this.from.length, this.to.length);
    for (let i = 0; i < count; i++) {
      const a = this.from[Math.floor(i * this.from.length / count)];
      const b = this.to[Math.floor(i * this.to.length / count)];
      const x = Math.round(mix(a.x, b.x, t));
      const y = Math.round(mix(a.y, b.y, t));
      const k = 4 * (y * frame.width + x);
      pixels[k] = mix(a.r, b.r, t);
      pixels[k+1] = mix(a.g, b.g, t);
      pixels[k+2] = mix(a.b, b.b, t);
    }
    this.ctx.putImageData(frame, 0, 0);
    this.overlay.style.opacity = String(opacity);
    this.overlay.hidden = false;
  }
}
