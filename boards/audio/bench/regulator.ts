import { type Check, range } from '../../../kit/bench/checks';
import { at } from '../../../kit/bench/measure';
import { OWN, TPS7A39 } from '../../../kit/bench/models';
import { simulate } from '../../../kit/bench/simulate';
import { RAIL } from '../circuit/power';
import { parts } from './deck';

/** Does the chip for ±6 V, with the parts around it, give what its data sheet says? */
/** The parts of ±6 V, all from the board. */
export const CLEAN_PARTS = [
  'C1201',
  'C1202',
  'C1203',
  'C1204',
  'C1205',
  'C1206',
  'C1207',
  'R1201',
  'R1202',
  'R1203',
  'R1204',
];
export const CLEAN_CHIP =
  'X_U12 CLEAN_REF RAW_PLUS VMINUS_FB VPLUS_FB GND RAW_MINUS RAW_PLUS CLEAN_SLOW VMINUS VPLUS GND TPS7A3901_TOP_TRANS';
/** Its model jumps from one state to the next, so ngspice gets the slower and surer way of counting. */
export const SURE =
  '.option rshunt=1e10 method=gear reltol=1e-2 abstol=1e-6 vntol=1e-4 itl4=500 cshunt=1e-11';
export const regulator = (): readonly Check[] => {
  const deck = [OWN, TPS7A39, SURE, ...parts(CLEAN_PARTS), CLEAN_CHIP];
  const [start] = simulate(
    'check-regulator',
    `${deck.join('\n')}
V1 p 0 pwl(0 0 1m 0 2m 7.5 25m 7.5 26m 6.0)
V2 m 0 pwl(0 0 1m 0 2m -7.5 25m -7.5 26m -6.0)
R1 VPLUS 0 40
R2 VMINUS 0 40
R3 p RAW_PLUS 0.1
R4 m RAW_MINUS 0.1`,
    [{ analysis: 'tran 5u 28m', keep: ['v(VPLUS)', 'v(VMINUS)'] }],
  );
  const wanted = 1.188 * (1 + RAIL.plus[0] / RAIL.plus[1]);
  const lower = 1.188 * (RAIL.minus[0] / RAIL.minus[1]);
  const of = (what: string, value: number, sheet: readonly [number, number], where: string) => ({
    ...{
      part: 'TPS7A3901',
      what,
      value,
      unit: 'V',
      sheet: range(sheet),
      where: `SBVS263B ${where}`,
    },
  });
  return [
    of(
      '+6 V with 150 mA',
      at(start, 'v(VPLUS)', 0.024),
      [wanted * 0.985, wanted * 1.015],
      'section 5.5: 1.188 V, 1.5 %',
    ),
    of(
      '-6 V with 150 mA',
      -at(start, 'v(VMINUS)', 0.024),
      [lower * 0.97, lower * 1.03],
      'section 5.5: 3 %',
    ),
    of(
      'Volt lost at 150 mA, plus',
      6 - at(start, 'v(VPLUS)', 0.0279),
      [0.1, 0.5],
      'section 5.5: 0.5 at most',
    ),
    of(
      'Volt lost at 150 mA, minus',
      6 + at(start, 'v(VMINUS)', 0.0279),
      [0.1, 0.4],
      'section 5.5: 0.4 at most',
    ),
  ];
};
