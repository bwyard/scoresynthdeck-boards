import type { Box, Part } from './part';
import { CAPACITORS, type Farad } from '../parts/ceramic';
import { fineResistor, resistor } from '../parts/resistors';
import { plug } from '../parts/plug';

/** Middle of the part in mm from the middle of the board, y upwards, and degrees against the clock. */
export type Place = readonly [x: number, y: number, turn?: number];
export type Item = Readonly<{
  name: string;
  part: Part;
  /** Contact and net. `null` is left open on purpose. */
  nets: Readonly<Record<string, string | null>>;
  at: Place;
  value?: string;
  /** Next to it on the board, for whoever holds the wires. */
  says?: string;
  /** There is a place for it, but the factory leaves it empty. */
  isLeftOut?: boolean;
}>;
type Ends = readonly [string, string];

export const twoEnded = (name: string, part: Part, [a, b]: Ends, at: Place): Item => ({
  name,
  part,
  nets: { [part.pins[0] ?? '']: a, [part.pins[1] ?? '']: b },
  at,
});
export const R = (name: string, ohm: number, ends: Ends, at: Place): Item => ({
  ...twoEnded(name, resistor(ohm), ends, at),
  value: `${String(ohm)}ohm`,
});
/** A fine one. */
export const F = (name: string, ohm: number, ends: Ends, at: Place): Item => ({
  ...twoEnded(name, fineResistor(ohm), ends, at),
  value: `${String(ohm)}ohm 0.1%`,
});
export const C = (name: string, farad: Farad, ends: Ends, at: Place): Item => ({
  ...twoEnded(name, CAPACITORS[farad], ends, at),
  value: farad,
});
/** The nets in the order of the contacts. */
export const J = (name: string, nets: readonly string[], at: Place): Item => {
  const pins = nets.map((net, i) => `${net}_${String(i + 1)}`);
  return {
    name,
    part: plug(pins),
    nets: Object.fromEntries(nets.map((net, i) => [pins[i] ?? '', net])),
    at,
  };
};

const TURNS: readonly (readonly [cos: number, sin: number])[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
/** Where a point of a part ends up on the board. Only quarter turns. */
export const onBoard = ([x, y, turn = 0]: Place, [px, py]: readonly [number, number]) => {
  const [cos, sin] = TURNS[(((turn / 90) % 4) + 4) % 4] ?? [1, 0];
  return [x + px * cos - py * sin, y + px * sin + py * cos] as const;
};
/** Moves a group of parts as one. */
export const move = (to: Place, items: readonly Item[]): readonly Item[] =>
  items.map((item) => {
    const [x, y, turn = 0] = item.at;
    return { ...item, at: [...onBoard(to, [x, y]), (turn + (to[2] ?? 0)) % 360] };
  });
export const roomOf = ({ at, part: { room } }: Item): Box => {
  const [ax, ay] = onBoard(at, [room[0], room[1]]);
  const [bx, by] = onBoard(at, [room[2], room[3]]);
  return [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)];
};
