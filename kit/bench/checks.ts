import { at, line, overBand, peak, reaches } from './measure';
import { OPA167X, OWN } from './models';
import { simulate } from './simulate';

/** Does each model give what the data sheet of its part says? First of all, or the rest means nothing. */
export type Check = Readonly<{
  part: string;
  what: string;
  /** From the simulation. */
  value: number;
  unit: string;
  /** From the data sheet: lowest and highest that we accept. */
  sheet: Readonly<{ low: number; high: number }>;
  where: string;
}>;
const RAILS = 'VP VPLUS 0 6\nVN VMINUS 0 -6';
export const range = ([low, high]: readonly [number, number]) => ({ low, high });
export const fits = ({ value, sheet }: Check) => value >= sheet.low && value <= sheet.high;

const amplifier = (): readonly Check[] => {
  const base = `${OPA167X}\n${RAILS}`;
  const open = `${base}
V1 in 0 dc 0 ac 1
X1 in minus VPLUS VMINUS out OPA167x
L1 out minus 1G
C1 minus 0 1G
R1 out 0 2k`;
  const [gain] = simulate('check-gain', open, [
    { analysis: 'ac dec 20 1 100meg', keep: ['vdb(out)', 'vp(out)', 'mag(i(VP))'] },
  ]);
  const [rest] = simulate('check-rest', open, [
    { analysis: 'tran 1u 10u', keep: ['i(VP)', 'v(out)'] },
  ]);
  const follower = `${base}
V1 in 0 dc 0 ac 1
X1 in out VPLUS VMINUS out OPA167x
R1 out 0 2k`;
  const [hiss] = simulate('check-hiss', follower, [
    { analysis: 'noise v(out) v1 dec 20 10 100k', keep: ['onoise_spectrum'] },
  ]);
  const fast = follower.replace('dc 0 ac 1', 'pwl(0 0 1u -2 5u -2 5.001u 2)');
  const [step] = simulate('check-speed', fast, [{ analysis: 'tran 10n 20u', keep: ['v(out)'] }]);
  // Turns the signal over, three times as large as fits, into a load that takes about 20 mA.
  const loud = `${base}
V1 in 0 sin(0 9 1k)
R1 in minus 10k
R2 minus out 10k
X1 0 minus VPLUS VMINUS out OPA167x
R3 out 0 210`;
  const [clip] = simulate('check-clip', loud, [{ analysis: 'tran 1u 2m', keep: ['v(out)'] }]);
  const top = Math.max(...line(clip, 'v(out)'));
  const bottom = Math.min(...line(clip, 'v(out)'));
  const [short] = simulate('check-short', loud.replace('R3 out 0 210', 'R3 out 0 1'), [
    { analysis: 'tran 1u 2m', keep: ['v(out)'] },
  ]);
  const sheet = 'SBOS855E page';
  const of = (
    what: string,
    [value, unit]: readonly [number, string],
    wanted: readonly [number, number],
    where: string,
  ) => ({ part: 'OPA1679', what, value, unit, sheet: range(wanted), where: `${sheet} ${where}` });
  return [
    of(
      'Gain without feedback',
      [at(gain, 'vdb(out)', 1), 'dB'],
      [106, 125],
      '8: 106 at least, 114 typical',
    ),
    of(
      'Pitch where the gain is 10, times 10',
      [10 * reaches(gain, 'vdb(out)', 20) * 1e-6, 'MHz'],
      [12.8, 24],
      '8: 16 typical',
    ),
    of(
      'Speed of the output',
      [(at(step, 'v(out)', 5.3e-6) - at(step, 'v(out)', 5.1e-6)) / 0.2, 'V/µs'],
      [7.2, 10.8],
      '8: 9 typical',
    ),
    of(
      'Hiss at 1 kHz',
      [at(hiss, 'onoise_spectrum', 1000) * 1e9, 'nV/√Hz'],
      [3.6, 5.6],
      '8: 4.5 typical',
    ),
    of(
      'Hiss from 20 Hz to 20 kHz',
      [overBand(hiss, 'onoise_spectrum', [20, 20_000]) * 1e6, 'µV'],
      [0.5, 0.9],
      '9, figure 6-1',
    ),
    of(
      'Current of one at rest',
      [-at(rest, 'i(VP)', 9e-6) * 1e3, 'mA'],
      [1.8, 2.5],
      '8: 2 typical, 2.5 at most',
    ),
    of('Volt lost at the top, 23 mA', [6 - top, 'V'], [0.8, 2], '12, figure 6-22: about 1.7'),
    of(
      'Volt lost at the bottom, 20 mA',
      [6 + bottom, 'V'],
      [1.4, 2.2],
      '12, figure 6-23: about 1.8',
    ),
    of(
      'Current into a short circuit',
      [peak(short, 'v(out)') * 1e3, 'mA'],
      [35, 60],
      '8: 50 typical, and figure 6-24',
    ),
  ];
};

/** Our own amplifier has to clip and be as quick as the sheet says. Hiss and tiny distortion are not in it. */
const ownAmplifier = (): readonly Check[] => {
  const base = `${OWN}
${RAILS}`;
  const [open] = simulate(
    'check-own-gain',
    `${base}
V1 in 0 dc 0 ac 1
X1 in minus VPLUS VMINUS out OPASIMPLE
L1 out minus 1G
C1 minus 0 1G
R1 out 0 2k`,
    [{ analysis: 'ac dec 20 1 100meg', keep: ['vdb(out)'] }],
  );
  const [clip] = simulate(
    'check-own-clip',
    `${base}
V1 in 0 sin(0 9 1k)
R1 in minus 10k
R2 minus out 10k
X1 0 minus VPLUS VMINUS out OPASIMPLE
R3 out 0 210`,
    [{ analysis: 'tran 1u 2m', keep: ['v(out)'] }],
  );
  const [step] = simulate(
    'check-own-speed',
    `${base}
V1 in 0 pwl(0 0 1u -2 5u -2 5.001u 2)
X1 in out VPLUS VMINUS out OPASIMPLE
R1 out 0 2k`,
    [{ analysis: 'tran 10n 20u', keep: ['v(out)'] }],
  );
  const rise = (at(step, 'v(out)', 5.3e-6) - at(step, 'v(out)', 5.1e-6)) / 0.2;
  const of = (
    what: string,
    [value, unit]: readonly [number, string],
    sheet: readonly [number, number],
    where: string,
  ) => ({
    ...{
      part: 'OPA1679, our own',
      what,
      value,
      unit,
      sheet: range(sheet),
      where: `SBOS855E page ${where}`,
    },
  });
  return [
    of(
      'Pitch where the gain is 10, times 10',
      [10 * reaches(open, 'vdb(out)', 20) * 1e-6, 'MHz'],
      [12.8, 24],
      '8: 16 typical',
    ),
    of('Speed of the output', [rise, 'V/µs'], [7.2, 10.8], '8: 9 typical'),
    of(
      'Volt lost at the top, about 21 mA',
      [6 - Math.max(...line(clip, 'v(out)')), 'V'],
      [0.8, 2],
      '12, figure 6-22: about 1.7',
    ),
    of(
      'Volt lost at the bottom, about 20 mA',
      [6 + Math.min(...line(clip, 'v(out)')), 'V'],
      [1.4, 2.2],
      '12, figure 6-23: about 1.8',
    ),
  ];
};

const small = (): readonly Check[] => {
  const diode = (model: string) => `${OWN}\nI1 0 a 1m\nD1 a 0 ${model}`;
  const [low] = simulate('check-bat54', diode('BAT54S'), [
    { analysis: 'dc I1 0.1m 100m 0.1m', keep: ['v(a)'] },
  ]);
  const [usual] = simulate('check-4148', diode('D4148'), [
    { analysis: 'dc I1 1m 150m 1m', keep: ['v(a)'] },
  ]);
  const [surge] = simulate('check-surge', `${OWN}\nI1 0 a 1m\nD1 0 a SMAJ65`, [
    { analysis: 'dc I1 10m 36 10m', keep: ['v(a)'] },
  ]);
  const [transistor] = simulate(
    'check-3904',
    `${OWN}\nI1 0 c 50m\nI2 0 b 5m\nQ1 c b 0 T3904\nR1 c 0 1meg`,
    [{ analysis: 'dc I1 10m 60m 5m', keep: ['v(c)'] }],
  );
  const bat = (amp: number, volt: number, most: number): Check => ({
    ...{ part: 'BAT54S', what: `Volt at ${String(amp * 1e3)} mA`, value: at(low, 'v(a)', amp) },
    ...{
      unit: 'V',
      sheet: { low: volt - 0.04, high: most },
      where: `BAT54SLT1/D page 2: ${String(volt)} typical, ${String(most)} at most`,
    },
  });
  return [
    ...[bat(1e-4, 0.22, 0.24), bat(1e-3, 0.29, 0.32), bat(0.01, 0.35, 0.4), bat(0.1, 0.52, 0.8)],
    {
      ...{ part: '1N4148W', what: 'Volt at 10 mA', value: at(usual, 'v(a)', 0.01), unit: 'V' },
      ...{ sheet: { low: 0.6, high: 0.855 }, where: 'DS30086 page 2: 0.855 at most' },
    },
    {
      ...{ part: 'SMAJ6.5A', what: 'Volt at 10 mA', value: at(surge, 'v(a)', 0.01), unit: 'V' },
      ...{ sheet: { low: 7.22, high: 7.98 }, where: 'Vishay 88390 page 2' },
    },
    {
      ...{ part: 'SMAJ6.5A', what: 'Volt at 35.7 A', value: at(surge, 'v(a)', 35.7), unit: 'V' },
      ...{ sheet: { low: 9.5, high: 11.2 }, where: 'Vishay 88390 page 2: 11.2 at most' },
    },
    {
      ...{
        part: 'MMBT3904',
        what: 'Volt left at 50 mA',
        value: at(transistor, 'v(c)', 0.05),
        unit: 'V',
      },
      ...{ sheet: { low: 0.05, high: 0.3 }, where: 'MMBT3904/D page 4: 0.3 at most' },
    },
  ];
};
/** Of the models that we made ourselves. These run everywhere, also in CI. */
export const ownChecks = () => [...ownAmplifier(), ...small()];
/** Of the parts that any board can use. */
export const checks = () => [...amplifier(), ...ownChecks()];
