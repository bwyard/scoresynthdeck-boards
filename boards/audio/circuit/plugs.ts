import { LINE_OHM } from './converters';
import { C, F, type Item, J, move, type Place, R } from '../../../kit/item';
import { TO_HEADPHONES } from './limits';
import { SN74CBTLV3245A } from '../../../parts/sn74cbtlv3245a';
import { SN74LVC08A } from '../../../parts/sn74lvc08a';
import { SN74LVC1G175 } from '../../../parts/sn74lvc1g175';
import { SN74LVC2G17 } from '../../../parts/sn74lvc2g17';
import { TLV803E } from '../../../parts/tlv803e';
import { TEST_POINT } from '../../../parts/test-point';

/** The plugs, what the Pi says and hears, and the four small chips that keep everything silent until it is meant. */

/**
 * On the lines that come from the Pi. Some of its contacts pull up with about 50 000 ohm when it starts, so this has to
 * be far below that.
 */
const PULL_DOWN_PI = 4_700;
const PULL_DOWN = 10_000;
const PULL_UP = 10_000;
/** The driver of the Pi looks at this one. See "The driver" in the doc. */
const STRAP = 1_000;
/** The Pi may be without power while this board has it. */
const READ_BACK = 1_000;

const TOP = 43.8;
const ROW = 28.2;
const inlet = (nr: number, name: string, y: number) =>
  R(`R10${String(nr)}`, LINE_OHM, [`PI_${name}`, `LINE_${name}`], [-51, y]);
/** Eight switches that let go when the board has no power. Both ways, so that a converter could make the clock. */
export const FROM_PI: readonly Item[] = [
  inlet(1, 'BCK', -4),
  inlet(2, 'LRCK', 0),
  inlet(3, 'DATA_MAIN', 4),
  inlet(4, 'DATA_HEAD', 6),
  inlet(5, 'DATA_AMP', 10),
  inlet(6, 'DATA_MODULES', 13.4),
  ...move(
    [-43, 6],
    [
      {
        name: 'U13',
        part: SN74CBTLV3245A,
        nets: {
          ...{ NC1: null, OE_N: 'GND', VCC: 'V3D', GND: 'GND' },
          ...{ A8: 'LINE_DATA_MODULES', B8: 'DATA_MODULES' },
          ...{ A1: 'PI_SCL', A2: 'PI_SDA', A3: 'LINE_DATA_AMP', A4: 'LINE_DATA_HEAD' },
          ...{ A5: 'LINE_DATA_MAIN', A6: 'LINE_LRCK', A7: 'LINE_BCK' },
          ...{ B1: 'SCL', B2: 'SDA', B3: 'DATA_AMP', B4: 'DATA_HEAD' },
          ...{ B5: 'DATA_MAIN', B6: 'LRCK', B7: 'BCK' },
        },
        at: [0, 0],
      },
      C('C1301', '100nF', ['V3D', 'GND'], [5.6, 2.9]),
      R('R1301', PULL_DOWN, ['LRCK', 'GND'], [5.6, -0.6]),
      R('R1302', PULL_DOWN, ['BCK', 'GND'], [5.6, -2.35]),
    ],
  ),
];

/** Two slow lines become fast ones. SN74LVC2G17 has no limit for how slow, and lets go when the board has no power. */
const buffers = (
  name: 'U18' | 'U19',
  nets: readonly [string, string, string, string],
  y: number,
) => {
  const [a, outA, b, outB] = nets;
  return [
    {
      name,
      part: SN74LVC2G17,
      nets: { '1A': a, '1Y': outA, '2A': b, '2Y': outB, VCC: 'V3D', GND: 'GND' },
      at: [-52.8, y] as const,
    },
    C(`C${name.slice(1)}01`, '100nF', ['V3D', 'GND'], [-56.2, y, 90]),
  ];
};
/**
 * POWER_SEEN is low while U10 has cut off the 5 V, and until 0.2 seconds after the 3.3 V are there. POWER_OK is the same
 * with a fast edge. It also clears ARMED. ARMED comes back when the Pi raises PI_MUTE_N again, and without it nothing can be
 * heard. The lines of the Pi are slow when it lets go of them, so they go through the buffers too.
 */
export const SILENCE: readonly Item[] = [
  ...buffers('U18', ['PI_MUTE_N', 'ASK_MUTE_N', 'PI_MAIN_ON', 'ASK_MAIN_ON'], 28.8),
  ...buffers('U19', ['PI_AMP_ON', 'ASK_AMP_ON', 'POWER_SEEN', 'POWER_OK'], 24.6),
  ...move(
    [-43, 20],
    [
      {
        name: 'U14',
        part: SN74LVC08A,
        nets: {
          ...{ '1A': 'ASK_MUTE_N', '1B': 'ARMED', '1Y': 'MUTE_N' },
          ...{ '2A': 'ASK_MAIN_ON', '2B': 'ARMED', '2Y': 'MAIN_ON' },
          ...{ '3A': 'ASK_AMP_ON', '3B': 'ARMED', '3Y': 'AMP_ON' },
          ...{ '4A': 'POWER_OK', '4B': 'POWER_OK', '4Y': 'SUPPLY_ON' },
          ...{ VCC: 'V3D', GND: 'GND' },
        },
        at: [0, 0],
      },
      C('C1401', '100nF', ['GND', 'V3D'], [1.9, 3.75]),
      R('R1401', PULL_DOWN, ['MUTE_N', 'GND'], [-5.65, -1.2]),
      R('R1402', PULL_DOWN, ['SUPPLY_ON', 'GND'], [-5.65, 1.2]),
    ],
  ),
  {
    name: 'U15',
    part: SN74LVC1G175,
    nets: {
      ...{ CLK: 'ASK_MUTE_N', D: 'V3D', Q: 'ARMED', CLR_N: 'POWER_OK', VCC: 'V3D', GND: 'GND' },
    },
    at: [-35.5, 17],
  },
  C('C1501', '100nF', ['V3D', 'GND'], [-31.6, 17]),
  {
    name: 'U16',
    part: TLV803E,
    nets: { RESET_N: 'POWER_SEEN', VDD: 'V3D', GND: 'GND' },
    at: [-35.5, 22.5],
  },
  C('C1601', '100nF', ['V3D', 'GND'], [-31.6, 22.5]),
  R('R1601', PULL_UP, ['POWER_SEEN', 'V3D'], [-31.6, 19.75]),
  R('R111', PULL_DOWN_PI, ['PI_MUTE_N', 'GND'], [-44.2, ROW, 90]),
  R('R112', PULL_DOWN_PI, ['PI_MAIN_ON', 'GND'], [-42.2, ROW, 90]),
  R('R113', PULL_DOWN_PI, ['PI_AMP_ON', 'GND'], [-40.2, ROW, 90]),
  R('R114', STRAP, ['INPUTS_THERE', 'GND'], [-38.2, ROW, 90]),
  R('R115', READ_BACK, ['ARMED', 'PI_ARMED'], [-36.2, ROW, 90]),
];

/**
 * Main for the headphones comes from behind the output amplifiers: filtered, and a fault in that cable cannot reach the
 * converter. It is there also while the relays are open.
 */
export const TO_BOARDS: readonly Item[] = [
  F('R205', TO_HEADPHONES.series, ['XLR_L_HOT_AMP', 'C_MAIN_L'], [-19, ROW, 90]),
  F('R206', TO_HEADPHONES.series, ['XLR_R_HOT_AMP', 'C_MAIN_R'], [-17, ROW, 90]),
];

/** What is printed next to each plug. */
export const USES = {
  J1: 'Pi, sound',
  J2: 'Pi, control',
  J3: '5 V in',
  J4: 'Microphone board',
  J5: 'XLR left',
  J6: 'XLR right',
  J7: 'Amp',
  J8: 'Headphone board',
  J9: 'Line in',
  J10: 'Module left',
  J11: 'Module right',
} as const;
/** Nothing in it can hurt: no supply, and a resistor in each line. */
const toModule = (name: string, place: 'A' | 'B', at: Place) => {
  const mod = (net: string) => `MOD_${place}_${net}`;
  // prettier-ignore
  return J(name, [
    mod('OUT_L'), mod('QUIET'), mod('OUT_R'), 'GND', mod('IN_L'), mod('QUIET'), mod('IN_R'), 'GND',
    mod('PULSE'), 'GND', mod('HERE_N'),
  ], at);
};
/** Each has another number of contacts, except the two XLR, which carry left and right, and the two for modules. */
export const PLUGS: readonly Item[] = [
  // prettier-ignore
  J('J1', [
    'GND', 'PI_BCK', 'GND', 'PI_LRCK', 'GND', 'PI_DATA_MAIN',
    'PI_DATA_HEAD', 'GND', 'PI_DATA_AMP', 'DATA_IN_1', 'DATA_IN_2', 'GND', 'PI_DATA_MODULES', 'GND',
  ], [-56.8, -15, 90]),
  // prettier-ignore
  J('J2', [
    'PI_SDA', 'GND', 'PI_SCL', 'PI_MUTE_N', 'PI_MAIN_ON', 'PI_AMP_ON', 'INPUTS_THERE', 'PI_ARMED', 'PI_PULSE',
  ], [-50.2, TOP]),
  J('J3', ['V5_PLUG', 'GND'], [-56.8, -34, 90]),
  J('J4', ['MIC_P', 'GND', 'MIC_N', 'GND', 'INSTRUMENT', 'GND'], [-4.8, TOP]),
  J('J5', ['XLR_L_HOT', 'GND', 'XLR_L_COLD'], [55.7, 7.5, 90]),
  J('J6', ['XLR_R_HOT', 'GND', 'XLR_R_COLD'], [55.7, -7, 90]),
  J('J7', ['AMP_TIP', 'GND', 'AMP_RING', 'GND'], [55.7, -22.5, 90]),
  // prettier-ignore
  J('J8', [
    'C_HEAD_L_P', 'C_HEAD_L_N', 'GND', 'C_HEAD_R_P', 'C_HEAD_R_N', 'GND',
    'C_MAIN_L', 'C_MAIN_R', 'GND', 'BUILT_IN',
  ], [-28.5, TOP]),
  J('J9', ['LINE_L', 'GND', 'LINE_R', 'GND', 'GND'], [11, TOP]),
  toModule('J10', 'A', [25, TOP]),
  toModule('J11', 'B', [55.7, 17.2, 90]),
].map((item) => ({ ...item, says: USES[item.name as keyof typeof USES] }));

type Probe = readonly [net: string, says: string];
/** In two columns, with the words on the right. */
const inColumns = (probes: readonly Probe[], [left, top]: Place, [wide, high]: Place) =>
  probes.map(([net, says], i): readonly [string, string, Place] => [
    ...([net, says] as const),
    [left + (i % 2) * wide, top - Math.floor(i / 2) * high],
  ]);
const SUPPLIES: readonly Probe[] = [
  ['V5_PLUG', '5 V in'],
  ['V5', '5 V'],
  ['V5_SWITCHER', '5 V sw'],
  ['GND', 'GND'],
  ['RAW_PLUS', '+7.5 V'],
  ['RAW_MINUS', '-7.5 V'],
  ['VPLUS', '+6 V'],
  ['VMINUS', '-6 V'],
  ['V3A', '3.3 A'],
  ['V3P', '3.3 P'],
  ['V3D', '3.3 D'],
  ['GND', 'GND'],
];
const LINES: readonly Probe[] = [
  ['BCK', 'BCK'],
  ['LRCK', 'LRCK'],
  ['CLOCK_SOURCE', 'CLK'],
  ['GND', 'GND'],
  ['DATA_MAIN', 'MAIN'],
  ['DATA_HEAD', 'HEAD'],
  ['DATA_AMP', 'AMP'],
  ['DATA_IN_1', 'IN 1'],
  ['DATA_IN_2', 'IN 2'],
  ['SDA', 'SDA'],
  ['SCL', 'SCL'],
  ['MUTE_N', 'MUTE'],
  ['MAIN_ON', 'XLR ON'],
  ['AMP_ON', 'AMP ON'],
  ['POWER_OK', 'PWR OK'],
  ['ARMED', 'ARMED'],
];
const OTHERS: readonly Probe[] = [
  ['CLOCK_ON', 'CLK ON'],
  ['SPARE', 'SPARE'],
  ['SUPPLY_ON', 'SUP ON'],
];
const AT_MODULES: readonly (readonly [string, string, Place])[] = [
  ['V3M', '3.3 M', [-28.4, 37.8]],
  ['DATA_MODULES', 'MOD', [-28.4, 34.8]],
  ['PULSE_A', 'PULSE', [-48.4, 33.2]],
  ['GUITAR', 'GUITAR', [24.6, 34]],
];
/** Each supply, each clock and each line with data can be reached with a probe, and the ground in three places. */
export const TESTS: readonly Item[] = [
  ...inColumns(SUPPLIES, [35.4, -20], [9.2, 2.9]),
  ...inColumns(LINES, [-33.4, 12.5], [8.4, 2.75]),
  ...inColumns(OTHERS, [-26.6, 24.6], [6.6, 3]),
  ...AT_MODULES,
].map(([net, says, at], i) => ({
  name: `TP${String(i + 1)}`,
  part: TEST_POINT,
  nets: { TEST: net },
  at,
  says,
}));
