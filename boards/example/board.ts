import { type Board, type Page, placing } from '../../kit/board';
import { C, type Item, J, R, twoEnded } from '../../kit/item';
import { GREEN_LED } from '../../parts/led';
import { TPS7A2033 } from '../../parts/tps7a2033';

/**
 * The smallest board that has everything: a plug, a regulator, a light, wires and a ground plane. It is always complete, so
 * whoever starts a new board copies it, and a change of the kit is tried on it first. What it is for is in requirements.md.
 */
const IN: readonly Item[] = [{ ...J('J1', ['V5', 'GND'], [-16, -1, 90]), says: '5 V in' }];
const REGULATOR: readonly Item[] = [
  C('C1', '1uF', ['V5', 'GND'], [-5.5, 0.175, 270]),
  {
    ...{ name: 'U1', part: TPS7A2033, at: [-1, 0] },
    nets: { IN: 'V5', GND: 'GND', EN: 'V5', NC: null, OUT: 'V3' },
  },
  C('C2', '1uF', ['V3', 'GND'], [3.5, 0.175, 270]),
];
const LIGHT: readonly Item[] = [
  R('R1', 680, ['V3', 'LIGHT'], [7.5, 0.95]),
  twoEnded('D1', GREEN_LED, ['GND', 'LIGHT'], [12.5, 0.95, 180]),
];
const GROUPS = { Plug: IN, Regulator: REGULATOR, Light: LIGHT };

const { chip, flat, upright } = placing(Object.values(GROUPS).flat());
const PAGE: Page = {
  title: 'Supply and light',
  placed: [
    chip('J1', [22, 40]),
    upright('C1', [44, 46]),
    chip('U1', [66, 40]),
    upright('C2', [88, 46]),
    flat('R1', [102, 39], 'V3'),
    upright('D1', [116, 46], 'LIGHT'),
  ],
  named: [],
  fed: ['V5', 'GND'],
  notes: [[12, 12, 'The light shows that 3.3 V is there. It takes 2 mA.']],
};

export const BOARD: Board = {
  project: 'example-board',
  title: 'Example board: regulator and light',
  about: 'Boards of the synth deck',
  revision: '0.1',
  state: 'Not built and not measured.',
  size: { width: 40, height: 28 },
  layers: 2,
  holes: { diameter: 2.7, x: 16.5, y: 10.5 },
  marks: [
    [-11, -10],
    [11, 10],
    [11, -10],
  ],
  groups: GROUPS,
  supplies: ['GND', 'V5', 'V3'],
  pages: [PAGE],
  welcome: [
    [20, 16, 'The smallest board that has everything: a plug, a regulator, a light.'],
    [20, 21, 'Made from the code in the folder boards/example.'],
  ],
  stamp: { at: [0, -7], size: 1.5 },
  tracks: [
    {
      ...{ net: 'V5', layer: 'F.Cu', width: 0.5 },
      points: [
        [-16, -1],
        [-9, -1],
        [-7.05, 0.95],
        [-2.3, 0.95],
      ],
    },
    {
      ...{ net: 'V5', layer: 'F.Cu', width: 0.25 },
      points: [
        [-4, 0.95],
        [-4, -0.95],
        [-2.3, -0.95],
      ],
    },
    {
      ...{ net: 'V3', layer: 'F.Cu', width: 0.4 },
      points: [
        [0.3, 0.95],
        [6.675, 0.95],
      ],
    },
    {
      ...{ net: 'LIGHT', layer: 'F.Cu', width: 0.25 },
      points: [
        [8.325, 0.95],
        [11.7, 0.95],
      ],
    },
    // Short ways to the ground on the other side.
    ...(
      [
        [-5.5, -0.6, -5.5, -1.9],
        [-2.3, 0, -1, 0],
        [3.5, -0.6, 3.5, -1.9],
        [13.3, 0.95, 13.3, -0.6],
      ] as const
    ).map(([x, y, toX, toY]) => ({
      ...({ net: 'GND', layer: 'F.Cu', width: 0.4 } as const),
      points: [[x, y] as const, [toX, toY] as const],
    })),
  ],
  vias: (
    [
      [-5.5, -1.9],
      [-1, 0],
      [3.5, -1.9],
      [13.3, -0.6],
    ] as const
  ).map((at) => ({ net: 'GND', at })),
  areas: [{ net: 'GND', layer: 'B.Cu' }],
};
