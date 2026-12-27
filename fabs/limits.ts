import { AISLER } from './aisler';
import type { Fab } from './fab';
import { JLCPCB } from './jlcpcb';
import { OSH_PARK } from './osh-park';
import { PCBWAY } from './pcbway';

export const FABS: readonly Fab[] = [JLCPCB, PCBWAY, AISLER, OSH_PARK];

/** What our boards keep to, in mm. All four factories can make it, so the choice comes when a board is ordered. */
export const OURS = {
  ...{ track: 0.15, gap: 0.15, hole: 0.3, via: 0.6, ring: 0.15, edge: 0.4 },
  /** Between two holes, and from a hole to copper that does not belong to it. Room for a drill that is a little off. */
  ...{ holeToHole: 0.45, holeToCopper: 0.2 },
  /** Printed letters: how high, and how thick their lines are. */
  ...{ letter: 1, line: 0.15 },
} as const;

/** Smaller holes, only below the parts named here, because their maker draws them like that. */
export type Exception = Readonly<{
  parts: readonly string[];
  hole: number;
  via: number;
  why: string;
}>;
export const ringOf = ({ hole, via }: Pick<Exception, 'hole' | 'via'>) => (via - hole) / 2;
const EVEN = 1e-6;
/** Who can make a board that keeps to our limits, with these exceptions. */
export const makersFor = (exceptions: readonly Exception[]) =>
  FABS.filter(
    ({ track, hole, ring, edge }) =>
      track <= OURS.track &&
      edge <= OURS.edge &&
      [OURS, ...exceptions].every((holes) => hole <= holes.hole && ring <= ringOf(holes) + EVEN),
  );
