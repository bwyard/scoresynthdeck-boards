/**
 * What the kit has to know about a part. The parts are in the folder `parts`, each checked by hand against the maker's
 * data sheet (`sheet`). What could not be checked is in `open`. Pads are in mm, seen from above, y upwards.
 */
export type Pad = readonly [
  pin: string,
  x: number,
  y: number,
  width: number,
  height: number,
  /** Only for a contact that goes through the board. */
  drill?: number,
];
/** Left, bottom, right, top. */
export type Box = readonly [number, number, number, number];
/** What a contact does, in the words of KiCad. Everything that is not named here is passive. */
type Kinds = Readonly<
  Partial<
    Record<
      'input' | 'output' | 'bidirectional' | 'open_collector' | 'power_in' | 'power_out',
      readonly string[]
    >
  >
>;
export type Part = Readonly<{
  number: string;
  sheet: string;
  /** Beside the link, when the name of the sheet is that of another part. */
  sheetSays?: string;
  /** In the order of the pin numbers. The metal plate below a chip is the last one. */
  pins: readonly string[];
  pads: readonly Pad[];
  /** What the part needs for itself. No other part may be in there. From KiCad's library. */
  room: Box;
  /** The same footprint in KiCad's own library, to compare with. `Own/` when KiCad has none. */
  kicad: string;
  kinds?: Kinds;
  /** The metal plate below a chip gets its solder in windows, and holes to the ground below. From the maker's drawing. */
  plate?: Readonly<{
    windows: readonly Box[];
    vias: readonly (readonly [number, number])[];
    /** More copper of the plate, outside the large rectangle. */
    fins?: readonly Pad[];
  }>;
  /** More copper with solder for a contact that is not a plain rectangle. */
  legs?: readonly Pad[];
  /** Large contacts that get their solder in windows, from the maker's drawing. */
  bars?: Readonly<{ pins: readonly string[]; windows: readonly Box[] }>;
  /** Contact 1 has to be seen on the board. For parts with two ends: does it matter which way round? */
  isPolar?: boolean;
  /** Above the board, at most, in mm. Plugs with the other half in. */
  height: number;
  open?: string;
}>;

export const around = (x: number, y: number): Box => [-x, -y, x, y];

type Rows = Readonly<Record<'count' | 'pitch' | 'x' | 'width' | 'height', number>>;
/** Down on the left, and up on the right. */
export const twoRows = ({ count, pitch, x, width, height }: Rows): readonly Pad[] => {
  const half = count / 2;
  const top = ((half - 1) * pitch) / 2;
  return Array.from({ length: count }, (_, i) => {
    const isLeft = i < half;
    const row = isLeft ? i : count - 1 - i;
    return [String(i + 1), isLeft ? -x : x, top - row * pitch, width, height] as const;
  });
};
/** Around the middle, each with this half width and height. */
export const windows = (
  at: readonly (readonly [number, number])[],
  [x, y]: readonly [number, number],
): readonly Box[] => at.map(([cx, cy]) => [cx - x, cy - y, cx + x, cy + y]);
export const corners = (d: number) =>
  [
    [-d, d],
    [d, d],
    [-d, -d],
    [d, -d],
  ] as const;
/** One in the middle and four around it. They are between the windows, so no solder runs away through them. */
export const cross = (d: number) =>
  [
    [0, 0],
    [-d, 0],
    [d, 0],
    [0, -d],
    [0, d],
  ] as const;
export const twoPads = (x: number, width: number, height: number): readonly Pad[] => [
  ['1', -x, 0, width, height],
  ['2', x, 0, width, height],
];
