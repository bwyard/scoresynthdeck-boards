import type { Pad } from '../kit/part';

/** Pads that more than one part has. */
/**
 * TI's pads, TLV803E SLVSES2J page 43. They reach further than those of onsemi for the BAT54S (Rev. 18 page 4) and stay
 * inside those for the MMBT3904 (Rev. 1.1.0 page 12), so one drawing is right for all three.
 */
export const SOT23: readonly Pad[] = [
  ['1', -1.05, 0.95, 1.3, 0.6],
  ['2', -1.05, -0.95, 1.3, 0.6],
  ['3', 1.05, 0, 1.3, 0.6],
];
export const SOT23_5: readonly Pad[] = [
  ['1', -1.3, 0.95, 1.1, 0.6],
  ['2', -1.3, 0, 1.1, 0.6],
  ['3', -1.3, -0.95, 1.1, 0.6],
  ['4', 1.3, -0.95, 1.1, 0.6],
  ['5', 1.3, 0.95, 1.1, 0.6],
];

/** The contacts of a part that can be put in either way round. */
export const ENDS = ['A', 'B'] as const;
