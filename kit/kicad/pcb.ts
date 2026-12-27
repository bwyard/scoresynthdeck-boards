import { type Board, itemsOf, screwsOf } from '../board';
import { type Item, onBoard, type Place, roomOf } from '../item';
import type { Box } from '../part';
import { bodyOf, HOLE, hole, isMarked, MARK, mark, nameOf } from './footprints';
import { fieldsOf, placeOf } from './schematic';
import { effects, idOf, inLibrary, type Node, stroke, text } from './text';

/** Writes the board for KiCad: every part in its place and connected, names that can be read, and the wires. */
const MIDDLE = [148, 105] as const;
type Spot = readonly [x: number, y: number];
const onSheet = ([x, y]: readonly number[]) =>
  [MIDDLE[0] + (x ?? 0), MIDDLE[1] - (y ?? 0)] as const;

const between = ([al, ab, ar, at]: Box, [bl, bb, br, bt]: Box) =>
  Math.max(Math.max(al, bl) - Math.min(ar, br), Math.max(ab, bb) - Math.min(at, bt));
const around = ([x, y]: Spot, half: number): Box => [x - half, y - half, x + half, y + half];

/** The factory prints letters from 1 mm high and lines from 0.15 mm wide. */
const LETTER = 1;
export type Words = Readonly<{ name: string; words: string; at: Spot; turn: 0 | 90; size: number }>;
const roomFor = (words: string, size: number, turn: 0 | 90) => {
  const [long, high] = [words.length * size * 0.88 + 0.1, size * 1.3];
  return turn === 0 ? ([long, high] as const) : ([high, long] as const);
};
const boxOf = ({ words, at: [x, y], turn, size }: Words): Box => {
  const [w, h] = roomFor(words, size, turn);
  return [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
};
/** What is printed next to a part. Resistors and small capacitors have no room for it, they are on the drawing. */
const printed = ({ name, part, says, isLeftOut }: Item) => {
  if (isLeftOut === true) return `${name} empty`;
  if (name.startsWith('TP')) return says ?? '';
  if (name.startsWith('J')) return `${name} ${says ?? ''}`;
  return isMarked(part) || /^(L|FB)/.test(name) ? name : '';
};
const halfOf = ({ size }: Board): Spot => [size.width / 2, size.height / 2];
const isInside = ([w, h]: Spot, [l, b, r, t]: Box) =>
  l > 0.4 - w && r < w - 0.4 && b > 0.4 - h && t < h - 0.4;
const blockedOn = (board: Board): readonly Box[] => [
  ...itemsOf(board)
    .map(roomOf)
    .map(([l, b, r, t]): Box => [l - 0.1, b - 0.1, r + 0.1, t + 0.1]),
  ...screwsOf(board).map((at) => around(at, 3)),
  ...board.marks.map(([x, y]) => around([x, y], 1.3)),
];
const FAR = [0.1, 0.3, 0.6, 1, 1.5, 2, 2.6];
const SLIDE = [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.5, -2.5, 3, -3, 4, -4, 5, -5];
/** Every place next to a part where its name could be, the nearest first. */
const placesFor = (item: Item, words: string): readonly Words[] => {
  const [l, b, r, t] = roomOf(item);
  const middle = [(l + r) / 2, (b + t) / 2] as const;
  const size = LETTER;
  const ways = FAR.flatMap((far) =>
    SLIDE.flatMap((slide) =>
      ([0, 90] as const).flatMap((turn) => {
        const [w, h] = roomFor(words, size, turn);
        const spots: readonly Spot[] = [
          [r + 0.1 + far + w / 2, middle[1] + slide],
          [l - 0.1 - far - w / 2, middle[1] + slide],
          [middle[0] + slide, t + 0.1 + far + h / 2],
          [middle[0] + slide, b - 0.1 - far - h / 2],
        ];
        return spots.map((at, side) => ({
          ...{ name: item.name, words, at, turn, size },
          cost: far + Math.abs(slide) * 0.7 + (turn === 90 ? 1 : 0) + side * 0.05,
        }));
      }),
    ),
  );
  return ways.toSorted((a, other) => a.cost - other.cost);
};
/** The ones that cannot move away come first. */
const ORDER = ['TP', 'J', 'U', 'K', 'Q', 'D', 'X', 'L', 'FB', 'C'];
const rank = ({ name }: Item) => ORDER.findIndex((start) => name.startsWith(start));
export const namesOf = (board: Board): readonly Words[] => {
  const [half, blocked] = [halfOf(board), blockedOn(board)];
  return itemsOf(board)
    .filter((item) => printed(item) !== '')
    .toSorted((a, b) => rank(a) - rank(b))
    .reduce<readonly Words[]>((done, item) => {
      const taken = [...blocked, ...done.map(boxOf)];
      const found = placesFor(item, printed(item)).find((words) => {
        const box = boxOf(words);
        return isInside(half, box) && taken.every((other) => between(box, other) >= 0);
      });
      if (found === undefined) throw new Error(`No room on the board for the name of ${item.name}`);
      return [...done, found];
    }, []);
};

/** Contacts that go nowhere get the name that KiCad gives them, so that drawing and board say the same. */
const openName = ({ name, part }: Item, pin: string) =>
  `unconnected-(${name}-${pin}-Pad${String(part.pins.indexOf(pin) + 1)})`;
type Numbers = ReadonlyMap<string, number>;
const numbersOf = (items: readonly Item[]): Numbers => {
  const nets = [
    ...new Set(items.flatMap((item) => Object.values(item.nets)).filter((net) => net !== null)),
  ].toSorted((a, b) => (a < b ? -1 : 1));
  const open = items.flatMap((item) =>
    item.part.pins.filter((pin) => item.nets[pin] === null).map((pin) => openName(item, pin)),
  );
  return new Map([...nets, ...open].map((net, i) => [net, i + 1]));
};
const netNode =
  (numbers: Numbers, item: Item) =>
  (nr: string): readonly Node[] => {
    const pin = item.part.pins[Number(nr) - 1] ?? '';
    const net = item.nets[pin] ?? openName(item, pin);
    const { kinds = {} } = item.part;
    const kind = Object.entries(kinds).find(([, pins]) => pins.includes(pin))?.[0] ?? 'passive';
    return [
      ['net', numbers.get(net) ?? 0, text(net)],
      ['pinfunction', text(pin)],
      ['pintype', text(item.nets[pin] === null ? `${kind}+no_connect` : kind)],
    ];
  };

type Field = Readonly<{ value: string; at: Spot; angle: number; layer: string; size: number }>;
const fieldNode = (name: string, { value, at: [x, y], angle, layer, size }: Field): Node => [
  ...['property', text(name), text(value), ['at', x, -y, angle], ['layer', text(layer)]],
  effects(size, [], size * 0.15),
];
const hidden = (name: string, value: string): Node => [
  ...['property', text(name), text(value), ['at', 0, 0, 0], ['layer', text('F.Fab')]],
  ...[['hide', 'yes'], effects(0.8, [], 0.12)],
];
/** From the board to a part that is turned. */
const seenFrom = ([x, y, turn = 0]: Place, [bx, by]: Spot) =>
  onBoard([0, 0, (360 - turn) % 360], [bx - x, by - y]);
type Known = Readonly<{ board: Board; names: readonly Words[]; numbers: Numbers }>;
const nameNode = ({ names }: Known, item: Item): Node => {
  const words = names.find(({ name }) => name === item.name);
  const isPrinted = words?.words === item.name;
  if (words !== undefined && isPrinted)
    return fieldNode('Reference', {
      ...{ value: item.name, at: seenFrom(item.at, words.at), angle: words.turn },
      ...{ layer: 'F.SilkS', size: words.size },
    });
  // Inside the part, for the picture that the factory places from.
  const isUpright = roomOf(item)[2] - roomOf(item)[0] < roomOf(item)[3] - roomOf(item)[1];
  const middle = [
    (item.part.room[0] + item.part.room[2]) / 2,
    (item.part.room[1] + item.part.room[3]) / 2,
  ] as const;
  return fieldNode('Reference', {
    ...{ value: item.name, at: middle, angle: isUpright ? 90 : 0 },
    ...{ layer: 'F.Fab', size: 0.5 },
  });
};
const partNode = (known: Known, item: Item): Node => {
  const { board, numbers } = known;
  const { name, part, at } = item;
  const [x, y, turn = 0] = at;
  const { Value, Footprint: _, ...others } = fieldsOf(board, item);
  const { sheet, file, path } = placeOf(board, name);
  const attributes: Node = [
    ...['attr', part.pads[0]?.[5] === undefined ? 'smd' : 'through_hole'],
    ...(item.isLeftOut === true ? ['exclude_from_pos_files', 'exclude_from_bom', 'dnp'] : []),
  ];
  const body = bodyOf(part, { turn, net: netNode(numbers, item), key: name }).slice(1);
  return [
    ...[
      'footprint',
      inLibrary(board.project, nameOf(part)),
      ['layer', text('F.Cu')],
      idOf(`part ${name}`),
    ],
    ['at', ...onSheet([x, y]), ...(turn === 0 ? [] : [turn])],
    ...[nameNode(known, item), hidden('Value', Value)],
    ...Object.entries(others).map(([field, value]) => hidden(field, value)),
    ...[
      ['path', text(path)],
      ['sheetname', text(`/${sheet}/`)],
      ['sheetfile', text(file)],
    ],
    ...[attributes, ...body, ['embedded_fonts', 'no']],
  ];
};
type Extra = Readonly<{ name: string; kind: string; at: Spot; body: readonly Node[] }>;
const extra = (project: string, { name, kind, at, body }: Extra): Node => [
  ...['footprint', inLibrary(project, kind), ['layer', text('F.Cu')]],
  ...[idOf(name), ['at', ...onSheet(at)]],
  ...[hidden('Reference', name), hidden('Value', kind), ...body, ['embedded_fonts', 'no']],
];

const outline = ([w, h]: Spot): readonly Node[] => {
  const round = 2;
  const edge = (from: Spot, to: Spot): Node => [
    ...['gr_line', ['start', ...onSheet(from)], ['end', ...onSheet(to)], stroke(0.1)],
    ...[['layer', text('Edge.Cuts')], idOf(`edge ${from.join()}`)],
  ];
  const corner = (a: number, b: number): Node => {
    const [cx, cy] = [a * (w - round), b * (h - round)];
    const bend = round * Math.SQRT1_2;
    const ends: readonly [Spot, Spot] = [
      [a * w, cy],
      [cx, b * h],
    ];
    const [start, end] = a * b > 0 ? ends : [ends[1], ends[0]];
    return [
      ...[
        'gr_arc',
        ['start', ...onSheet(start)],
        ['mid', ...onSheet([cx + a * bend, cy + b * bend])],
      ],
      ...[['end', ...onSheet(end)], stroke(0.1), ['layer', text('Edge.Cuts')]],
      idOf(`corner ${String(a)} ${String(b)}`),
    ];
  };
  return [
    ...[edge([round - w, h], [w - round, h]), edge([w - round, -h], [round - w, -h])],
    ...[edge([w, h - round], [w, round - h]), edge([-w, round - h], [-w, h - round])],
    ...[corner(1, 1), corner(1, -1), corner(-1, 1), corner(-1, -1)],
  ];
};
const LAYER_NAMES = [
  ...[
    [0, 'F.Cu', 'signal'],
    [4, 'In1.Cu', 'signal'],
    [6, 'In2.Cu', 'signal'],
    [2, 'B.Cu', 'signal'],
  ],
  ...[
    [13, 'F.Paste', 'user'],
    [15, 'B.Paste', 'user'],
    [5, 'F.SilkS', 'user'],
    [7, 'B.SilkS', 'user'],
  ],
  ...[
    [1, 'F.Mask', 'user'],
    [3, 'B.Mask', 'user'],
    [25, 'Edge.Cuts', 'user'],
    [27, 'Margin', 'user'],
  ],
  ...[
    [31, 'F.CrtYd', 'user'],
    [29, 'B.CrtYd', 'user'],
    [35, 'F.Fab', 'user'],
    [33, 'B.Fab', 'user'],
  ],
] as const;
/** What is printed that is not the name of a part. */
const printedNodes = (names: readonly Words[]): readonly Node[] =>
  names
    .filter(({ name, words }) => name !== words)
    .map(({ name, words, at, turn, size }) => [
      ...['gr_text', text(words), ['at', ...onSheet(at), turn], ['layer', text('F.SilkS')]],
      ...[idOf(`words ${name}`), effects(size, [], size * 0.15)],
    ]);
const VIA = { copper: 0.6, hole: 0.3 } as const;
const wireNodes = ({ tracks = [], vias = [] }: Board, numbers: Numbers): readonly Node[] => {
  const numberOf = (net: string) => {
    const nr = numbers.get(net);
    if (nr === undefined) throw new Error(`A wire of ${net}, and no part has that net`);
    return nr;
  };
  return [
    ...tracks.flatMap(({ net, layer, width, points }) =>
      points.slice(1).map((to, i): Node => {
        const from = points[i] ?? to;
        return [
          ...['segment', ['start', ...onSheet(from)], ['end', ...onSheet(to)], ['width', width]],
          ...[
            ['layer', text(layer)],
            ['net', numberOf(net)],
          ],
          idOf(`track ${layer} ${from.join()} ${to.join()}`),
        ];
      }),
    ),
    ...vias.map(
      ({ net, at }): Node => [
        ...['via', ['at', ...onSheet(at)], ['size', VIA.copper], ['drill', VIA.hole]],
        ...[
          ['layers', text('F.Cu'), text('B.Cu')],
          ['net', numberOf(net)],
        ],
        idOf(`via ${at.join()}`),
      ],
    ),
  ];
};
export const boardNode = (board: Board): Node => {
  const { project, title, layers, marks, holes } = board;
  const items = itemsOf(board);
  const known: Known = { board, names: namesOf(board), numbers: numbersOf(items) };
  const { names, numbers } = known;
  const copper = LAYER_NAMES.filter(([, name]) => layers === 4 || !name.startsWith('In'));
  return [
    ...['kicad_pcb', ['version', 20241229], ['generator', text('pcbnew')]],
    ...[
      ['generator_version', text('9.0')],
      ['general', ['thickness', 1.6]],
      ['paper', text('A4')],
    ],
    ['title_block', ['title', text(title)], ['rev', text('1')]],
    ['layers', ...copper.map(([nr, name, kind]) => [...[nr, text(name), kind]])],
    [
      'setup',
      ['pad_to_mask_clearance', 0.05],
      ['allow_soldermask_bridges_in_footprints', 'no'],
      ['tenting', 'front', 'back'],
    ],
    ...[['net', 0, text('')], ...[...numbers].map(([net, nr]) => ['net', nr, text(net)])],
    ...items.map((item) => partNode(known, item)),
    ...marks.map(([x, y], i) =>
      extra(project, {
        ...{ name: `FID${String(i + 1)}`, kind: MARK, at: [x, y], body: mark(`mark ${String(i)}`) },
      }),
    ),
    ...screwsOf(board).map((at, i) =>
      extra(project, {
        ...{ name: `H${String(i + 1)}`, kind: HOLE, at },
        body: hole(`hole ${String(i)}`, holes.diameter),
      }),
    ),
    ...[...outline(halfOf(board)), ...printedNodes(names), ...wireNodes(board, numbers)],
    ['embedded_fonts', 'no'],
  ];
};
