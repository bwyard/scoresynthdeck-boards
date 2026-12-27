import { C, F, type Item, move, type Place, R } from '../../../kit/item';
import { FROM_BOARD_OHM, INPUT_FILTER, INSTRUMENT, LINE_IN, TO_HEADPHONES } from './limits';
import { LMK1C1104 } from '../../../parts/lmk1c1104';
import { OSCILLATOR } from '../../../parts/oscillator';
import { PCM1865 } from '../../../parts/pcm1865';
import { PCM5242 } from '../../../parts/pcm5242';

/** Keeps the edges of the clocks from ringing. The usual value, to be looked at on the first board. */
export const LINE_OHM = 33;
/** Between the converter and the Pi. When the Pi has no power this keeps the current into its contacts below 15 mA. */
const TO_PI = 220;
/** Keeps an input at 0 V while its plug is empty. */
const EMPTY = 100_000;

type Dac = Readonly<{
  nr: 1 | 2 | 3 | 20;
  data: string;
  /** Address: 0x4c, and ADR1 adds 1 and ADR2 adds 2. */
  adr1: 'V3D' | 'GND';
  adr2: 'V3D' | 'GND';
  /** Left +, left -, right -, right +. */
  out: readonly (string | null)[];
  /** Its analog supply, when it does not share that of the others. */
  supply?: string;
  /** Its spare contacts. Open when nobody needs them. */
  picks?: Readonly<Record<'GPIO3' | 'GPIO4' | 'GPIO5' | 'GPIO6', string>>;
  at: Place;
}>;
const OPEN = { GPIO3: null, GPIO4: null, GPIO5: null, GPIO6: null };
/** The capacitors are those of SLASE12A figure 80 (page 60), and of table 45 (page 62) for LDOO. */
export const dac = ({ nr, data, adr1, adr2, out, supply, picks, at }: Dac): readonly Item[] => {
  const n = String(nr);
  const [analog, pumps] = [supply ?? 'V3A', supply ?? 'V3P'];
  const [OUTLP = null, OUTLN = null, OUTRN = null, OUTRP = null] = out;
  return move(at, [
    {
      name: `U${n}`,
      part: PCM5242,
      nets: {
        ...{ OUTLP, OUTLN, OUTRN, OUTRP, ADR1: adr1, ADR2: adr2 },
        ...{ BCK: 'BCK', LRCK: 'LRCK', DIN: data, SCK: `MCLK_${n}` },
        ...{ SDA: 'SDA', SCL: 'SCL', XSMT: 'MUTE_N' },
        ...{ AVDD: analog, CPVDD: pumps, DVDD: 'V3D', AGND: 'GND', CPGND: 'GND', DGND: 'GND' },
        ...{ LDOO: `DAC_${n}_LDO`, CAPP: `DAC_${n}_FLY_P`, CAPM: `DAC_${n}_FLY_N` },
        VNEG: `DAC_${n}_NEG`,
        // I2C, and the outputs around 0 V.
        ...{ MODE1: 'GND', MODE2: 'V3D', VCOM: 'GND', PLATE: 'GND' },
        ...{ ...(picks ?? OPEN), NC29: null, NC30: null },
      },
      at: [0, 0],
    },
    C(`C${n}01`, '100nF', ['GND', `DAC_${n}_LDO`], [-4.9, 2.9]),
    C(`C${n}02`, '100nF', ['GND', 'V3D'], [-4.9, 1.15]),
    C(`C${n}03`, '10uF', ['GND', 'V3D'], [-8.4, 2]),
    C(`C${n}04`, '100nF', ['GND', pumps], [-4.9, -0.6]),
    C(`C${n}05`, '2.2uF', ['GND', pumps], [-8.2, -0.1]),
    C(`C${n}06`, '2.2uF', [`DAC_${n}_FLY_N`, `DAC_${n}_FLY_P`], [-4.15, -3.1, 90]),
    C(`C${n}07`, '2.2uF', ['GND', `DAC_${n}_NEG`], [-2.4, -4.9, 90]),
    C(`C${n}08`, '100nF', ['GND', analog], [1.1, -4.9, 90]),
    C(`C${n}09`, '10uF', ['GND', analog], [3.1, -5.1, 90]),
  ]);
};
export const DACS: readonly Item[] = [
  ...dac({
    ...{ nr: 1, data: 'DATA_MAIN', adr1: 'V3D', adr2: 'GND', at: [3.25, 4, 90] },
    out: ['MAIN_L_P', 'MAIN_L_N', 'MAIN_R_N', 'MAIN_R_P'],
  }),
  ...dac({
    ...{ nr: 2, data: 'DATA_HEAD', adr1: 'GND', adr2: 'GND', at: [-14, 4, 90] },
    out: ['HEAD_L_P', 'HEAD_L_N', 'HEAD_R_N', 'HEAD_R_P'],
  }),
  ...dac({
    ...{ nr: 3, data: 'DATA_AMP', adr1: 'GND', adr2: 'V3D', at: [3, -12, 90] },
    out: [null, 'AMP_L_N', 'AMP_R_N', null],
  }),
];

/** Heights of the small capacitors, the large ones, the resistors, and what is at the plugs. */
const ROWS = [5.95, 9.38, 12.81, 16.02] as const;
const columnAt = (i: number) => -7.6 + i * 2.25;
type InputFilter = (typeof INPUT_FILTER)[keyof typeof INPUT_FILTER];
/** At the contact of the converter: a small capacitor against radio, and a large one that keeps its own voltage apart. */
const atPin = (n: number, [pin, node]: readonly [string, string], small: InputFilter) => [
  C(`C4${String(n + 10)}`, small, ['GND', pin], [columnAt(n - 10), ROWS[0], 90]),
  C(`C4${String(n)}`, '10uF', [pin, node], [columnAt(n - 10), ROWS[1], 90]),
];
/** One of the two contacts for each side of Line in. The resistor in front is in `modules.ts`, before the switches. */
const lineTap = (n: number, [node, pin]: readonly [string, string]) =>
  atPin(n, [pin, node], INPUT_FILTER[node.startsWith('LOUD') ? 'loud' : 'normal']);
type FromBoard = Readonly<{ name: string; pin: string; from?: string; ohm?: number }>;
/** An input that comes from another board. `from` is behind a switch. */
const boardIn = (n: number, { name, pin, from = name, ohm = FROM_BOARD_OHM }: FromBoard) => [
  R(`R4${String(n)}`, EMPTY, [name, 'GND'], [-8.6 + (n - 10) * 3.22, 15.3]),
  F(`R4${String(n + 10)}`, ohm, [`${name}_IN`, from], [columnAt(n - 10), ROWS[2], 90]),
  ...atPin(n, [pin, `${name}_IN`], INPUT_FILTER.board),
];
/** The PCM1865. Its address is 0x4a. The program picks the contacts. */
export const ADC: readonly Item[] = move(
  [1, 12.9],
  [
    {
      name: 'U4',
      part: PCM1865,
      nets: {
        ...{ VINL1_VIN1P: 'ADC_MIC_P', VINL2_VIN1M: 'ADC_MIC_N' },
        ...{ VINR1_VIN2P: 'ADC_INSTRUMENT', VINR2_VIN2M: 'ADC_BUILT_IN' },
        ...{ VINL3_VIN4P: 'ADC_LOUD_L', VINR3_VIN3P: 'ADC_LOUD_R' },
        ...{ VINL4_VIN4M: 'ADC_NORMAL_L', VINR4_VIN3M: 'ADC_NORMAL_R' },
        ...{ BCK: 'BCK', LRCK: 'LRCK', SCKI: 'MCLK_4', DOUT: 'ADC_DATA_1', GPIO0: 'ADC_DATA_2' },
        ...{ GPIO1: 'CLOCK_ON', GPIO2: 'A_HERE_N', GPIO3: 'B_HERE_N' },
        ...{ SDA: 'SDA', SCL: 'SCL', AD: 'GND', MD0: 'GND' },
        ...{ AVDD: 'V3A', DVDD: 'V3D', IOVDD: 'V3D', AGND: 'GND', DGND: 'GND' },
        ...{ VREF: 'ADC_REF', LDO: 'ADC_LDO', MICBIAS: null, XI: 'GND', XO: null },
      },
      at: [0, 0],
    },
    C('C401', '1uF', ['GND', 'ADC_REF'], [-5.6, 2.4]),
    C('C402', '100nF', ['GND', 'V3A'], [-5.6, 0.65]),
    C('C403', '100nF', ['GND', 'ADC_LDO'], [-5.6, -1.1]),
    C('C404', '100nF', ['GND', 'V3D'], [-5.6, -2.85]),
    C('C405', '100nF', ['GND', 'V3D'], [-5.6, -4.6]),
    C('C406', '10uF', ['GND', 'V3A'], [-9.05, 1.4]),
    C('C407', '10uF', ['GND', 'ADC_LDO'], [-9.05, -0.85]),
    C('C408', '10uF', ['GND', 'V3D'], [-9.05, -3.1]),
    R('R401', TO_PI, ['ADC_DATA_1', 'DATA_IN_1'], [5.6, -2.6]),
    R('R402', TO_PI, ['ADC_DATA_2', 'DATA_IN_2'], [5.6, -0.6]),
    ...boardIn(10, { name: 'MIC_N', pin: 'ADC_MIC_N' }),
    ...boardIn(11, { name: 'BUILT_IN', pin: 'ADC_BUILT_IN' }),
    ...boardIn(12, { name: 'MIC_P', pin: 'ADC_MIC_P' }),
    ...boardIn(13, {
      ...{ name: 'INSTRUMENT', pin: 'ADC_INSTRUMENT' },
      ...{ from: 'INSTRUMENT_PICKED', ohm: INSTRUMENT.toConverter },
    }),
    ...lineTap(14, ['NORMAL_L', 'ADC_NORMAL_L']),
    ...lineTap(15, ['NORMAL_R', 'ADC_NORMAL_R']),
    ...lineTap(16, ['LOUD_L', 'ADC_LOUD_L']),
    ...lineTap(17, ['LOUD_R', 'ADC_LOUD_R']),
    F('R418', LINE_IN.loud.shunt, ['LOUD_L', 'GND'], [10.3, ROWS[2], 90]),
    F('R419', LINE_IN.loud.shunt, ['LOUD_R', 'GND'], [12.2, ROWS[2], 90]),
    // Small, because a guitar on a long cable loses its high notes with more.
    C('C418', '100pF', ['GND', 'LINE_L'], [columnAt(6), ROWS[3], 90]),
    C('C419', '100pF', ['GND', 'LINE_R'], [columnAt(7), ROWS[3], 90]),
  ],
);

/** The filters of SLASE12A page 44, right at the converter, so that nothing above the sound leaves on the long way to J8. */
export const HEADPHONE_FILTERS: readonly Item[] = (
  ['HEAD_L_P', 'HEAD_L_N', 'HEAD_R_N', 'HEAD_R_P'] as const
).flatMap((name, i) => {
  const y = 6.55 - i * 1.75;
  return [
    F(`R21${String(i + 1)}`, TO_HEADPHONES.series, [name, `C_${name}`], [-5.4, y]),
    C(`C21${String(i + 1)}`, TO_HEADPHONES.across, [`C_${name}`, 'GND'], [-2.15, y]),
  ];
});

const clockTo = (nr: number, [from, to]: readonly [string, number], at: Place) =>
  R(`R170${String(nr)}`, LINE_OHM, [from, `MCLK_${String(to)}`], at);
/**
 * A clock of our own, off until the program raises CLOCK_ON through the PCM1865. Then that chip makes BCK and LRCK from it
 * for all, and the Pi follows. Until then the Pi makes them. See "The clock" in why.md.
 */
export const OWN_CLOCK: readonly Item[] = [
  {
    name: 'X1',
    part: OSCILLATOR,
    nets: { ENABLE: 'CLOCK_ON', VDD: 'V3D', GND: 'GND', OUT: 'CLOCK_SOURCE' },
    at: [-16.6, 18.6, 180],
  },
  // The maker advises 0.01 µF, page 1.
  C('C110', '10nF', ['V3D', 'GND'], [-12.8, 18.6, 90]),
  {
    name: 'U17',
    part: LMK1C1104,
    nets: {
      ...{ CLKIN: 'CLOCK_SOURCE', '1G': 'CLOCK_ON', VDD: 'V3D', GND: 'GND' },
      ...{ Y0: 'CLOCK_1', Y2: 'CLOCK_2', Y3: 'CLOCK_3', Y1: 'CLOCK_4' },
    },
    at: [-15.6, 14.6],
  },
  C('C1701', '100nF', ['V3D', 'GND'], [-13.4, 11.7]),
  clockTo(1, ['CLOCK_1', 1], [-16.7, 11.7]),
  clockTo(2, ['CLOCK_2', 2], [-18.9, 9.9]),
  clockTo(3, ['CLOCK_3', 3], [-15.65, 9.9]),
  clockTo(4, ['CLOCK_4', 4], [-12.4, 9.9]),
  // The fifth chip shares an output, each with its own resistor.
  clockTo(6, ['CLOCK_1', 20], [-20.5, 13.6, 90]),
  R('R1705', 10_000, ['CLOCK_ON', 'GND'], [-20, 18.6, 90]),
];
