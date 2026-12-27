import { around, type Part, twoPads } from '../kit/part';

/**
 * A polymer capacitor. For a long life its maker wants less on it than its rated voltage: `share` of that, up to 105 °C.
 */
type Polymer = Part & Readonly<{ volt: number; share: number }>;
/**
 * Holds the 5 V steady, and takes the ringing out of the ferrites. Its first contact is plus. KEMET T2076 of 2026-12-03,
 * page 24: 100 uF, 10 V, 55 mOhm, 1.52 A of ripple, category 6. Page 33: 80 % in category 6. Page 36, table 2: pads of
 * case B, density level B.
 */
export const LARGE_CAPACITOR: Polymer = {
  number: 'T520B107M010ATE055',
  volt: 10,
  share: 0.8,
  sheet: 'https://content.kemet.com/datasheets/KEM_T2076_T52X-530.pdf',
  pins: ['PLUS', 'MINUS'],
  pads: twoPads(1.46, 1.8, 2.23),
  room: around(2.61, 1.75),
  kicad: 'Capacitor_Tantalum_SMD/CP_EIA-3528-21_Kemet-B',
  isPolar: true,
  height: 2.1,
};

/** Every one of its kind belongs in here: a test looks at what each gets. */
export const POLYMERS: readonly Polymer[] = [LARGE_CAPACITOR];
