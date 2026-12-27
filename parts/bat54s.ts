import { around, type Part } from '../kit/part';
import { SOT23 } from './shapes';

export const BAT54S: Part = {
  number: 'BAT54SLT1G',
  sheet: 'https://www.onsemi.com/download/data-sheet/pdf/bat54slt1-d.pdf',
  pins: ['ANODE', 'CATHODE', 'MIDDLE'],
  pads: SOT23,
  room: around(1.93, 1.7),
  kicad: 'Package_TO_SOT_SMD/SOT-23',
  height: 1.2,
};
