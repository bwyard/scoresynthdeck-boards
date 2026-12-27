import { expect, test } from 'vitest';
import type { Box, Pad } from '../kit/part';
import { CHIPS } from './index';
import { PARTS } from './index';

/** Room between two pads. The factory needs 0.1 mm or more. */
const gap = ([, ax, ay, aw, ah]: Pad, [, bx, by, bw, bh]: Pad) =>
  Math.max(Math.abs(ax - bx) - (aw + bw) / 2, Math.abs(ay - by) - (ah + bh) / 2);

test.each(PARTS)('$number has one name and one pad for each pin', ({ pins, pads }) => {
  expect(new Set(pins).size).toBe(pins.length);
  expect(pads.map(([pin]) => Number(pin)).toSorted((a, b) => a - b)).toEqual(
    pins.map((_, i) => i + 1),
  );
});

test.each(PARTS)('$number has room between its pads', ({ pads }) => {
  const gaps = pads.flatMap((a, i) => pads.slice(i + 1).map((b) => gap(a, b)));
  expect(Math.min(...gaps)).toBeGreaterThan(0.1);
});

/** What the factory and the person with the iron need. */
const PLATES = CHIPS.flatMap(({ number, plate, pads }) => {
  const [, , , width = 0, height = 0] = pads.at(-1) ?? [];
  return plate === undefined ? [] : [{ number, ...plate, width, height }];
});
const areaOf = ([l, b, r, t]: Box) => (r - l) * (t - b);

test('the three chips with a plate are the ones we know of', () => {
  expect(new Set(PLATES.map(({ number }) => number))).toEqual(
    new Set(['PCM5242RHBR', 'TPS65130RGER', 'TPS7A3901DSCR']),
  );
});

test.each(PLATES)('$number gets solder in windows, on 60 to 90 % of its plate', (plate) => {
  const { windows, width, height } = plate;
  expect(windows.length).toBeGreaterThan(1);
  const part = windows.map(areaOf).reduce((a, b) => a + b, 0) / (width * height);
  expect(part).toBeGreaterThan(0.6);
  expect(part).toBeLessThan(0.9);
});

test.each(PLATES)('$number has holes to the ground, and none below solder', ({ vias, windows }) => {
  expect(vias.length).toBeGreaterThan(1);
  // The hole is 0.2 mm wide, and its edge touches the window on the drawings of TI. No more than that.
  const EDGE = 0.099;
  const isBelow = ([x, y]: readonly [number, number]) =>
    windows.some(([l, b, r, t]) => x > l - EDGE && x < r + EDGE && y > b - EDGE && y < t + EDGE);
  expect(vias.filter(isBelow)).toEqual([]);
});
