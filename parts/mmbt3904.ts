import { around, type Part } from '../kit/part';
import { SOT23 } from './shapes';

export const MMBT3904: Part = {
  number: 'MMBT3904',
  sheet: 'https://www.onsemi.com/download/data-sheet/pdf/pzt3904-d.pdf',
  pins: ['BASE', 'EMITTER', 'COLLECTOR'],
  pads: SOT23,
  room: around(1.93, 1.7),
  kicad: 'Package_TO_SOT_SMD/SOT-23',
  height: 1.2,
};
