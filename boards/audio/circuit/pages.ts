import { type Page, type Placed, placing } from '../../../kit/board';
import { ITEMS } from './converter';

/** The drawing, page by page. */
const { chip, flat, upright, row } = placing(ITEMS);
type At = readonly [x: number, y: number];

/** The resistors in the lines of J1, each at the height of its contact. */
const LINES = [
  [1, 'BCK', 21],
  [2, 'LRCK', 29],
  [3, 'DATA_MAIN', 37],
  [4, 'DATA_HEAD', 41],
  [5, 'DATA_AMP', 49],
  [6, 'DATA_MODULES', 65],
] as const;
const pi: Page = {
  title: 'From and to the Pi',
  placed: [
    chip('J1', [22, 44]),
    ...LINES.map(([nr, net, y]) => flat(`R10${String(nr)}`, [nr === 4 ? 64 : 52, y], `PI_${net}`)),
    chip('U13', [104, 38]),
    upright('R1302', [140, 46]),
    upright('R1301', [152, 46]),
    upright('C1301', [178, 38]),
    chip('J2', [22, 98]),
    upright('R114', [60, 118]),
    chip('X1', [84, 96]),
    upright('C110', [64, 106]),
    upright('R1705', [70, 124]),
    chip('U17', [118, 100]),
    upright('C1701', [146, 116]),
    ...[90, 94, 98, 102].map((y, i) =>
      flat(`R170${String(i + 1)}`, [i % 2 === 0 ? 144 : 158, y], `CLOCK_${String(i + 1)}`),
    ),
    flat('R1706', [158, 86], 'CLOCK_1'),
  ],
  named: [
    'DATA_IN_1',
    'DATA_IN_2',
    'PI_MUTE_N',
    'PI_MAIN_ON',
    'PI_AMP_ON',
    'PI_ARMED',
    'PI_PULSE',
    'CLOCK_ON',
    'PI_SCL',
    'PI_SDA',
  ],
  notes: [
    [
      12,
      12,
      'The Pi makes both clocks at first. U13 lets go of all lines when this board has no power.',
    ],
    [64, 80, 'Our own clock, off until the program raises CLOCK_ON. Then U4 makes BCK and LRCK.'],
  ],
};
const silence: Page = {
  title: 'Silence until it is meant',
  placed: [
    chip('U16', [40, 24]),
    upright('R1601', [66, 20], 'POWER_SEEN'),
    upright('C1601', [20, 34]),
    chip('U19', [86, 25], 1),
    upright('R111', [40, 62]),
    chip('U18', [60, 56], 0),
    chip('U15', [104, 50]),
    upright('C1501', [126, 66]),
    chip('U14', [160, 24], 3),
    upright('R1402', [180, 32]),
    chip('U14', [160, 55], 0),
    upright('R1401', [180, 63]),
    upright('R112', [40, 92]),
    chip('U18', [60, 86], 1),
    chip('U14', [160, 85], 1),
    upright('R113', [40, 122]),
    chip('U19', [60, 116], 0),
    chip('U14', [160, 115], 2),
    flat('R115', [190, 98], 'ARMED'),
    chip('U14', [24, 142], 4),
    upright('C1401', [38, 142]),
    chip('U18', [60, 142], 2),
    upright('C1801', [78, 142]),
    chip('U19', [98, 142], 2),
    upright('C1901', [116, 142]),
  ],
  named: [],
  notes: [
    [
      ...([12, 12] as const),
      'POWER_SEEN is low while the 5 V are cut off (U10), and until 0.2 s after 3.3 V are there (U16).',
    ],
    [84, 40, 'ARMED: set when the Pi raises mute, cleared by every power fault.'],
  ],
};
const guarded: Page = {
  title: '5 V, and three times 3.3 V',
  placed: [
    chip('J3', [18, 30]),
    upright('D50', [38, 38]),
    upright('C1001', [56, 38]),
    upright('R1001', [72, 34], 'GUARD_LOW'),
    upright('R1002', [72, 46], 'GUARD_HIGH'),
    upright('R1003', [72, 58]),
    chip('U10', [98, 42]),
    upright('C1002', [122, 66]),
    upright('C1005', [134, 66]),
    upright('R1004', [146, 66]),
    flat('FB1', [130, 28], 'V5_GATED'),
    upright('R1005', [152, 34], 'GUARD_THERE'),
    upright('R1006', [152, 46]),
    upright('C1003', [170, 36]),
    upright('C1004', [196, 36]),
    upright('C1006', [222, 36]),
    ...([7, 8, 9] as const).flatMap((n, i) => [
      upright(`C${String(n)}01`, [18 + i * 68, 100]),
      chip(`U${String(n)}`, [38 + i * 68, 93]),
      upright(`C${String(n)}02`, [58 + i * 68, 100]),
    ]),
  ],
  named: ['POWER_SEEN'],
  wired: ['V5_PLUG', 'V5', 'V3A', 'V3P', 'V3D'],
  fed: ['V5_PLUG', 'V5', 'GND'],
  notes: [
    [
      ...([12, 12] as const),
      'U10 lets the 5 V in slowly, and cuts them off below 4.3 V, above 5.3 to 5.5 V, and above 1.03 to 1.39 A.',
    ],
    [12, 78, 'Analog, charge pumps and logic each have their own 3.3 V.'],
  ],
};
const switched: Page = {
  title: 'Plus and minus 7.5 V, switched',
  placed: [
    flat('FB2', [20, 24], 'V5'),
    upright('C1101', [32, 32]),
    upright('C1102', [44, 32]),
    flat('R1101', [58, 30], 'V5_SWITCHER'),
    upright('C1103', [68, 40]),
    chip('U11', [96, 46]),
    upright('C1106', [72, 78]),
    upright('C1108', [60, 78]),
    upright('C1109', [48, 78]),
    flat('L1', [128, 16], 'V5_SWITCHER'),
    flat('D60', [148, 24], 'BOOST_COIL'),
    upright('C1104', [196, 34]),
    upright('C1105', [208, 34]),
    upright('R1103', [164, 32], 'RAW_PLUS_FB'),
    upright('C1107', [178, 32], 'RAW_PLUS_FB'),
    upright('R1102', [164, 46]),
    upright('R1104', [146, 62], 'RAW_MINUS_FB'),
    upright('R1105', [146, 78], 'RAW_MINUS'),
    upright('C1110', [160, 78], 'RAW_MINUS'),
    upright('L2', [130, 104]),
    flat('D61', [150, 94], 'INVERT_COIL'),
    upright('C1111', [180, 102]),
    upright('C1112', [194, 102]),
  ],
  named: ['SUPPLY_ON'],
  wired: ['V5_SWITCHER', 'V5_QUIET', 'RAW_PLUS', 'RAW_MINUS'],
  fed: ['V5_SWITCHER', 'V5_QUIET', 'RAW_PLUS', 'RAW_MINUS'],
  notes: [
    [12, 12, 'Switches 1.4 million times in a second, all the time. The next page takes that out.'],
  ],
};
const clean: Page = {
  title: 'Plus and minus 6 V, clean',
  placed: [
    upright('C1201', [40, 40]),
    upright('C1203', [40, 66]),
    upright('C1202', [58, 54]),
    chip('U12', [86, 46]),
    upright('R1202', [118, 40], 'VPLUS_FB'),
    upright('C1206', [132, 40], 'VPLUS_FB'),
    upright('R1201', [118, 54]),
    upright('R1203', [118, 70], 'VMINUS_FB'),
    upright('R1204', [118, 86], 'VMINUS'),
    upright('C1207', [132, 86], 'VMINUS'),
    flat('D53', [86, 22], 'VPLUS'),
    flat('D54', [86, 84], 'RAW_MINUS'),
    upright('C1204', [152, 40]),
    upright('D51', [170, 40]),
    upright('C1205', [152, 100]),
    upright('D52', [170, 100]),
  ],
  named: [],
  wired: ['RAW_PLUS', 'RAW_MINUS', 'VPLUS', 'VMINUS'],
  notes: [
    [
      12,
      12,
      'D51 and D52 take what a mixer with 48 V sends back into the outputs. D53 and D54 lead it around U12.',
    ],
  ],
};

const dac = (n: 1 | 2 | 3 | 20, y: number): readonly Placed[] => {
  const nr = String(n);
  const c = (i: number) => `C${nr}0${String(i)}`;
  return [
    chip(`U${nr}`, [40, y]),
    upright(c(6), [70, y - 2], `DAC_${nr}_FLY_N`),
    ...row([c(1), c(7)], [84, y + 10]),
    ...row([c(2), c(3), c(4), c(5), c(8), c(9)], [108, y + 10]),
  ];
};
const HEAD = ['HEAD_L_P', 'HEAD_L_N', 'HEAD_R_N', 'HEAD_R_P'] as const;
const out: Page = {
  title: 'Converters out',
  paper: 'A3',
  placed: [
    ...[dac(1, 40), dac(2, 96), dac(3, 152)].flat(),
    ...HEAD.flatMap((net, i) => [
      flat(`R21${String(i + 1)}`, [212, 44 + i * 24], net),
      upright(`C21${String(i + 1)}`, [226, 48 + i * 24]),
    ]),
    flat('R205', [212, 144], 'XLR_L_HOT_AMP'),
    flat('R206', [212, 156], 'XLR_R_HOT_AMP'),
    chip('J8', [274, 90]),
  ],
  named: [
    ...['BCK', 'LRCK', 'MCLK_1', 'MCLK_2', 'MCLK_3', 'SDA', 'SCL', 'MUTE_N'],
    ...['DATA_MAIN', 'DATA_HEAD', 'DATA_AMP', 'XLR_L_HOT_AMP', 'XLR_R_HOT_AMP', 'BUILT_IN'],
    ...['MAIN_L_P', 'MAIN_L_N', 'MAIN_R_P', 'MAIN_R_N', 'AMP_L_N', 'AMP_R_N'],
    ...[...HEAD, ...HEAD.map((net) => `C_${net}`), 'C_MAIN_L', 'C_MAIN_R'],
  ],
  notes: [
    [
      ...([12, 12] as const),
      'The same chip three times, each with its own address: main 0x4d, headphones 0x4c, Amp 0x4e.',
    ],
    [
      204,
      28,
      'To the headphone board: its own channels, and Main from behind the output amplifiers.',
    ],
  ],
};

/** An input from another board: capacitor, resistor, and one that holds it at 0 V. */
const boardIn = (nr: number, net: string, y: number, from = net) => [
  // The one of the instrument is on the next page, in front of the switch.
  ...(from === net ? [upright(`R4${String(nr)}`, [44, y + 6])] : []),
  flat(`R4${String(nr + 10)}`, [58, y], from),
  flat(`C4${String(nr)}`, [78, y], `${net}_IN`),
  upright(`C4${String(nr + 10)}`, [90, y + 6]),
];
const lineTap = (nr: number, node: string, y: number) => [
  flat(`C4${String(nr)}`, [78, y], node),
  upright(`C4${String(nr + 10)}`, [90, y + 6]),
];
const input: Page = {
  title: 'Converter in',
  placed: [
    chip('J4', [22, 36]),
    ...boardIn(12, 'MIC_P', 22),
    ...boardIn(10, 'MIC_N', 36),
    ...boardIn(13, 'INSTRUMENT', 50, 'INSTRUMENT_PICKED'),
    ...boardIn(11, 'BUILT_IN', 66),
    ...lineTap(14, 'NORMAL_L', 82),
    ...lineTap(16, 'LOUD_L', 98),
    upright('R418', [68, 106]),
    ...lineTap(15, 'NORMAL_R', 122),
    ...lineTap(17, 'LOUD_R', 138),
    upright('R419', [68, 146]),
    chip('U4', [122, 76]),
    flat('R401', [160, 54], 'ADC_DATA_1'),
    flat('R402', [176, 58], 'ADC_DATA_2'),
    ...row(['C401'], [164, 92]),
    ...row(['C403', 'C407'], [178, 96]),
    ...row(['C402', 'C406', 'C404', 'C405', 'C408'], [164, 120]),
  ],
  named: [
    'BCK',
    'LRCK',
    'MCLK_4',
    'SDA',
    'SCL',
    'BUILT_IN',
    'CLOCK_ON',
    'INSTRUMENT',
    'INSTRUMENT_PICKED',
  ],
  notes: [
    [
      ...([12, 12] as const),
      'Four of these eight can be recorded at once. The next page has the switches in front of the lower four.',
    ],
  ],
};

const picks: Page = {
  title: 'What is heard',
  placed: [
    chip('J9', [20, 44]),
    upright('C418', [34, 54]),
    upright('C419', [44, 62]),
    flat('R414', [72, 28], 'LINE_L'),
    flat('R415', [72, 36], 'LINE_R'),
    flat('R416', [72, 44], 'LINE_L'),
    flat('R417', [72, 52], 'LINE_R'),
    chip('U22', [120, 43]),
    ...row(['C2201', 'C2202'], [164, 40]),
    upright('R2401', [50, 116]),
    flat('R2402', [62, 108], 'LINE_L'),
    upright('C2401', [72, 116]),
    chip('U24', [88, 106]),
    chip('U23', [140, 98]),
    upright('R413', [114, 82]),
    chip('U24', [30, 136], 1),
    ...row(['C2402', 'C2403', 'C2301', 'C2302'], [44, 136]),
  ],
  named: [
    ...['LINE_L', 'LINE_R', 'PICK_A', 'PICK_B', 'PICK_GUITAR', 'INSTRUMENT', 'INSTRUMENT_PICKED'],
    ...['TAP_NORMAL_L', 'TAP_NORMAL_R', 'TAP_LOUD_L', 'TAP_LOUD_R'],
  ],
  notes: [
    [
      ...([12, 12] as const),
      'At start Line in is heard. PICK_A puts the left module there instead, PICK_B the right one.',
    ],
    [
      ...([12, 88] as const),
      'With both on nothing else hangs on LINE_L. Then PICK_GUITAR makes it an input of a million ohm.',
    ],
  ],
};

type Leg = Readonly<{ amp: number; quad: string; nr: number; from: string; to: string }>;
/** One output from left to right: filter with amplifier, 50 ohm, two diodes, relay, 200 ohm. */
const leg = (
  { amp, quad, nr, from, to }: Leg,
  [socket, half]: readonly [number, 0 | 1],
  y: number,
) => {
  const s = String(socket);
  const line = y - 2;
  const part = (letter: string, i: number) => `${letter}${String(nr + i)}`;
  return [
    flat(part('R', 1), [26, line], from),
    upright(part('C', 1), [33, line + 6]),
    flat(part('R', 2), [41, line], `${to}_MID`),
    flat(part('R', 3), [56, line - 7], `${to}_SUM`),
    flat(part('C', 2), [56, line - 14], `${to}_SUM`),
    chip(quad, [56, y], amp),
    flat(part('R', 4), [72, y], `${to}_AMP`),
    chip(`D${s}${String(half + 1)}`, [90, y + 9]),
    chip(`K${s}`, [104, y + 2], half),
    flat(`R${s}8${String(half + 1)}`, [118, y + 2], `${to}_RELAY`),
  ];
};
const driver = (n: 1 | 2, line: string, [x, y]: At) => [
  flat(`R7${String(n)}1`, [x - 16, y], `${line}_ON`),
  upright(`R7${String(n)}2`, [x - 24, y + 6]),
  chip(`Q${String(n)}`, [x, y]),
];
const coil = (n: number, line: string, [x, y]: At) => [
  chip(`K${String(n)}`, [x, y], 2),
  upright(`D${String(n)}3`, [x + 18, y], `${line}_COIL`),
];
const main: Page = {
  title: 'Main out, two XLR',
  placed: [
    ...leg({ amp: 0, quad: 'U5', nr: 510, from: 'MAIN_L_N', to: 'XLR_L_HOT' }, [1, 0], 31),
    ...leg({ amp: 1, quad: 'U5', nr: 520, from: 'MAIN_L_P', to: 'XLR_L_COLD' }, [1, 1], 63),
    ...leg({ amp: 3, quad: 'U5', nr: 530, from: 'MAIN_R_N', to: 'XLR_R_HOT' }, [2, 0], 95),
    ...leg({ amp: 2, quad: 'U5', nr: 540, from: 'MAIN_R_P', to: 'XLR_R_COLD' }, [2, 1], 127),
    chip('J5', [150, 46]),
    chip('J6', [150, 112]),
    ...coil(1, 'MAIN', [158, 28]),
    ...coil(2, 'MAIN', [190, 28]),
    ...driver(1, 'MAIN', [198, 50]),
    chip('U5', [180, 84], 4),
    upright('C501', [196, 84]),
    upright('C502', [210, 84]),
  ],
  named: [],
  notes: [[92, 12, 'Four times the same. At rest each relay joins its socket to ground.']],
};
const amp: Page = {
  title: 'Amp out',
  placed: [
    ...leg({ amp: 0, quad: 'U6', nr: 610, from: 'AMP_L_N', to: 'AMP_TIP' }, [3, 0], 31),
    ...leg({ amp: 1, quad: 'U6', nr: 620, from: 'AMP_R_N', to: 'AMP_RING' }, [3, 1], 63),
    chip('J7', [150, 46]),
    ...coil(3, 'AMP', [186, 28]),
    ...driver(2, 'AMP', [190, 50]),
    chip('U6', [180, 84], 4),
    upright('C601', [196, 84]),
    upright('C602', [210, 84]),
  ],
  named: [],
  notes: [
    [92, 12, 'The same as the main outputs, with left on the tip and right on the ring.'],
    [40, 92, 'The other two amplifiers of U6 are on the page of the modules.'],
  ],
};
/** From a converter to both modules. */
const send = (amp: number, nr: number, [from, to]: readonly [string, string], y: number) => {
  const part = (letter: string, i: number) => `${letter}${String(nr + i)}`;
  return [
    flat(part('R', 1), [26, y - 2], from),
    upright(part('C', 1), [33, y + 4]),
    flat(part('R', 2), [41, y - 2], `${to}_MID`),
    flat(part('R', 3), [56, y - 9], `${to}_SUM`),
    flat(part('C', 2), [56, y - 16], `${to}_SUM`),
    chip('U21', [56, y], amp),
    flat(part('R', 4), [72, y], `${to}_AMP`),
  ];
};
type Heard = Readonly<{ quad: string; amp: number; nr: number; place: 'A' | 'B'; side: 'L' | 'R' }>;
/** From a module: the difference between its line and its quiet ground. */
const heard = ({ quad, amp, nr, place, side }: Heard, y: number) => {
  const part = (letter: string, i: number) => `${letter}${String(nr + i)}`;
  const to = `FROM_${place}_${side}`;
  return [
    flat(part('R', 3), [122, y - 2], `MOD_${place}_QUIET`),
    flat(part('R', 1), [110, y + 2], `MOD_${place}_IN_${side}`),
    upright(part('R', 2), [130, y + 10]),
    upright(part('C', 1), [140, y + 10]),
    chip(quad, [146, y], amp),
    flat(part('R', 4), [146, y - 9], `${to}_MINUS`),
    flat(part('C', 2), [146, y - 16], `${to}_MINUS`),
  ];
};
const atPlace = (nr: 27 | 28, place: 'A' | 'B', y: number) =>
  (
    [
      [1, 'SEND_L_SAFE'],
      [2, 'SEND_R_SAFE'],
      [4, `${place}_HERE_N`],
      [5, 'V3D'],
      [6, 'GND'],
    ] as const
  ).map(([n, net], i) => flat(`R${String(nr)}0${String(n)}`, [236, y + i * 8], net));
const modules: Page = {
  title: 'Sound of the modules',
  paper: 'A3',
  placed: [
    ...dac(20, 40),
    upright('C2601', [196, 50]),
    chip('U26', [216, 43]),
    upright('C2602', [236, 50]),
    ...row(['R2001', 'R2002', 'R2003'], [260, 50], 14),
    ...send(0, 2110, ['MOD_L_N', 'SEND_L'], 104),
    ...send(1, 2120, ['MOD_R_N', 'SEND_R'], 140),
    ...heard({ quad: 'U21', amp: 3, nr: 2130, place: 'A', side: 'L' }, 98),
    ...heard({ quad: 'U21', amp: 2, nr: 2140, place: 'A', side: 'R' }, 132),
    ...heard({ quad: 'U6', amp: 3, nr: 630, place: 'B', side: 'L' }, 166),
    ...heard({ quad: 'U6', amp: 2, nr: 640, place: 'B', side: 'R' }, 200),
    chip('U21', [30, 170], 4),
    ...row(['C2101', 'C2102'], [44, 170]),
    ...atPlace(27, 'A', 90),
    ...atPlace(28, 'B', 140),
    chip('J10', [290, 104]),
    chip('J11', [290, 154]),
    upright('R2501', [24, 206]),
    chip('U25', [44, 198], 0),
    chip('U25', [44, 212], 1),
    flat('R2703', [66, 198], 'PULSE_A'),
    flat('R2803', [66, 212], 'PULSE_B'),
    chip('U25', [92, 196], 2),
    upright('C2501', [92, 214]),
  ],
  named: [
    ...['BCK', 'LRCK', 'MCLK_20', 'SDA', 'SCL', 'MUTE_N', 'DATA_MODULES', 'SPARE'],
    ...['PICK_A', 'PICK_B', 'PICK_GUITAR', 'MOD_L_N', 'MOD_R_N', 'PI_PULSE'],
    ...['SEND_L_SAFE', 'SEND_R_SAFE', 'A_HERE_N', 'B_HERE_N'],
    ...['A', 'B'].flatMap((place) =>
      ['OUT_L', 'OUT_R', 'IN_L', 'IN_R', 'QUIET', 'PULSE', 'HERE_N'].map(
        (net) => `MOD_${place}_${net}`,
      ),
    ),
  ],
  notes: [
    [
      ...([12, 12] as const),
      'A fourth converter, 0x4f, with its own 3.3 V. Its spare contacts work the switches of the page before.',
    ],
    [
      112,
      76,
      'A is the module on the left, B the one on the right. Each is heard against its own quiet ground.',
    ],
  ],
};
const PROBES = ITEMS.filter(({ name }) => name.startsWith('TP'));
const tests: Page = {
  title: 'Test points',
  placed: PROBES.map(({ name }, i) =>
    chip(name, [44 + Math.floor(i / 12) * 64, 30 + (i % 12) * 8]),
  ),
  named: PROBES.map(({ nets }) => nets.TEST ?? ''),
  notes: [[12, 12, 'Bare copper for a probe.']],
};

export const PAGES: readonly Page[] = [
  ...[pi, silence, guarded, switched, clean],
  ...[out, input, picks, modules, main, amp, tests],
];
