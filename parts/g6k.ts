import { around, type Pad, type Part } from '../kit/part';

export const G6K: Part = {
  number: 'G6K-2F-Y DC4.5',
  sheet: 'https://omronfs.omron.com/en_US/ecb/products/pdf/en-g6k.pdf',
  // At rest 3 touches 2, and 6 touches 7.
  pins: ['COIL_PLUS', 'REST_A', 'ARM_A', 'ON_A', 'ON_B', 'ARM_B', 'REST_B', 'COIL_MINUS'],
  pads: [3.8, 0.6, -1.6, -3.8].flatMap((y, i): readonly Pad[] => [
    [String(i + 1), -3.5, y, 1.8, 0.8],
    [String(8 - i), 3.5, y, 1.8, 0.8],
  ]),
  room: around(4.65, 5.25),
  kicad: 'Relay_SMD/Relay_DPDT_Omron_G6K-2F-Y',
  height: 5.4,
};
