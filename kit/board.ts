import type { Exception } from '../fabs/limits';
import type { Item, Place } from './item';

/** Everything that the kit has to know about a board. Each board has one of these, in the file `board.ts` of its folder. */
export type Board = Readonly<{
  /** The name of its files, and of its library in KiCad. Small letters. */
  project: string;
  /** For the corner of each page, and for the board itself. */
  title: string;
  /** What it is a part of. */
  about: string;
  /** Goes up with each version that is made, such as `0.1`. In every file, and printed on the board. */
  revision: string;
  /** How far it is, such as `Not built and not measured.` */
  state: string;
  /** In mm. The middle of the board is 0,0. */
  size: Readonly<{ width: number; height: number }>;
  layers: 2 | 4;
  /** Four of them, at `x` and `y` on each side of the middle. */
  holes: Readonly<{ diameter: number; x: number; y: number }>;
  /** Bare round marks for the machine that places the parts. */
  marks: readonly Place[];
  /** The parts, in the groups of the picture. */
  groups: Readonly<Record<string, readonly Item[]>>;
  /** Nets that get the sign of a supply in the drawing. */
  supplies: readonly string[];
  pages: readonly Page[];
  /** Words on the first page of the drawing. */
  welcome: readonly Note[];
  plugs?: Plugs;
  /** Name and revision, printed on the board. `at` is their middle, and the letters are 1 mm high when nothing is said. */
  stamp: Readonly<{ at: Point; turn?: 0 | 90; size?: number }>;
  /** Where the holes are smaller than on the rest of the board. */
  exceptions?: readonly Exception[];
  /** The wires. As long as there are none, KiCad may say that they are not there yet, and nothing else. */
  tracks?: readonly Track[];
  vias?: readonly Via[];
  areas?: readonly Area[];
}>;
/** How plugs are drawn. */
export type Plugs = Readonly<{
  /** These send something out, so they are on the right of the drawing and have their contacts on the left. */
  right?: readonly string[];
  /** With more room between their contacts, for a resistor in each line. */
  wide?: readonly string[];
}>;
type Point = readonly [x: number, y: number];
/** Copper, from the top to the bottom. A board with two layers has the first and the last. */
export type Layer = 'F.Cu' | 'In1.Cu' | 'In2.Cu' | 'B.Cu';
export type Track = Readonly<{
  net: string;
  layer: Layer;
  width: number;
  points: readonly Point[];
}>;
/** With the usual hole and copper when nothing is said. */
export type Via = Readonly<{ net: string; at: Point; hole?: number; copper?: number }>;
/** Copper everywhere on a layer, or inside these corners, and around everything of another net. */
export type Area = Readonly<{ net: string; layer: Layer; corners?: readonly Point[] }>;

type Note = readonly [x: number, y: number, words: string];
/** Where a part is on a page of the drawing, in steps of 1.27 mm from the top left. */
export type Placed = Readonly<{
  name: string;
  unit: number;
  x: number;
  y: number;
  turn: 0 | 90 | 180 | 270;
}>;
/** One page of the drawing. Signals go from left to right. `kicad/route.ts` draws the wires. */
export type Page = Readonly<{
  title: string;
  placed: readonly Placed[];
  /** These get their name at each contact. All others are joined by a wire. */
  named: readonly string[];
  /** Supplies that are drawn as a wire here, and not with a sign at each contact. */
  wired?: readonly string[];
  /** Supplies that come out of something passive. KiCad has to be told that they are there. */
  fed?: readonly string[];
  /** A3 when it does not fit on A4. */
  paper?: 'A3';
  notes: readonly Note[];
}>;

export const itemsOf = ({ groups }: Board): readonly Item[] => Object.values(groups).flat();
export const itemIn = (items: readonly Item[], name: string) => {
  const item = items.find((other) => other.name === name);
  if (item === undefined) throw new Error(`There is no ${name}`);
  return item;
};
export const screwsOf = ({ holes }: Board) =>
  [-1, 1].flatMap((a) => [-1, 1].map((b) => [a * holes.x, b * holes.y] as const));

type At = readonly [x: number, y: number];
/** Puts the parts of a board on a page. */
export const placing = (items: readonly Item[]) => {
  const netAt = (name: string, end: 0 | 1) => {
    const item = itemIn(items, name);
    return item.nets[item.part.pins[end] ?? ''];
  };
  /** Lying, with this net on the left. */
  const flat = (name: string, [x, y]: At, left: string): Placed => ({
    ...{ name, unit: 0, x, y, turn: netAt(name, 0) === left ? 0 : 180 },
  });
  /** Standing, with this net at the bottom. */
  const upright = (name: string, [x, y]: At, bottom = 'GND'): Placed => ({
    ...{ name, unit: 0, x, y, turn: netAt(name, 1) === bottom ? 270 : 90 },
  });
  return {
    ...{ flat, upright },
    /** A chip, or one piece of it: `unit` is 0 for the first. */
    chip: (name: string, [x, y]: At, unit = 0): Placed => ({ name, unit, x, y, turn: 0 }),
    /** Standing next to each other. */
    row: (names: readonly string[], [x, y]: At, pitch = 11) =>
      names.map((name, i) => upright(name, [x + i * pitch, y])),
  };
};
