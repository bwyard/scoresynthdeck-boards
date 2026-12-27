import { around, type Part, twoPads } from '../kit/part';
import { ENDS } from './shapes';

/** Keeps the edges of the switching supply out of the wires. 60 ohm at 100 MHz, 0.02 ohm for the supply itself. Pads: page 5. */
export const FERRITE: Part = {
  number: 'MH2029-600Y',
  sheet: 'https://www.bourns.com/docs/product-datasheets/mh.pdf',
  pins: ENDS,
  pads: twoPads(1, 1, 1),
  room: around(1.75, 0.85),
  kicad: 'Inductor_SMD/L_0805_2012Metric',
  height: 1.1,
};
