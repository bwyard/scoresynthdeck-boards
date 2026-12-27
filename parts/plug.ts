import type { Part } from '../kit/part';

/** Place 0,0 is contact 1. */
export const plug = (pins: readonly string[]): Part => ({
  number: `B${String(pins.length)}B-PH-K-S`,
  // The page of the maker refuses programs. This is its sheet, at a shop that has the plugs.
  sheet: 'https://cdn.sparkfun.com/assets/0/e/f/7/2/ePH.pdf',
  pins,
  pads: pins.map((_, i) => [String(i + 1), i * 2, 0, 1.2, 1.75, 0.75] as const),
  room: [-2.45, -3.3, pins.length * 2 + 0.45, 2.2],
  kicad: `Connector_JST/JST_PH_B${String(pins.length)}B-PH-K_1x${String(pins.length).padStart(2, '0')}_P2.00mm_Vertical`,
  height: 8,
});
