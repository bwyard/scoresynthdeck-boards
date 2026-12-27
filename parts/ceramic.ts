import { around, type Part, twoPads } from '../kit/part';
import { ENDS } from './shapes';

const C0G = 'https://content.kemet.com/datasheets/KEM_C1003_C0G_SMD.pdf';
/** The page of the maker shows how much each one loses under voltage. `limits.ts` counts with that. */
const samsung = (number: string) => `https://product.samsungsem.com/mlcc/${number.slice(0, -1)}.do`;
type Shape = Pick<Part, 'pads' | 'room' | 'kicad' | 'height'>;
const SHAPES = {
  '0603': {
    pads: twoPads(0.775, 0.9, 0.95),
    room: around(1.48, 0.73),
    kicad: 'Capacitor_SMD/C_0603_1608Metric',
    height: 0.95,
  },
  '0805': {
    pads: twoPads(0.95, 1, 1.45),
    room: around(1.7, 0.98),
    kicad: 'Capacitor_SMD/C_0805_2012Metric',
    height: 1.45,
  },
  '1206': {
    pads: twoPads(1.475, 1.15, 1.8),
    room: around(2.3, 1.15),
    kicad: 'Capacitor_SMD/C_1206_3216Metric',
    height: 1.8,
  },
  '1210': {
    pads: twoPads(1.475, 1.15, 2.7),
    room: around(2.3, 1.6),
    kicad: 'Capacitor_SMD/C_1210_3225Metric',
    height: 2.8,
  },
} as const satisfies Record<string, Shape>;
type Capacitor = Part & Readonly<{ kind: 'C0G' | 'X7R'; size: keyof typeof SHAPES; volt: number }>;
const c0g = (number: string): Capacitor => ({
  ...{ number, sheet: C0G, pins: ENDS, ...SHAPES['0603'] },
  ...{ kind: 'C0G', size: '0603', volt: 50 },
});
const x7r = (number: string, size: keyof typeof SHAPES, volt: number): Capacitor => ({
  ...{ number, sheet: samsung(number), pins: ENDS, ...SHAPES[size] },
  ...{ kind: 'X7R', size, volt },
});
/** C0G keeps its value under voltage, so those are in the way of the sound. X7R does not, so those are chosen large. */
export const CAPACITORS = {
  '10pF': c0g('C0603C100J5GACTU'),
  '100pF': c0g('C0603C101J5GACTU'),
  '150pF': c0g('C0603C151J5GACTU'),
  '330pF': c0g('C0603C331J5GACTU'),
  '470pF': c0g('C0603C471J5GACTU'),
  '1000pF': c0g('C0603C102J5GACTU'),
  '4.7nF': x7r('CL10B472KB8NNNC', '0603', 50),
  '10nF': x7r('CL10B103KB8NNNC', '0603', 50),
  '100nF': x7r('CL10B104KB8NNNC', '0603', 50),
  '220nF': x7r('CL10B224KA8NNNC', '0603', 25),
  '1uF': x7r('CL10B105KA8NNNC', '0603', 25),
  '2.2uF': x7r('CL10B225KP8NNNC', '0603', 10),
  '4.7uF': x7r('CL21B475KAFNNNE', '0805', 25),
  '10uF': x7r('CL21B106KOQNNNE', '0805', 16),
  '10uF 25V': x7r('CL31B106KAHNNNE', '1206', 25),
  '22uF 25V': x7r('CL32B226KAJNNNE', '1210', 25),
} as const;
export type Farad = keyof typeof CAPACITORS;
