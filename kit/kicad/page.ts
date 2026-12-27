import { type Board, itemIn, itemsOf, type Page, type Placed } from '../board';
import type { Item } from '../item';
import {
  type Area,
  isClear,
  isFree,
  join,
  junctionsOf,
  keyOf,
  type Paper,
  pinAt,
  type Spot,
  take,
  type Wire,
} from './route';
import { type Drawing, drawingOf, type Pin, type Side } from './symbols';

/** Works out one page: where each contact, name, sign and wire is. `schematic.ts` writes it down for KiCad. */

/** What a page is drawn with: each part with its drawing. */
type Known = (name: string) => Readonly<{ item: Item; drawing: Drawing }>;
const knownOf = (board: Board): Known => {
  const items = itemsOf(board);
  return (name) => {
    const item = itemIn(items, name);
    return { item, drawing: drawingOf(board.plugs ?? {}, item) };
  };
};
const TURNED: Readonly<Record<number, (x: number, y: number) => Spot>> = {
  0: (x, y) => [x, -y],
  90: (x, y) => [-y, -x],
  180: (x, y) => [-x, y],
  270: (x, y) => [y, x],
};
const turned = (angle: number, x: number, y: number) => TURNED[angle]?.(x, y) ?? [x, y];
const AGAINST_THE_CLOCK: readonly Side[] = ['R', 'U', 'L', 'D'];
const sideAt = (side: Side, angle: number): Side =>
  AGAINST_THE_CLOCK[(AGAINST_THE_CLOCK.indexOf(side) + angle / 90) % 4] ?? side;

export type End = Readonly<{ name: string; pin: Pin; net: string | null; spot: Spot; side: Side }>;
const endsOf = (known: Known, placed: Placed): readonly End[] => {
  const { item, drawing } = known(placed.name);
  return (drawing.units[placed.unit]?.pins ?? []).map((pin) => {
    const [dx, dy] = turned(placed.turn, pin.x, pin.y);
    return {
      ...{ name: placed.name, pin, net: item.nets[pin.name] ?? null },
      ...{ spot: [placed.x + dx, placed.y + dy], side: sideAt(pin.side, placed.turn) },
    };
  });
};

/** 2490ohm is written 2.49k. */
export const shortValue = ({ value, part }: Item) => {
  const [, ohm, more = ''] = /^([\d.]+)ohm(.*)$/.exec(value ?? '') ?? [];
  if (ohm === undefined) return value ?? part.number;
  return Number(ohm) < 1000 ? `${ohm} ohm${more}` : `${String(Number(ohm) / 1000)}k${more}`;
};

/** Words on the page. `spot` is their left, middle or right end. */
export type Words = Readonly<{ spot: Spot; justify: 'left' | 'middle' | 'right'; words: string }>;
const LETTER = 0.95;
const areaOf = ({ spot: [x, y], justify, words }: Words): Area => {
  const wide = words.length * LETTER;
  if (justify === 'left') return [x + 0.2, y - 0.6, x + wide, y + 0.6];
  if (justify === 'right') return [x - wide, y - 0.6, x - 0.2, y + 0.6];
  return [x - wide / 2, y - 0.6, x + wide / 2, y + 0.6];
};
const areaAround = (points: readonly Spot[]): Area => {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};

export type Look = Readonly<{
  item: Item;
  placed: Placed;
  drawing: Drawing;
  body: Area;
  title: Words;
  value: Words;
}>;
type Bare = Omit<Look, 'title' | 'value'>;
const beside = ({ body, placed, item }: Bare): readonly [Words, Words] => {
  const x = body[2] + 0.6;
  return [
    { spot: [x, placed.y - 0.9], justify: 'left', words: placed.name },
    { spot: [x, placed.y + 0.9], justify: 'left', words: shortValue(item) },
  ];
};
const atCorners = ({
  body: [left, top, , bottom],
  placed,
  item,
}: Bare): readonly [Words, Words] => [
  { spot: [left, top - 1], justify: 'left', words: placed.name },
  { spot: [left, bottom + 1], justify: 'left', words: item.says ?? shortValue(item) },
];
const inOneRow = ({ body: [, , right], placed, item }: Bare): readonly [Words, Words] => [
  { spot: [right + 0.8, placed.y], justify: 'left', words: placed.name },
  { spot: [right + 6, placed.y], justify: 'left', words: item.says ?? '' },
];
const aboveAndBelow = (bare: Bare): readonly [Words, Words] => {
  const { body, placed, item, drawing } = bare;
  const [left, top, right, bottom] = body;
  const x = (left + right) / 2;
  return [
    { spot: [x, top - 0.9], justify: 'middle', words: placed.name },
    {
      spot: [x, bottom + 1],
      justify: 'middle',
      words: drawing.units.length > 1 ? '' : shortValue(item),
    },
  ];
};
/** Standing parts have their name on the right, the others above. */
const wordsOf = (bare: Bare) => {
  const { drawing, placed } = bare;
  const isSupply = drawing.units.length > 1 && drawing.units[placed.unit]?.pins.length === 2;
  if (drawing.name === 'TEST_POINT') return inOneRow(bare);
  if (drawing.showsNames) return atCorners(bare);
  if (placed.turn % 180 === 90 || isSupply || ['BAT54S', 'MMBT3904'].includes(drawing.name))
    return beside(bare);
  return aboveAndBelow(bare);
};
const lookOf = (known: Known, placed: Placed): Look => {
  const { item, drawing } = known(placed.name);
  const [l, b, r, t] = drawing.units[placed.unit]?.box ?? [0, 0, 0, 0];
  const body = areaAround(
    [turned(placed.turn, l, b), turned(placed.turn, r, t)].map(
      ([x, y]): Spot => [placed.x + x, placed.y + y],
    ),
  );
  const bare: Bare = { item, placed, drawing, body };
  const [title, value] = wordsOf(bare);
  return { ...bare, title, value };
};

const OUTWARDS: Readonly<Record<Side, Spot>> = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] };
const from = ([x, y]: Spot, side: Side, far: number): Spot => [
  x + OUTWARDS[side][0] * far,
  y + OUTWARDS[side][1] * far,
];
const JUSTIFY: Readonly<Record<Side, Words['justify']>> = {
  ...{ L: 'right', R: 'left', U: 'middle', D: 'middle' },
};
/** The sign of a supply, or a name in a box. */
export type Sign = Readonly<{ key: string; net: string; spot: Spot; side: Side }>;
const FAR_FROM_SIGN: Readonly<Record<string, number>> = { GND: 2.3, PWR_FLAG: 2.6 };
export const signWords = ({ net, spot, side }: Sign): Words => ({
  spot: from(spot, side, (FAR_FROM_SIGN[net] ?? 1.5) + (side === 'U' || side === 'D' ? 0.7 : 0)),
  justify: JUSTIFY[side],
  words: net,
});
const LABEL_LETTER = 0.8;
const labelArea = ({ net, spot, side }: Sign): Area => {
  const [ax, ay] = from(spot, side, 1);
  const [bx, by] = from(spot, side, net.length * LABEL_LETTER + 1.5);
  const isLevel = side === 'L' || side === 'R';
  return areaAround([
    [ax - (isLevel ? 0 : 0.6), ay - (isLevel ? 0.6 : 0)],
    [bx + (isLevel ? 0 : 0.6), by + (isLevel ? 0.6 : 0)],
  ]);
};

export type Work = Readonly<{
  paper: Paper;
  wires: readonly Wire[];
  labels: readonly Sign[];
}>;
const netAt = (paper: Paper, spot: Spot) => paper.cells.get(keyOf(spot))?.net;
const FAR = [1, 2, 3, 4, 5, 6, 8, 10];
/** A free place next to a wire for its name: some steps up or down from it, and then to the side. */
const nameWire = (work: Work, net: string, spots: readonly Spot[]): Work => {
  const ways = FAR.flatMap((far) =>
    (['U', 'D'] as const).flatMap((up) =>
      spots.flatMap((spot) =>
        (['R', 'L'] as const).map((side) => ({ spot, up, end: from(spot, up, far), side })),
      ),
    ),
  );
  const isMine = (spot: Spot) => netAt(work.paper, spot) === net;
  const found = ways.find(
    ({ spot, up, end, side }) =>
      isMine(spot) &&
      isFree(work.paper, areaAround([from(spot, up, 1), end])) &&
      isClear(work.paper, labelArea({ net, spot: end, side, key: net })),
  );
  if (found === undefined) throw new Error(`No room for the name of ${net}`);
  const label: Sign = { net, spot: found.end, side: found.side, key: net };
  const joined = join(work.paper, net, [found.spot, found.end]);
  return {
    paper: take(joined.paper, labelArea(label)),
    wires: [...work.wires, ...joined.wires],
    labels: [...work.labels, label],
  };
};
type Net = Readonly<{ net: string; pins: readonly Spot[]; spots: readonly Spot[] }>;
type Joined = Work & Readonly<{ nets: readonly Net[] }>;
const wireNet = (work: Joined, net: string, ends: readonly End[]): Joined => {
  const pins = ends.map(({ spot }) => spot);
  const { paper, wires, spots } = join(work.paper, net, pins);
  const nets = [...work.nets, { net, pins, spots }];
  return { ...work, paper, wires: [...work.wires, ...wires], nets };
};

const signOf = (end: End): Sign => ({
  key: `${end.name} ${end.pin.nr}`,
  net: end.net ?? '',
  spot: end.spot,
  side: end.side,
});
/** A sign for each supply of this page that comes out of something passive. */
const flagsOf = ({ fed = [] }: Page) =>
  fed.flatMap((net, i): readonly Sign[] => {
    const spot: Spot = [16 + i * 18, 146];
    return [
      { key: `flag ${net}`, net: 'PWR_FLAG', spot, side: 'U' },
      { key: `fed ${net}`, net, spot, side: 'D' },
    ];
  });
const spread = (ends: readonly End[]) => {
  const [left, top, right, bottom] = areaAround(ends.map(({ spot }) => spot));
  return right - left + bottom - top;
};
const inside = ([left, top, right, bottom]: Area): Area => [
  ...([Math.ceil(left), Math.ceil(top)] as const),
  ...([Math.floor(right), Math.floor(bottom)] as const),
];

export const drawPage = (board: Board, page: Page) => {
  const { supplies } = board;
  const known = knownOf(board);
  const looks = page.placed.map((placed) => lookOf(known, placed));
  const ends = page.placed.flatMap((placed) => endsOf(known, placed));
  const hasSign = ({ net }: End) =>
    net !== null && supplies.includes(net) && page.wired?.includes(net) !== true;
  const isNamed = ({ net }: End) =>
    net !== null &&
    !supplies.includes(net) &&
    // A net with one contact on this page has nothing to be joined to.
    (page.named.includes(net) || ends.filter((end) => end.net === net).length === 1);
  const signs = [...ends.filter(hasSign).map(signOf), ...flagsOf(page)];
  const labels = ends.filter(isNamed).map(signOf);
  const taken: readonly Area[] = [
    ...looks.map(({ body }) => inside(body)),
    // A wire over the line of a contact would look as if it were joined to it.
    ...ends.map(({ spot, side }) => areaAround([from(spot, side, -1)])),
    ...looks
      .flatMap(({ title, value }) => [title, value])
      .filter(({ words }) => words !== '')
      .map(areaOf),
    ...signs.map(signWords).map(areaOf),
    ...signs.map(({ spot, side }) => areaAround([from(spot, side, 1), from(spot, side, 2)])),
    ...labels.map(labelArea),
    ...page.notes.map(([x, y, words]) => areaOf({ spot: [x, y], justify: 'left', words })),
  ];
  const paper = ends.reduce(
    (done, { net, spot, name, pin }) => pinAt(done, net ?? `${name} ${pin.nr}`, spot),
    taken.reduce<Paper>(take, { cells: new Map(), taken: new Set() }),
  );
  const open = ends.filter((end) => end.net !== null && !hasSign(end) && !isNamed(end));
  // The short ones first, they have the least choice.
  const nets = [...new Set(open.map(({ net }) => net ?? ''))]
    .map((net) => [net, open.filter((end) => end.net === net)] as const)
    .toSorted(([a, left], [b, right]) => spread(left) - spread(right) || (a < b ? -1 : 1));
  const joined = nets.reduce<Joined>((done, [net, mine]) => wireNet(done, net, mine), {
    ...{ paper, wires: [], labels, nets: [] },
  });
  // The names come last, so that no wire has to go around one.
  const work = joined.nets.reduce<Work>(
    (done, { net, spots }) => nameWire(done, net, spots),
    joined,
  );
  const dots = joined.nets.flatMap(({ net, pins }) =>
    junctionsOf(
      work.wires.filter(([start]) => start !== undefined && netAt(work.paper, start) === net),
      pins,
    ),
  );
  return { looks, ends, signs, work, dots };
};
