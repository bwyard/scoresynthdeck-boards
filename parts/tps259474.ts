import { around, type Part, windows } from '../kit/part';

/**
 * Lets the 5 V in slowly, and cuts them off when there is too little, too much, or too much current. SLVSFC9C pages 5
 * and 6 (contacts), 72 to 74 (package RPW0010A, copper and solder). KiCad has no footprint for it.
 */
export const TPS259474: Part = {
  number: 'TPS259474ARPWR',
  sheet: 'https://www.ti.com/lit/ds/symlink/tps25947.pdf',
  pins: ['ENUV', 'OVLO', 'PG', 'PGTH', 'IN', 'OUT', 'DVDT', 'GND', 'ILM', 'ITIMER'],
  pads: [
    ['1', -0.9, 0.7, 0.6, 0.3],
    ['2', -0.9, 0.225, 0.6, 0.25],
    ['3', -0.9, -0.225, 0.6, 0.25],
    ['4', -0.9, -0.7, 0.6, 0.3],
    ['5', -0.25, 0, 0.3, 2.4],
    ['6', 0.25, 0, 0.3, 2.4],
    ['7', 0.9, -0.7, 0.6, 0.3],
    ['8', 0.9, -0.225, 0.6, 0.25],
    ['9', 0.9, 0.225, 0.6, 0.25],
    ['10', 0.9, 0.7, 0.6, 0.3],
  ],
  legs: [
    ['1', -0.725, 0.875, 0.25, 0.65],
    ['4', -0.725, -0.875, 0.25, 0.65],
    ['7', 0.725, -0.875, 0.25, 0.65],
    ['10', 0.725, 0.875, 0.25, 0.65],
  ],
  bars: {
    pins: ['5', '6'],
    windows: windows(
      [
        [-0.25, 0.63],
        [-0.25, -0.63],
        [0.25, 0.63],
        [0.25, -0.63],
      ],
      [0.14, 0.53],
    ),
  },
  room: around(1.6, 1.6),
  kicad: 'Own/Texas_RPW0010A_VQFN-HR-10_2x2mm',
  kinds: {
    input: ['ENUV', 'OVLO', 'PGTH'],
    open_collector: ['PG'],
    power_in: ['IN', 'GND'],
    power_out: ['OUT'],
  },
  height: 1,
};
