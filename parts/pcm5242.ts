import { around, corners, cross, type Pad, type Part, windows } from '../kit/part';

/** The PCM5242: eight on each side, the first one top left, against the clock. */
const fourSides = (): readonly Pad[] =>
  Array.from({ length: 32 }, (_, i): Pad => {
    const [pin, along, x] = [String(i + 1), 1.75 - (i % 8) * 0.5, 2.4];
    const [long, short] = [0.6, 0.25];
    if (i < 8) return [pin, -x, along, long, short];
    if (i < 16) return [pin, -along, -x, short, long];
    if (i < 24) return [pin, x, -along, long, short];
    return [pin, along, x, short, long];
  });
/**
 * Do not "correct" the contacts for I2C. They are those of the table on pages 4 and 5 (SDA 17, SCL 18, ADR2 22, ADR1 32), of
 * the circuit on page 60 and of the evaluation board (SLAU592A page 7). Table 38 on page 57 has the numbers of another
 * package (11, 12, 16, 24), and is wrong for this one.
 */
export const PCM5242: Part = {
  number: 'PCM5242RHBR',
  sheet: 'https://www.ti.com/lit/ds/symlink/pcm5242.pdf',
  // prettier-ignore
  pins: [
    'XSMT', 'LDOO', 'DGND', 'DVDD', 'CPVDD', 'CAPP', 'CPGND', 'CAPM',
    'VNEG', 'OUTLP', 'OUTLN', 'OUTRN', 'OUTRP', 'AVDD', 'AGND', 'VCOM',
    'SDA', 'SCL', 'GPIO5', 'GPIO4', 'GPIO3', 'ADR2', 'MODE1', 'MODE2',
    'GPIO6', 'SCK', 'BCK', 'DIN', 'NC29', 'NC30', 'LRCK', 'ADR1', 'PLATE',
  ],
  pads: [...fourSides(), ['33', 0, 0, 3.45, 3.45]],
  room: around(3.13, 3.13),
  kicad: 'Package_DFN_QFN/Texas_RHB0032E_VQFN-32-1EP_5x5mm_P0.5mm_EP3.45x3.45mm',
  kinds: {
    input: ['XSMT', 'SCL', 'ADR1', 'ADR2', 'MODE1', 'MODE2', 'SCK', 'DIN'],
    bidirectional: ['SDA', 'BCK', 'LRCK', 'GPIO3', 'GPIO4', 'GPIO5', 'GPIO6'],
    output: ['OUTLP', 'OUTLN', 'OUTRN', 'OUTRP'],
    power_in: ['AVDD', 'CPVDD', 'DVDD', 'AGND', 'CPGND', 'DGND'],
  },
  plate: { windows: windows(corners(0.845), [0.745, 0.745]), vias: cross(1.475) },
  height: 1,
};
