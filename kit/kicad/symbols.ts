import type { Plugs } from '../board';
import type { Item } from '../item';
import type { Part } from '../part';
import { effects, fill, type Node, stroke, text } from './text';

/** How each part is drawn. All places are in steps of 1.27 mm, y upwards. */
export const STEP = 1.27;
export type Side = 'L' | 'R' | 'U' | 'D';
export type Pin = Readonly<{
  nr: string;
  name: string;
  kind: string;
  x: number;
  y: number;
  side: Side;
}>;
export type Unit = Readonly<{
  pins: readonly Pin[];
  shapes: readonly Node[];
  box: readonly [number, number, number, number];
}>;
export type Drawing = Readonly<{
  name: string;
  units: readonly Unit[];
  showsNames: boolean;
  prefix: string;
}>;

const at = (x: number, y: number): Node => ['xy', x * STEP, y * STEP];
const line = (points: readonly (readonly [number, number])[], filled = 'none'): Node => [
  'polyline',
  ['pts', ...points.map(([x, y]) => at(x, y))],
  stroke(0.2),
  fill(filled),
];
const box = ([l, b, r, t]: readonly [number, number, number, number], filled = 'none'): Node => [
  'rectangle',
  ['start', l * STEP, t * STEP],
  ['end', r * STEP, b * STEP],
  stroke(0.25),
  fill(filled),
];
const dot = (x: number, y: number, radius: number): Node => [
  'circle',
  ['center', x * STEP, y * STEP],
  ['radius', radius * STEP],
  stroke(0.2),
  fill('none'),
];

const kindOf = ({ kinds = {} }: Part, pin: string) =>
  Object.entries(kinds).find(([, pins]) => pins.includes(pin))?.[0] ?? 'passive';
const pinOf = (part: Part, name: string, [x, y, side]: readonly [number, number, Side]): Pin => ({
  ...{ nr: String(part.pins.indexOf(name) + 1), name, kind: kindOf(part, name), x, y, side },
});

const twoPins = (part: Part): readonly Pin[] => [
  pinOf(part, part.pins[0] ?? '', [-3, 0, 'L']),
  pinOf(part, part.pins[1] ?? '', [3, 0, 'R']),
];
const leads = (from: number): readonly Node[] => [
  line([
    [-3, 0],
    [-from, 0],
  ]),
  line([
    [from, 0],
    [3, 0],
  ]),
];
/** The cathode is on the left. */
const triangle = line(
  [
    [0.8, 1],
    [0.8, -1],
    [-0.8, 0],
    [0.8, 1],
  ],
  'background',
);
const SHAPES: Readonly<Record<string, readonly Node[]>> = {
  R: [...leads(2), box([-2, -0.7, 2, 0.7])],
  C: [
    ...leads(0.4),
    line([
      [-0.4, 1.4],
      [-0.4, -1.4],
    ]),
    line([
      [0.4, 1.4],
      [0.4, -1.4],
    ]),
  ],
  C_POLAR: [
    ...leads(0.4),
    ...[
      box([-0.6, -1.4, -0.3, 1.4]),
      line([
        [0.4, 1.4],
        [0.4, -1.4],
      ]),
    ],
    ...[
      line([
        [-1.8, 1],
        [-1, 1],
      ]),
      line([
        [-1.4, 1.4],
        [-1.4, 0.6],
      ]),
    ],
  ],
  L: [...leads(2), box([-2, -0.7, 2, 0.7], 'outline')],
  FERRITE: [
    ...leads(2),
    box([-2, -0.7, 2, 0.7]),
    line([
      [-1.5, -1.2],
      [1.5, 1.2],
    ]),
  ],
  D: [
    ...leads(0.8),
    triangle,
    line([
      [-0.8, 1],
      [-0.8, -1],
    ]),
  ],
  D_SCHOTTKY: [
    ...[...leads(0.8), triangle],
    line([
      [-0.4, 0.7],
      [-0.4, 1],
      [-0.8, 1],
      [-0.8, -1],
      [-1.2, -1],
      [-1.2, -0.7],
    ]),
  ],
  D_LED: [
    ...[...leads(0.8), triangle],
    line([
      [-0.8, 1],
      [-0.8, -1],
    ]),
    // The light that comes out.
    ...[0, 0.9].flatMap((x) => [
      line([
        [x - 0.4, 1.3],
        [x - 1, 2.1],
      ]),
      line([
        [x - 1, 1.7],
        [x - 1, 2.1],
        [x - 0.6, 2],
      ]),
    ]),
  ],
  D_SURGE: [
    ...leads(0.8),
    triangle,
    line([
      [-1.3, 1.3],
      [-0.8, 1],
      [-0.8, -1],
      [-0.3, -1.3],
    ]),
  ],
};
const KINDS: readonly (readonly [number: RegExp, name: string])[] = [
  ...([
    [/^SMAJ/, 'D_SURGE'],
    [/^SS14/, 'D_SCHOTTKY'],
    [/^1N/, 'D'],
    [/^15006/, 'D_LED'],
  ] as const),
  ...([
    [/^SRN/, 'L'],
    [/^MH/, 'FERRITE'],
    [/^T520/, 'C_POLAR'],
    [/^R[CT]\d/, 'R'],
    [/^(C\d|CL|EEE)/, 'C'],
  ] as const),
];
const simpleKind = ({ number }: Part) => {
  const [, name] = KINDS.find(([start]) => start.test(number)) ?? [];
  if (name === undefined) throw new Error(`There is no drawing for ${number}`);
  return name;
};
const simple = (part: Part): Drawing => {
  const name = simpleKind(part);
  // The arrows of a light are higher than the others.
  const top = name === 'D_LED' ? 2.2 : 1.4;
  const unit: Unit = { pins: twoPins(part), shapes: SHAPES[name] ?? [], box: [-2, -1.4, 2, top] };
  return { name, units: [unit], showsNames: false, prefix: name.slice(0, 1) };
};

/** Which contacts are on the left and on the right of a chip, from the top. An empty one is a gap. */
type Sides = Readonly<{ left: readonly string[]; right: readonly string[] }>;
const words = (value: string) => value.split(' ').map((word) => (word === '-' ? '' : word));
const SIDES: Readonly<Record<string, Sides>> = {
  PCM5242RHBR: {
    left: words(
      'BCK LRCK DIN SCK - SDA SCL XSMT - ADR1 ADR2 MODE1 MODE2 - GPIO3 GPIO4 GPIO5 GPIO6 NC29 NC30',
    ),
    right: words(
      'OUTLP OUTLN OUTRP OUTRN - LDOO - CAPP CAPM - VNEG - AVDD CPVDD DVDD - VCOM AGND CPGND DGND PLATE',
    ),
  },
  PCM1865DBTR: {
    left: words(
      'VINL1_VIN1P - - - VINL2_VIN1M - - - VINR1_VIN2P - - - VINR2_VIN2M - - - VINL4_VIN4M - - - VINL3_VIN4P - - - VINR4_VIN3M - - - VINR3_VIN3P',
    ),
    right: words(
      'BCK LRCK SCKI - DOUT - GPIO0 - GPIO1 GPIO2 GPIO3 - SDA SCL - AVDD DVDD IOVDD - VREF - LDO - MICBIAS XO XI - AD MD0 AGND DGND',
    ),
  },
  TPS7A2033PDBVR: { left: words('IN EN'), right: words('OUT GND NC') },
  TPS259474ARPWR: {
    left: words('IN - - - - ENUV - - - - OVLO'),
    right: words('OUT - - PGTH - - PG - DVDT - ITIMER - ILM - GND'),
  },
  TPS65130RGER: {
    left: words('INN_5 INN_6 - VIN - ENP ENN - PSP PSN - CP - CN - VREF - BSW NC12 NC20'),
    right: words(
      'INP_1 INP_24 - VPOS - FBP - - - FBN - VNEG - OUTN_13 OUTN_14 - AGND PGND_2 PGND_3 PLATE',
    ),
  },
  TPS7A3901DSCR: {
    left: words('INP EN - NR_SS - - - INN - GND PLATE'),
    right: words('OUTP - - FBP - - - BUF - - FBN - - OUTN'),
  },
  SN74CBTLV3245APWR: {
    left: words('A7 A6 A5 A4 A3 - A2 A1 - A8 OE_N NC1'),
    right: words('B7 B6 B5 B4 B3 - B2 B1 - B8 VCC GND'),
  },
  TMUX6234PWR: {
    left: words('S1B S1A - S2B S2A - S4B S4A - S3B S3A - SEL1 SEL2 SEL3 SEL4'),
    right: words('D1 - - D2 - - D4 - - D3 - - VPLUS VMINUS EN_N GND'),
  },
  TMUX6219DGKR: { left: words('S1 - S2 - SEL EN'), right: words('D - VPLUS VMINUS GND') },
  SN74LVC1G175DBVR: { left: words('D CLK CLR_N'), right: words('Q VCC GND') },
  TLV803EA29DBZR: { left: words('VDD GND'), right: words('RESET_N') },
  LMK1C1104PWR: { left: words('CLKIN 1G'), right: words('Y0 - Y2 - Y3 - Y1 - VDD GND') },
  'ASE-24.576MHZ-LC-T': { left: words('ENABLE VDD'), right: words('OUT GND') },
};
const boxed = (part: Part, name: string, { left, right }: Sides): Drawing => {
  const rows = Math.max(left.length, right.length);
  const top = rows - 1;
  const longest = (names: readonly string[]) => Math.max(0, ...names.map(({ length }) => length));
  const half = Math.max(4, Math.ceil((longest(left) + longest(right)) * 0.5) + 1);
  const side = (names: readonly string[], x: number, where: Side) =>
    names.flatMap((pin, i) => (pin === '' ? [] : [pinOf(part, pin, [x, top - i * 2, where])]));
  const bounds = [-half, -top - 2, half, top + 2] as const;
  return {
    ...{ name, showsNames: true, prefix: 'U' },
    units: [
      {
        pins: [...side(left, -half - 2, 'L'), ...side(right, half + 2, 'R')],
        shapes: [box(bounds, 'background')],
        box: bounds,
      },
    ],
  };
};

const amplifier = (part: Part, letter: string): Unit => ({
  pins: [
    pinOf(part, `IN${letter}_N`, [-4, 2, 'L']),
    pinOf(part, `IN${letter}_P`, [-4, -2, 'L']),
    pinOf(part, `OUT${letter}`, [6, 0, 'R']),
  ],
  shapes: [
    line(
      [
        [-3, 4],
        [-3, -4],
        [4, 0],
        [-3, 4],
      ],
      'background',
    ),
    ...[
      line([
        [-4, 2],
        [-3, 2],
      ]),
      line([
        [-4, -2],
        [-3, -2],
      ]),
      line([
        [4, 0],
        [6, 0],
      ]),
    ],
    ...[
      line([
        [-2.6, 2],
        [-1.6, 2],
      ]),
      line([
        [-2.6, -2],
        [-1.6, -2],
      ]),
      line([
        [-2.1, -1.5],
        [-2.1, -2.5],
      ]),
    ],
  ],
  box: [-3, -4, 4, 4],
});
const supply = (part: Part, upper: string, lower: string): Unit => ({
  pins: [pinOf(part, upper, [0, 5, 'U']), pinOf(part, lower, [0, -5, 'D'])],
  shapes: [
    box([-1.5, -3, 1.5, 3], 'background'),
    line([
      [0, 5],
      [0, 3],
    ]),
    line([
      [0, -5],
      [0, -3],
    ]),
  ],
  box: [-1.5, -3, 1.5, 3],
});
const quad = (part: Part): Drawing => ({
  ...{ name: 'OPA1679', showsNames: false, prefix: 'U' },
  units: [
    ...['A', 'B', 'C', 'D'].map((letter) => amplifier(part, letter)),
    supply(part, 'VPLUS', 'VMINUS'),
  ],
});
const single = (part: Part): Drawing => ({
  ...{ name: 'OPA1677', showsNames: false, prefix: 'U' },
  units: [amplifier(part, ''), supply(part, 'VPLUS', 'VMINUS')],
});
/** One gate: high when both inputs are. */
const gate = (part: Part, nr: string): Unit => ({
  pins: [
    pinOf(part, `${nr}A`, [-5, 1, 'L']),
    pinOf(part, `${nr}B`, [-5, -1, 'L']),
    pinOf(part, `${nr}Y`, [5, 0, 'R']),
  ],
  shapes: [
    line([
      [1, 2],
      [-3, 2],
      [-3, -2],
      [1, -2],
    ]),
    [
      'arc',
      ['start', STEP, 2 * STEP],
      ['mid', 3 * STEP, 0],
      ['end', STEP, -2 * STEP],
      stroke(0.2),
      fill('none'),
    ],
    ...[
      line([
        [-5, 1],
        [-3, 1],
      ]),
      line([
        [-5, -1],
        [-3, -1],
      ]),
      line([
        [3, 0],
        [5, 0],
      ]),
    ],
  ],
  box: [-3, -2, 3, 2],
});
const gates = (part: Part): Drawing => ({
  ...{ name: 'SN74LVC08A', showsNames: false, prefix: 'U' },
  units: [...['1', '2', '3', '4'].map((nr) => gate(part, nr)), supply(part, 'VCC', 'GND')],
});
const buffer = (part: Part, nr: string): Unit => ({
  pins: [pinOf(part, `${nr}A`, [-4, 0, 'L']), pinOf(part, `${nr}Y`, [4, 0, 'R'])],
  shapes: [
    line([
      [-2, 2],
      [2, 0],
      [-2, -2],
      [-2, 2],
    ]),
    line([
      [-4, 0],
      [-2, 0],
    ]),
    line([
      [2, 0],
      [4, 0],
    ]),
    // The sign for an input that may be slow.
    line([
      [-1.7, -0.5],
      [-0.7, -0.5],
      [-0.7, 0.5],
      [-0.3, 0.5],
    ]),
  ],
  box: [-2, -2, 2, 2],
});
const buffers = (part: Part): Drawing => ({
  ...{ name: 'SN74LVC2G17', showsNames: false, prefix: 'U' },
  units: [buffer(part, '1'), buffer(part, '2'), supply(part, 'VCC', 'GND')],
});
/** At rest the arm touches the lower contact. */
const contact = (part: Part, half: string): Unit => ({
  pins: [
    pinOf(part, `ON_${half}`, [-4, 2, 'L']),
    pinOf(part, `REST_${half}`, [-4, -2, 'L']),
    pinOf(part, `ARM_${half}`, [4, 0, 'R']),
  ],
  shapes: [
    ...[
      line([
        [-4, 2],
        [-2, 2],
      ]),
      line([
        [-4, -2],
        [-2, -2],
      ]),
      line([
        [4, 0],
        [2, 0],
      ]),
    ],
    ...[
      dot(-1.7, 2, 0.3),
      dot(-1.7, -2, 0.3),
      dot(1.7, 0, 0.3),
      line([
        [1.5, -0.2],
        [-1.6, -1.6],
      ]),
    ],
  ],
  box: [-2, -2.5, 2, 2.5],
});
const relay = (part: Part): Drawing => ({
  ...{ name: 'G6K-2F-Y', showsNames: false, prefix: 'K' },
  units: [
    contact(part, 'A'),
    contact(part, 'B'),
    {
      pins: [pinOf(part, 'COIL_PLUS', [0, 4, 'U']), pinOf(part, 'COIL_MINUS', [0, -4, 'D'])],
      shapes: [
        ...[
          box([-2, -1.5, 2, 1.5], 'background'),
          line([
            [-1, -1.5],
            [1, 1.5],
          ]),
        ],
        ...[
          line([
            [0, 4],
            [0, 1.5],
          ]),
          line([
            [0, -4],
            [0, -1.5],
          ]),
        ],
      ],
      box: [-2, -1.5, 2, 1.5],
    },
  ],
});
const transistor = (part: Part): Drawing => ({
  ...{ name: 'MMBT3904', showsNames: false, prefix: 'Q' },
  units: [
    {
      pins: [
        pinOf(part, 'BASE', [-4, 0, 'L']),
        pinOf(part, 'COLLECTOR', [1, 4, 'U']),
        pinOf(part, 'EMITTER', [1, -4, 'D']),
      ],
      shapes: [
        ...[
          line([
            [-4, 0],
            [-1, 0],
          ]),
          line([
            [-1, 1.8],
            [-1, -1.8],
          ]),
        ],
        ...[
          line([
            [-1, 0.8],
            [1, 2],
            [1, 4],
          ]),
          line([
            [-1, -0.8],
            [1, -2],
            [1, -4],
          ]),
        ],
        line(
          [
            [1, -2],
            [0.1, -1.9],
            [0.5, -1.2],
            [1, -2],
          ],
          'outline',
        ),
      ],
      box: [-1, -2, 1.2, 2],
    },
  ],
});
/** From minus to the middle, and from the middle to plus. */
const diodePair = (part: Part): Drawing => {
  const diode = (y: number) => [
    line(
      [
        [-1, y - 0.8],
        [1, y - 0.8],
        [0, y + 0.8],
        [-1, y - 0.8],
      ],
      'background',
    ),
    line([
      [-1, y + 0.8],
      [1, y + 0.8],
    ]),
  ];
  return {
    ...{ name: 'BAT54S', showsNames: false, prefix: 'D' },
    units: [
      {
        pins: [
          pinOf(part, 'CATHODE', [0, 4, 'U']),
          pinOf(part, 'ANODE', [0, -4, 'D']),
          pinOf(part, 'MIDDLE', [-3, 0, 'L']),
        ],
        shapes: [
          line([
            [0, 4],
            [0, -4],
          ]),
          line([
            [-3, 0],
            [0, 0],
          ]),
          ...diode(1.8),
          ...diode(-1.8),
        ],
        box: [-1, -3, 1, 3],
      },
    ],
  };
};
const probe = (part: Part): Drawing => ({
  ...{ name: 'TEST_POINT', showsNames: false, prefix: 'TP' },
  units: [
    {
      pins: [pinOf(part, 'TEST', [-2, 0, 'L'])],
      shapes: [
        line([
          [-2, 0],
          [-0.7, 0],
        ]),
        dot(0, 0, 0.7),
      ],
      box: [-0.7, -0.7, 0.7, 0.7],
    },
  ],
});
const socket = ({ right = [], wide = [] }: Plugs, item: Item): Drawing => {
  const { pins } = item.part;
  const isRight = right.includes(item.name);
  const names = wide.includes(item.name) ? pins.flatMap((pin) => [pin, '']) : pins;
  const sides = { left: isRight ? names : [], right: isRight ? [] : names };
  return { ...boxed(item.part, `PLUG_${item.name}`, sides), prefix: 'J' };
};

const SPECIAL: Readonly<Record<string, (part: Part) => Drawing>> = {
  OPA1679IPWR: quad,
  OPA1677DBVR: single,
  SN74LVC08APWR: gates,
  SN74LVC2G17DBVR: buffers,
  'G6K-2F-Y DC4.5': relay,
  MMBT3904: transistor,
  BAT54SLT1G: diodePair,
  'Bare copper': probe,
};
export const drawingOf = (plugs: Plugs, item: Item): Drawing => {
  const { part } = item;
  if (item.name.startsWith('J')) return socket(plugs, item);
  const special = SPECIAL[part.number];
  if (special !== undefined) return special(part);
  const sides = SIDES[part.number];
  if (sides !== undefined) return boxed(part, part.number.replace(/[^A-Za-z0-9_.-]/g, '_'), sides);
  return simple(part);
};

const ANGLE: Readonly<Record<Side, number>> = { L: 0, R: 180, U: 270, D: 90 };
const LENGTH = (drawing: Drawing) => (drawing.showsNames ? 2 * STEP : 0);
const pinNode = (drawing: Drawing, { nr, name, kind, x, y, side }: Pin): Node => [
  ...['pin', kind, 'line'],
  ['at', x * STEP, y * STEP, ANGLE[side]],
  ['length', LENGTH(drawing)],
  ['name', text(name), effects(1.1)],
  ['number', text(nr), effects(1)],
];
const hiddenProperty = (name: string, value: string): Node => [
  ...['property', text(name), text(value), ['at', 0, 0, 0]],
  ['hide', 'yes'],
  effects(1.27),
];
const symbolNode = (name: Node, body: readonly Node[], isPower = false): Node => [
  ...['symbol', name],
  ...(isPower ? [['power', 'global']] : []),
  ...body,
  ['embedded_fonts', 'no'],
];
export const libraryNode = (drawing: Drawing, prefix = ''): Node =>
  symbolNode(text(`${prefix}${drawing.name}`), [
    ['pin_numbers', ['hide', drawing.showsNames ? 'no' : 'yes']],
    ['pin_names', ['offset', 0.5], ['hide', drawing.showsNames ? 'no' : 'yes']],
    ...[
      ['exclude_from_sim', 'no'],
      ['in_bom', 'yes'],
      ['on_board', 'yes'],
    ],
    ['property', text('Reference'), text(drawing.prefix), ['at', 0, 0, 0], effects(1.27)],
    ['property', text('Value'), text(drawing.name), ['at', 0, 0, 0], effects(1.27)],
    ...['Footprint', 'Datasheet', 'Description'].map((field) => hiddenProperty(field, '')),
    ...drawing.units.map(({ pins, shapes }, i) => [
      ...['symbol', text(`${drawing.name}_${String(i + 1)}_1`)],
      ...shapes,
      ...pins.map((pin) => pinNode(drawing, pin)),
    ]),
  ]);

const POWER_SHAPES: Readonly<Record<'ground' | 'supply' | 'flag', readonly Node[]>> = {
  ground: [
    line([
      [0, 0],
      [0, -1],
    ]),
    line([
      [-1, -1],
      [1, -1],
    ]),
    line([
      [-0.6, -1.4],
      [0.6, -1.4],
    ]),
    line([
      [-0.2, -1.8],
      [0.2, -1.8],
    ]),
  ],
  supply: [
    line([
      [0, 0],
      [0, 1],
    ]),
    line([
      [-0.8, 1],
      [0.8, 1],
    ]),
  ],
  flag: [
    line([
      [0, 0],
      [0, 1],
      [-0.8, 1.6],
      [0, 2.2],
      [0.8, 1.6],
      [0, 1],
    ]),
  ],
};
/** The sign for a supply. Every one with the same name is the same net, on all pages. */
export const powerNode = (net: string, prefix = ''): Node => {
  const isFlag = net === 'PWR_FLAG';
  const shape = net === 'GND' ? 'ground' : 'supply';
  return symbolNode(
    text(`${prefix}${net}`),
    [
      ...[
        ['pin_numbers', ['hide', 'yes']],
        ['pin_names', ['offset', 0], ['hide', 'yes']],
      ],
      ...[
        ['exclude_from_sim', 'no'],
        ['in_bom', 'no'],
        ['on_board', 'yes'],
      ],
      [
        ...['property', text('Reference'), text(isFlag ? '#FLG' : '#PWR'), ['at', 0, 0, 0]],
        ['hide', 'yes'],
        effects(1.27),
      ],
      ['property', text('Value'), text(net), ['at', 0, 2.5, 0], effects(1.27)],
      ...['Footprint', 'Datasheet', 'Description'].map((field) => hiddenProperty(field, '')),
      ['symbol', text(`${net}_0_1`), ...POWER_SHAPES[isFlag ? 'flag' : shape]],
      [
        ...['symbol', text(`${net}_1_1`)],
        [
          ...['pin', isFlag ? 'power_out' : 'power_in', 'line'],
          ...[
            ['at', 0, 0, 90],
            ['length', 0],
          ],
          ...[
            ['name', text(''), effects(1.27)],
            ['number', text('1'), effects(1.27)],
          ],
        ],
      ],
    ],
    !isFlag,
  );
};
