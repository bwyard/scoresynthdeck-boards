import { rail } from '../circuit/power';
import { CLEAN_CHIP, CLEAN_PARTS, SURE } from './regulator';
import { parts, partsOn } from './deck';
import { type Finding, known, least, most } from '../../../kit/bench/finding';
import { line } from '../../../kit/bench/measure';
import { OWN, TPS7A39 } from '../../../kit/bench/models';
import { simulate } from '../../../kit/bench/simulate';

/**
 * +-6 V: the only supply with a maker's model that ngspice can read. Start, and then a load that jumps from 30 to 150 mA and
 * back. The capacitors have what is left of them at their voltage.
 */
const JUMPS_AT = 25e-3;
const BACK_AT = 26e-3;
const WHERE = /^(VPLUS|VMINUS)$/;
export const supplies = () => {
  const names = [
    ...new Set([...CLEAN_PARTS, ...partsOn(WHERE).filter((name) => name.startsWith('C'))]),
  ];
  const load = (net: string, sign: string) =>
    `R_${net} ${net} 0 200\nI_${net} ${net} 0 pwl(0 0 25m 0 25.001m ${sign}0.12 26m ${sign}0.12 26.001m 0)`;
  const deck = [
    ...[OWN, TPS7A39, SURE, ...parts(names, { kept: { '10uF 25V': 0.48 } }), CLEAN_CHIP],
    'V1 p 0 pwl(0 0 1m 0 2m 7.6)\nV2 m 0 pwl(0 0 1m 0 2m -7.4)',
    ...['R3 p RAW_PLUS 0.1\nR4 m RAW_MINUS 0.1', load('VPLUS', ''), load('VMINUS', '-')],
  ].join('\n');
  const [curve = {}] = simulate('supply-clean', deck, [
    { analysis: 'tran 1u 27m 0 1u', keep: ['v(VPLUS)', 'v(VMINUS)'] },
  ]);
  const xs = line(curve, 'x');
  const values = (net: string, from: number, to: number) =>
    line(curve, `v(${net})`)
      .filter((_, i) => (xs[i] ?? 0) > from && (xs[i] ?? 0) < to)
      .map(Math.abs);
  const of = (
    net: 'VPLUS' | 'VMINUS',
    sign: string,
    [low, high]: readonly [number, number],
  ): readonly Finding[] => {
    const start = Math.max(...values(net, 0, JUMPS_AT));
    const ready = xs[line(curve, `v(${net})`).findIndex((volt) => Math.abs(volt) > low)] ?? NaN;
    const both = values(net, JUMPS_AT, 27e-3);
    const late = [...values(net, JUMPS_AT + 2e-4, BACK_AT), ...values(net, BACK_AT + 2e-4, 27e-3)];
    return [
      most(31, `${sign}6 V: highest while it starts`, [start, 'V'], high),
      known(31, `${sign}6 V: is there after`, [(ready - 1e-3) * 1e3, 'ms']),
      least(
        31,
        `${sign}6 V: lowest when the load jumps from 30 to 150 mA`,
        [Math.min(...both), 'V'],
        low,
      ),
      most(31, `${sign}6 V: highest when it goes back`, [Math.max(...both), 'V'], high),
      known(31, `${sign}6 V: still away from its place 0.2 ms after a jump`, [
        spread(late, values(net, BACK_AT - 1e-4, BACK_AT)) * 1e3,
        'mV',
      ]),
    ];
  };
  return {
    findings: [...of('VPLUS', '+', rail.plus), ...of('VMINUS', '-', rail.minus)],
    curves: { clean: curve },
  };
};
/** How far the values are from their usual place. */
const spread = (values: readonly number[], usual: readonly number[]) => {
  const middle = usual.reduce((sum, value) => sum + value, 0) / usual.length;
  return Math.max(...values.map((value) => Math.abs(value - middle)));
};
