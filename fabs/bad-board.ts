import { type Board, type Page, placing } from '../kit/board';
import { type Item, R } from '../kit/item';
import { RULES } from '../kit/kicad/rules';

/**
 * A board on which everything is wrong, each thing in its own place. KiCad ignores a file with rules that has a wrong word in
 * it, and says that all is well. So `kit/checks/bad.ts` has KiCad look at this board, and fails when it does NOT complain.
 * Never order it.
 */
const PARTS: readonly Item[] = [
  R('R1', 1000, ['A', 'B'], [-12, 8]),
  // In the room of the one before.
  R('R2', 1000, ['A', 'B'], [-12, 7.2]),
  R('R3', 1000, ['A', 'B'], [0, 8]),
  R('R4', 1000, ['A', 'B'], [12, 8]),
];
const { flat } = placing(PARTS);
const PAGE: Page = {
  title: 'All wrong',
  placed: PARTS.map(({ name }, i) => flat(name, [30, 20 + i * 8], 'A')),
  named: ['A', 'B'],
  notes: [],
};
const line = (
  [net, width]: readonly [string, number],
  points: NonNullable<Board['tracks']>[number]['points'],
) => ({ ...({ layer: 'F.Cu' } as const), net, width, points });

export const BAD_BOARD: Board = {
  project: 'bad-board',
  title: 'Everything is wrong here',
  about: 'A test of our rules',
  revision: '0',
  state: 'Never order it.',
  size: { width: 40, height: 30 },
  layers: 4,
  holes: { diameter: 2.7, x: 16, y: 11 },
  marks: [],
  groups: { All: PARTS },
  supplies: [],
  pages: [PAGE],
  welcome: [],
  // Too small to be printed.
  stamp: { at: [0, -12], size: 0.5 },
  tracks: [
    // Too thin.
    line(
      ['A', 0.1],
      [
        [-10, 3],
        [-6, 3],
      ],
    ),
    // Too close to each other.
    line(
      ['A', 0.2],
      [
        [-10, 0],
        [-6, 0],
      ],
    ),
    line(
      ['B', 0.2],
      [
        [-10, -0.3],
        [-6, -0.3],
      ],
    ),
    // Too close to the edge.
    line(
      ['A', 0.2],
      [
        [-5, -14.7],
        [5, -14.7],
      ],
    ),
    // From one net into the other.
    line(
      ['A', 0.2],
      [
        [-0.825, 8],
        [0.825, 8],
      ],
    ),
    // Too close to the hole of a screw.
    line(
      ['A', 0.2],
      [
        [14.45, -14],
        [14.45, -8],
      ],
    ),
  ],
  vias: [
    // A small hole, little copper, and a thin ring.
    { net: 'A', at: [2, 3], hole: 0.2, copper: 0.6 },
    { net: 'A', at: [5, 3], hole: 0.15, copper: 0.5 },
    { net: 'A', at: [8, 3], hole: 0.4, copper: 0.6 },
    // Two holes that touch each other, nearly.
    { net: 'A', at: [2, 0] },
    { net: 'A', at: [2.65, 0] },
  ],
  // Two areas in one place: the second one has nothing left.
  areas: [
    { net: 'A', layer: 'In1.Cu' },
    { net: 'B', layer: 'In1.Cu' },
  ],
};

/** What KiCad has to say about it: the kind, and words that have to be in it. */
type Complaint = readonly [kind: string, words: string];
/** Only when it reads our file with rules. */
export const BY_RULE: readonly Complaint[] = [
  ['track_width', RULES.wire],
  ['clearance', RULES.gap],
  ['drill_out_of_range', RULES.hole],
  ['via_diameter', RULES.via],
  ['annular_width', RULES.ring],
  ['copper_edge_clearance', RULES.edge],
];
const SETTINGS = 'board setup constraints';
/** Without that file, from the settings of the project. */
export const BY_SETTING: readonly Complaint[] = [
  // KiCad's own usual gap comes before that of the settings.
  ...BY_RULE.map(([kind]) => [kind, kind === 'clearance' ? 'clearance 0.2000' : SETTINGS] as const),
  ['hole_clearance', SETTINGS],
  ['hole_to_hole', SETTINGS],
  ['text_height', SETTINGS],
  ['text_thickness', SETTINGS],
];
/** What KiCad always looks at, as long as nobody switches it off. */
export const ALWAYS: readonly Complaint[] = [
  ...(
    ['shorting_items', 'courtyards_overlap', 'unconnected_items', 'solder_mask_bridge'] as const
  ).map((kind) => [kind, ''] as const),
  ...(['track_dangling', 'via_dangling', 'isolated_copper'] as const).map(
    (kind) => [kind, ''] as const,
  ),
];
