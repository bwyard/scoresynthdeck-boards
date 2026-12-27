import { around, type Part } from '../kit/part';

export const TEST_POINT: Part = {
  number: 'Bare copper',
  sheet: '',
  pins: ['TEST'],
  pads: [['1', 0, 0, 1.5, 1.5]],
  room: around(1.25, 1.25),
  kicad: 'TestPoint/TestPoint_Pad_1.5x1.5mm',
  height: 0,
};
