import { around, corners, cross, type Pad, type Part, windows } from '../kit/part';

/** Six on each side, the first one top left, against the clock. */
const sixASide = (): readonly Pad[] =>
  Array.from({ length: 24 }, (_, i): Pad => {
    const [pin, along, x] = [String(i + 1), 1.25 - (i % 6) * 0.5, 1.9];
    const [long, short] = [0.6, 0.25];
    if (i < 6) return [pin, -x, along, long, short];
    if (i < 12) return [pin, -along, -x, short, long];
    if (i < 18) return [pin, x, -along, long, short];
    return [pin, along, x, short, long];
  });
export const TPS65130: Part = {
  number: 'TPS65130RGER',
  sheet: 'https://www.ti.com/lit/ds/symlink/tps65130.pdf',
  // prettier-ignore
  pins: [
    'INP_1', 'PGND_2', 'PGND_3', 'VIN', 'INN_5', 'INN_6',
    'BSW', 'ENP', 'PSP', 'ENN', 'PSN', 'NC12',
    'OUTN_13', 'OUTN_14', 'VNEG', 'FBN', 'VREF', 'CN',
    'AGND', 'NC20', 'CP', 'FBP', 'VPOS', 'INP_24', 'PLATE',
  ],
  pads: [...sixASide(), ['25', 0, 0, 2.45, 2.45]],
  room: around(2.63, 2.63),
  kicad: 'Package_DFN_QFN/VQFN-24-1EP_4x4mm_P0.5mm_EP2.45x2.45mm',
  kinds: {
    input: ['ENP', 'PSP', 'ENN', 'PSN', 'FBN', 'FBP'],
    power_in: ['VIN', 'INN_5', 'INN_6', 'AGND', 'PGND_2', 'PGND_3'],
  },
  plate: { windows: windows(corners(0.64), [0.54, 0.54]), vias: cross(0.975) },
  height: 1,
};
