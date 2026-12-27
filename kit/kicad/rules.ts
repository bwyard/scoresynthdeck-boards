import { type Exception, OURS, ringOf } from '../../fabs/limits';
import type { Board } from '../board';
import { type Node, text, write } from './text';

/**
 * Our limits, for KiCad. The settings of the project hold for the whole board, so they are as low as the finest exception.
 * The file with rules is stricter: our normal limits everywhere, and less only below the parts of an exception. KiCad ignores
 * a file with rules that it cannot read and says nothing, so `fabs/bad-board.ts` proves that it does read ours.
 */
type Holes = Pick<Exception, 'hole' | 'via'>;
const least = (exceptions: readonly Holes[], of: (holes: Holes) => number) =>
  Math.min(...[OURS, ...exceptions].map(of));
export const settingsOf = ({ exceptions = [] }: Board) => ({
  ...{ min_clearance: OURS.gap, min_track_width: OURS.track },
  ...{
    min_copper_edge_clearance: OURS.edge,
    min_through_hole_diameter: least(exceptions, ({ hole }) => hole),
  },
  min_via_diameter: least(exceptions, ({ via }) => via),
  min_via_annular_width: least(exceptions, ringOf),
  ...{ min_hole_clearance: OURS.holeToCopper, min_hole_to_hole: OURS.holeToHole },
  ...{ min_silk_clearance: 0, solder_mask_to_copper_clearance: 0 },
  ...{ min_text_height: OURS.letter, min_text_thickness: OURS.line },
});

type Limit = readonly [kind: string, mm: number];
const rule = (name: string, [kind, mm]: Limit, condition?: string): Node => [
  ...['rule', text(name)],
  ...(condition === undefined ? [] : [['condition', text(condition)]]),
  ['constraint', kind, ['min', `${String(Number(mm.toFixed(4)))}mm`]],
];
/** The names come back in what KiCad says. */
export const RULES = {
  ...{ wire: 'Our thinnest wire', gap: 'Our smallest gap', hole: 'Our smallest hole' },
  ...{ via: 'Our smallest via', ring: 'Our thinnest ring', edge: 'Our distance to the edge' },
} as const;
const fineRules = ({ parts, hole, via }: Exception): readonly Node[] => {
  const where = parts.map((part) => `A.memberOfFootprint('${part}')`).join(' || ');
  const name = `Fine holes below ${parts.join(', ')}`;
  return [
    rule(`${name}: hole`, ['hole_size', hole], where),
    rule(`${name}: ring`, ['annular_width', ringOf({ hole, via })], where),
  ];
};
/** Of two rules that both fit, KiCad takes the last one. */
export const rulesOf = ({ exceptions = [] }: Board) =>
  [
    ['version', 1],
    rule(RULES.wire, ['track_width', OURS.track]),
    rule(RULES.gap, ['clearance', OURS.gap]),
    rule(RULES.hole, ['hole_size', OURS.hole]),
    rule(RULES.via, ['via_diameter', OURS.via]),
    rule(RULES.ring, ['annular_width', OURS.ring]),
    rule(RULES.edge, ['edge_clearance', OURS.edge]),
    ...exceptions.flatMap(fineRules),
  ]
    .map((node) => `${write(node)}\n`)
    .join('');
