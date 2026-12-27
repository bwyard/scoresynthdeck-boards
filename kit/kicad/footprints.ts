import type { Box, Pad, Part } from '../part';
import { effects, idOf, type Node, stroke, text } from './text';

/** The pads of each part, with what belongs around them. In mm, and KiCad counts y downwards. */
export const nameOf = ({ kicad }: Part) => kicad.split('/')[1] ?? kicad;
type Spot = readonly [x: number, y: number];
const point = (name: string, [x, y]: Spot): Node => [name, x, -y];
const line = (from: Spot, to: Spot, [layer, width]: readonly [string, number]): Node => [
  ...['fp_line', point('start', from), point('end', to), stroke(width), ['layer', text(layer)]],
];
const box = ([l, b, r, t]: Box, layer: string, width: number): Node => [
  ...['fp_rect', point('start', [l, t]), point('end', [r, b]), stroke(width), ['fill', 'no']],
  ['layer', text(layer)],
];

/** Which way round matters for these, so contact 1 is shown on the board. */
export const isMarked = ({ pins, isPolar }: Part) => pins.length > 2 || isPolar === true;
const BAR = 0.2;
type Edge = Readonly<{ far: number; from: Spot; to: Spot }>;
/**
 * A bar at the edge of the room, so that it can still be seen when the part is on it: as long as the part where the
 * cathode or the plus is, and short next to contact 1 of all others.
 */
const markOf = (part: Part): readonly Node[] => {
  const [, x = 0, y = 0] = part.pads[0] ?? [];
  const [l, b, r, t] = part.room;
  const isWhole = part.isPolar === true;
  const [low, high] = isWhole ? [b + 0.2, t - 0.2] : [y - 0.5, y + 0.5];
  const upright = (at: number, far: number): Edge => ({ far, from: [at, low], to: [at, high] });
  const level = (at: number, far: number): Edge => ({
    ...{ far, from: [x - 0.5, at], to: [x + 0.5, at] },
  });
  const edges = [upright(l, x - l), level(t, t - y), level(b, y - b), upright(r, r - x)];
  const [nearest] = edges.toSorted((a, other) => a.far - other.far);
  if (!isMarked(part) || nearest === undefined) return [];
  return [line(nearest.from, nearest.to, ['F.SilkS', BAR])];
};

type Net = (pin: string) => readonly Node[];
/** `turn` is that of the whole part. KiCad wants it at each pad. */
type Placing = Readonly<{ turn: number; net: Net; key: string; bars?: readonly string[] }>;
const padNode = ([pin, x, y, width, height, drill]: Pad, i: number, placing: Placing): Node => {
  const { turn, net, key, bars = [] } = placing;
  const isFirst = i === 0;
  const place: readonly Node[] = [
    ['at', x, -y, ...(turn === 0 ? [] : [turn])],
    ['size', width, height],
  ];
  if (drill !== undefined)
    return [
      ...['pad', text(pin), 'thru_hole', isFirst ? 'rect' : 'oval', ...place, ['drill', drill]],
      ...[['layers', text('*.Cu'), text('*.Mask')], ...net(pin), idOf(`${key} pad ${String(i)}`)],
    ];
  return [
    ...['pad', text(pin), 'smd', 'roundrect', ...place],
    ['layers', text('F.Cu'), text('F.Mask'), ...(bars.includes(pin) ? [] : [text('F.Paste')])],
    ...[['roundrect_rratio', 0.15], ...net(pin), idOf(`${key} pad ${String(i)}`)],
  ];
};
const VIA = { hole: 0.2, copper: 0.45 } as const;
/** The plate: copper without solder, then the windows for the solder, the holes to the ground, and the fins. */
const plateNodes = (part: Part, placing: Placing): readonly Node[] => {
  const { plate, pads } = part;
  const [pin, x, y, width, height] = pads.at(-1) ?? ['', 0, 0, 0, 0];
  if (plate === undefined) return [];
  const { turn, net, key } = placing;
  const turned = turn === 0 ? [] : [turn];
  const flat = (name: string, [cx, cy]: Spot, size: Spot): readonly Node[] => [
    ...['pad', text(name), 'smd', 'rect', ['at', cx, -cy, ...turned], ['size', ...size]],
  ];
  const copper = ['layers', text('F.Cu'), text('F.Mask')];
  return [
    [...flat(pin, [x, y], [width, height]), copper, ...net(pin), idOf(`${key} plate`)],
    ...(plate.fins ?? []).map(
      ([, fx, fy, fw, fh], i): Node => [
        ...flat(pin, [fx, fy], [fw, fh]),
        ...[copper, ...net(pin), idOf(`${key} fin ${String(i)}`)],
      ],
    ),
    ...plate.windows.map(
      ([l, b, r, t], i): Node => [
        ...flat('', [(l + r) / 2, (b + t) / 2], [r - l, t - b]),
        ...[['layers', text('F.Paste')], idOf(`${key} window ${String(i)}`)],
      ],
    ),
    ...plate.vias.map(
      ([vx, vy], i): Node => [
        ...[
          'pad',
          text(pin),
          'thru_hole',
          'circle',
          ['at', vx, -vy, ...turned],
          ['size', VIA.copper, VIA.copper],
        ],
        ...[
          ['drill', VIA.hole],
          ['layers', text('*.Cu')],
          ['remove_unused_layers', 'no'],
        ],
        ...[...net(pin), idOf(`${key} via ${String(i)}`)],
      ],
    ),
  ];
};

/** What does not fit in one rectangle for each contact: the corners of a contact, and solder in windows. */
const moreNodes = ({ legs = [], bars, pads }: Part, placing: Placing): readonly Node[] => {
  const { turn, key } = placing;
  return [
    ...legs.map((pad, i) => padNode(pad, pads.length + i, placing)),
    ...(bars?.windows ?? []).map(
      ([l, b, r, t], i): Node => [
        ...['pad', text(''), 'smd', 'rect'],
        ['at', (l + r) / 2, -(b + t) / 2, ...(turn === 0 ? [] : [turn])],
        ...[['size', r - l, t - b], ['layers', text('F.Paste')], idOf(`${key} bar ${String(i)}`)],
      ],
    ),
  ];
};

const shrunk = ([l, b, r, t]: Box): Box => [l + 0.25, b + 0.25, r - 0.25, t - 0.25];
/** Everything but the names. The library and the board use the same. */
export const bodyOf = (part: Part, placing: Placing): readonly Node[] => {
  const pads = part.plate === undefined ? part.pads : part.pads.slice(0, -1);
  return [
    ['attr', part.pads[0]?.[5] === undefined ? 'smd' : 'through_hole'],
    ...markOf(part),
    box(part.room, 'F.CrtYd', 0.05),
    ...(part.height === 0 ? [] : [box(shrunk(part.room), 'F.Fab', 0.1)]),
    ...pads.map((pad, i) => padNode(pad, i, { ...placing, bars: part.bars?.pins ?? [] })),
    ...moreNodes(part, placing),
    ...plateNodes(part, placing),
  ];
};

/** A round mark for the machine: 1 mm of copper, and 0.5 mm without paint around it. */
export const mark = (key: string): readonly Node[] => [
  ['attr', 'smd', 'board_only', 'exclude_from_pos_files', 'exclude_from_bom'],
  [
    ...['fp_circle', ['center', 0, 0], ['end', 1.25, 0], stroke(0.05), ['fill', 'no']],
    ['layer', text('F.CrtYd')],
  ],
  [
    ...['pad', text(''), 'smd', 'circle', ['at', 0, 0], ['size', 1, 1]],
    ...[
      ['layers', text('F.Cu'), text('F.Mask')],
      ['solder_mask_margin', 0.5],
      ['clearance', 0.5],
    ],
    idOf(`${key} pad`),
  ],
];
/** A hole for a screw. The ring around it stays free for the head, 5 mm wide. */
export const hole = (key: string, diameter: number): readonly Node[] => [
  ['attr', 'board_only', 'exclude_from_pos_files', 'exclude_from_bom'],
  [
    ...['fp_circle', ['center', 0, 0], ['end', 3, 0], stroke(0.05), ['fill', 'no']],
    ['layer', text('F.CrtYd')],
  ],
  [
    ...['pad', text(''), 'np_thru_hole', 'circle', ['at', 0, 0], ['size', diameter, diameter]],
    ...[['drill', diameter], ['layers', text('F&B.Cu'), text('*.Mask')], idOf(`${key} pad`)],
  ],
];

const property = (name: string, value: string, layer: string): Node => [
  ...['property', text(name), text(value), ['at', 0, 0, 0], ['layer', text(layer)]],
  effects(0.8, [], 0.12),
];
const file = (name: string, body: readonly Node[]): Node => [
  ...['footprint', text(name), ['version', 20241229], ['generator', text('pcbnew')]],
  ...[
    ['generator_version', text('9.0')],
    ['layer', text('F.Cu')],
  ],
  property('Reference', 'REF**', 'F.Fab'),
  property('Value', name, 'F.Fab'),
  ...[...body, ['embedded_fonts', 'no']],
];
export const MARK = 'Mark';
export const HOLE = 'Hole_M2.5';
export const footprintLibrary = (
  parts: readonly Part[],
  diameter: number,
): readonly (readonly [file: string, node: Node])[] => {
  const each = new Map(parts.map((part) => [nameOf(part), part]));
  return [
    ...[...each].map(
      ([name, part]) => [name, bodyOf(part, { turn: 0, net: () => [], key: name })] as const,
    ),
    ...[[MARK, mark(MARK)] as const, [HOLE, hole(HOLE, diameter)] as const],
  ].map(([name, body]) => [`${name}.kicad_mod`, file(name, body)] as const);
};
