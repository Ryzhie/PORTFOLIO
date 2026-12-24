/**
 * The grain field, off the main thread.
 *
 * `Noise` paints one viewport-sized field of per-device-pixel grain. On the
 * main thread that loop is 0.4–1.1 s of the load task on a loaded machine —
 * measured with LoAF on every route — for a texture the visitor never
 * interacts with. The loop is pure arithmetic over a buffer, so it belongs in
 * a worker: the main thread only receives the finished pixels and puts them
 * into the canvas.
 */

type GrainRequest = {
  key: string;
  width: number;
  height: number;
  contrast: number;
  colored: boolean;
  centre: number;
  size: number;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const generator = (seed: number) => {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<GrainRequest>) => void) | null;
  postMessage: (
    message: { key: string; width: number; height: number; data: Uint8ClampedArray },
    transfer: Transferable[]
  ) => void;
};

scope.onmessage = (event) => {
  const { key, width, height, contrast, colored, centre, size } = event.data;
  const W = Math.max(1, Math.round(width));
  const H = Math.max(1, Math.round(height));
  const data = new Uint8ClampedArray(W * H * 4);
  const random = generator(1013904223);
  const range = 0.5 + contrast * 1.1;
  const sample = () => clamp(centre + (random() + random() - 1) * range, 0, 1) * 255;
  const block = Math.max(1, Math.round(size));

  if (block === 1) {
    for (let i = 0; i < data.length; i += 4) {
      const value = sample();
      data[i] = value;
      data[i + 1] = colored ? sample() : value;
      data[i + 2] = colored ? sample() : value;
      data[i + 3] = 255;
    }
  } else {
    for (let y = 0; y < H; y += block) {
      for (let x = 0; x < W; x += block) {
        const value = sample();
        const g = colored ? sample() : value;
        const b = colored ? sample() : value;
        const yEnd = Math.min(y + block, H);
        const xEnd = Math.min(x + block, W);
        for (let yy = y; yy < yEnd; yy++) {
          let idx = (yy * W + x) * 4;
          for (let xx = x; xx < xEnd; xx++) {
            data[idx] = value;
            data[idx + 1] = g;
            data[idx + 2] = b;
            data[idx + 3] = 255;
            idx += 4;
          }
        }
      }
    }
  }

  scope.postMessage({ key, width: W, height: H, data }, [data.buffer]);
};
