/**
 * Draws the wires of a page. Everything is on a grid of 1.27 mm, y downwards. A wire goes straight or turns at most
 * twice, it may cross another one, and it never touches one that it is not connected to.
 */
export type Spot = readonly [x: number, y: number];
export type Area = readonly [left: number, top: number, right: number, bottom: number];
export type Wire = readonly Spot[];
type Cell = Readonly<{ net: string; isNode: boolean; isLevel: boolean; isUpright: boolean }>;
/** What is where: a wire, the end of one, or something that wires have to go around. */
export type Paper = Readonly<{ cells: ReadonlyMap<string, Cell>; taken: ReadonlySet<string> }>;

export const keyOf = ([x, y]: Spot) => `${String(x)},${String(y)}`;
const range = (from: number, to: number) =>
  Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from + Math.sign(to - from) * i);
/** Letters are lower than one step, so words take one row. */
export const cellsOf = ([left, top, right, bottom]: Area): readonly Spot[] =>
  range(Math.floor(left), Math.ceil(right)).flatMap((x) =>
    range(Math.ceil(top), Math.floor(bottom)).map((y): Spot => [x, y]),
  );

type Step = Readonly<{ at: Spot; isLevel: boolean; isUpright: boolean; isTurn: boolean }>;
const stepsOf = (wire: Wire): readonly Step[] =>
  wire.slice(1).flatMap((to, i) => {
    const from = wire[i] ?? to;
    const isLevel = from[1] === to[1];
    const cells = isLevel
      ? range(from[0], to[0]).map((x): Spot => [x, to[1]])
      : range(from[1], to[1]).map((y): Spot => [to[0], y]);
    return cells.map((at, j) => ({
      ...{ at, isLevel, isUpright: !isLevel },
      isTurn: j === 0 || j === cells.length - 1,
    }));
  });

const CROSSING = 12;
/** What this wire costs, or nothing when it may not be there. */
const costOf = (paper: Paper, net: string, wire: Wire) => {
  const steps = stepsOf(wire);
  const ends = [wire[0], wire.at(-1)].map((end) => (end === undefined ? '' : keyOf(end)));
  const costs = steps.map(({ at, isLevel, isTurn }) => {
    const key = keyOf(at);
    const cell = paper.cells.get(key);
    if (cell === undefined) return paper.taken.has(key) ? Infinity : 1;
    if (cell.net === net) return ends.includes(key) ? 0 : Infinity;
    const isStraight = !isTurn && !cell.isNode && (isLevel ? !cell.isLevel : !cell.isUpright);
    return isStraight ? CROSSING : Infinity;
  });
  return costs.reduce((sum, cost) => sum + cost, 4 * wire.length);
};
const ROOM = 14;
const between = (a: number, b: number) => range(Math.min(a, b) - ROOM, Math.max(a, b) + ROOM);
const waysTo = ([ax, ay]: Spot, [bx, by]: Spot): readonly Wire[] => {
  const straight: readonly Wire[] =
    ax === bx || ay === by
      ? [
          [
            [ax, ay],
            [bx, by],
          ],
        ]
      : [];
  const oneTurn: readonly Wire[] =
    ax === bx || ay === by
      ? []
      : [
          [
            [ax, ay],
            [bx, ay],
            [bx, by],
          ],
          [
            [ax, ay],
            [ax, by],
            [bx, by],
          ],
        ];
  const over = between(ax, bx).map(
    (x): Wire => [
      [ax, ay],
      [x, ay],
      [x, by],
      [bx, by],
    ],
  );
  const along = between(ay, by).map(
    (y): Wire => [
      [ax, ay],
      [ax, y],
      [bx, y],
      [bx, by],
    ],
  );
  return [
    ...[...straight, ...oneTurn],
    ...over.filter((wire) => ay !== by && wire[1]?.[0] !== ax && wire[1]?.[0] !== bx),
    ...along.filter((wire) => ax !== bx && wire[1]?.[1] !== ay && wire[1]?.[1] !== by),
  ];
};
const leastOf = (wire: Wire) =>
  wire.slice(1).reduce((sum, [x, y], i) => {
    const [fromX, fromY] = wire[i] ?? [x, y];
    return sum + Math.abs(x - fromX) + Math.abs(y - fromY);
  }, 4 * wire.length);
type Way = Readonly<{ wire: Wire; cost: number }>;
const NONE: Way = { wire: [], cost: Infinity };
const cheapest = (paper: Paper, net: string, [spot, targets]: readonly [Spot, readonly Spot[]]) =>
  targets
    .map((target) => [target, leastOf([spot, target])] as const)
    .toSorted(([, left], [, right]) => left - right)
    .reduce<Way>((nearest, [target, least]) => {
      if (least >= nearest.cost) return nearest;
      return waysTo(spot, target).reduce((best, wire) => {
        if (leastOf(wire) >= best.cost) return best;
        const cost = costOf(paper, net, wire);
        return cost < best.cost ? { wire, cost } : best;
      }, nearest);
    }, NONE);

export const lay = (paper: Paper, net: string, wire: Wire): Paper => {
  const added = stepsOf(wire).map(({ at, isLevel, isUpright, isTurn }) => {
    const old = paper.cells.get(keyOf(at));
    const isCrossed = old !== undefined && old.net !== net;
    const cell: Cell = {
      net: isCrossed ? `${old.net}+${net}` : net,
      isNode: isTurn || old?.isNode === true || isCrossed,
      isLevel: isLevel || old?.isLevel === true,
      isUpright: isUpright || old?.isUpright === true,
    };
    return [keyOf(at), cell] as const;
  });
  // A turn is two steps in one place, so those are joined.
  const joined = added.reduce((cells, [key, cell]) => {
    const old = cells.get(key);
    const both =
      old?.net === cell.net
        ? {
            ...{ net: cell.net, isNode: old.isNode || cell.isNode },
            ...{ isLevel: old.isLevel || cell.isLevel, isUpright: old.isUpright || cell.isUpright },
          }
        : cell;
    return cells.set(key, both);
  }, new Map(paper.cells));
  return { ...paper, cells: joined };
};
/** The end of a contact. Only its own net may touch it. */
export const pinAt = (paper: Paper, net: string, spot: Spot): Paper => ({
  ...paper,
  cells: new Map([
    ...paper.cells,
    [keyOf(spot), { net, isNode: true, isLevel: false, isUpright: false }],
  ]),
});
export const take = (paper: Paper, area: Area): Paper => ({
  ...paper,
  taken: new Set([...paper.taken, ...cellsOf(area).map(keyOf)]),
});
export const isFree = (paper: Paper, area: Area) =>
  cellsOf(area).every((spot) => !paper.taken.has(keyOf(spot)) && !paper.cells.has(keyOf(spot)));

type Net = Readonly<{ paper: Paper; wires: readonly Wire[]; spots: readonly Spot[] }>;
const spotsOf = (wire: Wire) => [
  ...new Map(stepsOf(wire).map(({ at }) => [keyOf(at), at])).values(),
];
/** Joins the spots one after the other: each time the one that is cheapest to reach from what is already there. */
export const join = (paper: Paper, net: string, spots: readonly Spot[]): Net => {
  const [first, ...rest] = spots;
  if (first === undefined) return { paper, wires: [], spots: [] };
  const go = (done: Net, left: readonly Spot[]): Net => {
    if (left.length === 0) return done;
    // A wire may meet its own net anywhere but where another one crosses it.
    const targets = done.spots.filter((target) => done.paper.cells.get(keyOf(target))?.net === net);
    const options = left.map((spot) => ({ spot, way: cheapest(done.paper, net, [spot, targets]) }));
    const best = options.reduce((a, b) => (b.way.cost < a.way.cost ? b : a));
    if (best.way.cost === Infinity)
      throw new Error(`No way for ${net} to ${left.map(keyOf).join(' ')}`);
    return go(
      {
        paper: lay(done.paper, net, best.way.wire),
        wires: [...done.wires, best.way.wire],
        spots: [...done.spots, ...spotsOf(best.way.wire)],
      },
      left.filter((spot) => spot !== best.spot),
    );
  };
  return go({ paper, wires: [], spots: [first] }, rest);
};

const isSame = ([ax, ay]: Spot, [bx, by]: Spot) => ax === bx && ay === by;
const isBetween = (a: number, b: number, c: number) => b > Math.min(a, c) && b < Math.max(a, c);
/** A wire that ends here counts once, and one that goes on counts for both of its sides. */
const armsOf = ([a, b]: readonly [Spot, Spot], spot: Spot) => {
  if (isSame(a, spot) || isSame(b, spot)) return 1;
  const isUpright = a[0] === b[0] && spot[0] === a[0] && isBetween(a[1], spot[1], b[1]);
  const isFlat = a[1] === b[1] && spot[1] === a[1] && isBetween(a[0], spot[0], b[0]);
  return isUpright || isFlat ? 2 : 0;
};
/** Where three or more ends meet. */
export const junctionsOf = (wires: readonly Wire[], pins: readonly Spot[]): readonly Spot[] => {
  const pieces = wires.flatMap((wire) =>
    wire.slice(1).map((to, i) => [wire[i] ?? to, to] as const),
  );
  const arms = (spot: Spot) =>
    pieces.reduce(
      (sum, piece) => sum + armsOf(piece, spot),
      pins.filter((pin) => isSame(pin, spot)).length,
    );
  const ends = new Map(pieces.flat().map((spot) => [keyOf(spot), spot]));
  return [...ends.values()].filter((spot) => arms(spot) > 2);
};
/** For a name in a box, which is higher than one step: no other words may be right above or below it. */
export const isClear = (paper: Paper, area: Area) => {
  const [left, top, right, bottom] = area;
  const around = cellsOf([left, top - 1, right, bottom + 1]);
  return isFree(paper, area) && around.every((spot) => !paper.taken.has(keyOf(spot)));
};
