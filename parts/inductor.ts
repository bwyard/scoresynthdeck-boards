import { around, type Part, twoPads } from '../kit/part';
import { ENDS } from './shapes';

export const INDUCTOR: Part = {
  number: 'SRN4018-4R7M',
  sheet: 'https://www.bourns.com/docs/product-datasheets/srn4018.pdf',
  pins: ENDS,
  pads: twoPads(1.525, 1.5, 3.6),
  room: around(2.53, 2.25),
  kicad: 'Inductor_SMD/L_Bourns-SRN4018',
  height: 1.8,
};
