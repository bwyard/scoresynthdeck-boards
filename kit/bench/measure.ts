import type { Curves } from './simulate';

/** Reads numbers from curves. */
type Line = readonly number[];
export const line = (curves: Curves | undefined, name: string): Line => {
  const found = curves?.[name];
  if (found === undefined || found.length === 0 || found.some(Number.isNaN))
    throw new Error(`No curve ${name}`);
  return found;
};
export const dB = (ratio: number) => 20 * Math.log10(ratio);
/** Between the two nearest points. */
export const at = (curves: Curves | undefined, name: string, where: number) => {
  const [xs, ys] = [line(curves, 'x'), line(curves, name)];
  const next = xs.findIndex((x) => x >= where);
  if (next < 0) throw new Error(`${name} ends before ${String(where)}`);
  const [i, j] = next <= 0 ? [0, 0] : [next - 1, next];
  const [x0 = 0, x1 = 0, y0 = 0, y1 = 0] = [xs[i], xs[j], ys[i], ys[j]];
  return x1 === x0 ? y0 : y0 + ((y1 - y0) * (where - x0)) / (x1 - x0);
};
/** The first place where a curve goes through a value. */
export const reaches = (curves: Curves | undefined, name: string, value: number) => {
  const [xs, ys] = [line(curves, 'x'), line(curves, name)];
  const i = ys.findIndex((y, n) => n > 0 && (y - value) * ((ys[n - 1] ?? 0) - value) <= 0);
  const [x0 = 0, x1 = 0, y0 = 0, y1 = 0] = [xs[i - 1], xs[i], ys[i - 1], ys[i]];
  return y1 === y0 ? x1 : x0 + ((x1 - x0) * (value - y0)) / (y1 - y0);
};
/** Highest without its sign, from `start` on. */
export const peak = (curves: Curves | undefined, name: string, start = 0) => {
  const xs = line(curves, 'x');
  return line(curves, name).reduce(
    (most, y, i) => ((xs[i] ?? 0) >= start ? Math.max(most, Math.abs(y)) : most),
    0,
  );
};
/** Root of the mean square over a band, from a curve of V per root of Hz. */
export const overBand = (
  curves: Curves | undefined,
  name: string,
  [low, high]: readonly [number, number],
) => {
  const [xs, ys] = [line(curves, 'x'), line(curves, name)];
  const sum = xs.reduce((total, x, i) => {
    const [before = x, y0 = 0, y1 = 0] = [xs[i - 1], ys[i - 1], ys[i]];
    return before >= low && x <= high * 1.0001
      ? total + ((y0 ** 2 + y1 ** 2) / 2) * (x - before)
      : total;
  }, 0);
  return Math.sqrt(sum);
};
/** How large one pitch is in the last whole waves of a curve. */
const partAt = (
  curves: Curves | undefined,
  name: string,
  [hertz, waves]: readonly [number, number],
) => {
  const [xs, ys] = [line(curves, 'x'), line(curves, name)];
  const end = xs.at(-1) ?? 0;
  const start = end - waves / hertz;
  const [re, im] = xs.reduce<readonly [number, number]>(
    ([a, b], x, i) => {
      const before = xs[i - 1] ?? x;
      if (before < start * (1 - 1e-12)) return [a, b] as const;
      const [y0 = 0, y1 = 0] = [ys[i - 1], ys[i]];
      const turn = (t: number) => 2 * Math.PI * hertz * t;
      const step = (x - before) / 2;
      return [
        a + step * (y0 * Math.cos(turn(before)) + y1 * Math.cos(turn(x))),
        b + step * (y0 * Math.sin(turn(before)) + y1 * Math.sin(turn(x))),
      ] as const;
    },
    [0, 0],
  );
  return (2 * Math.hypot(re, im) * hertz) / waves;
};
/** The first nine overtones together, against the tone. 0.0001 is 0.01 %. */
export const distortion = (curves: Curves | undefined, name: string, hertz: number) => {
  const waves = 2;
  const tone = partAt(curves, name, [hertz, waves]);
  const over = [2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) =>
    partAt(curves, name, [hertz * n, waves * n]),
  );
  return Math.hypot(...over) / tone;
};
