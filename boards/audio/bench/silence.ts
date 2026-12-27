import { rail } from '../circuit/power';
import { spice } from '../../../kit/bench/deck';
import { parts } from './deck';
import { type Finding, known, most } from '../../../kit/bench/finding';
import { peak } from '../../../kit/bench/measure';
import { OPA167X, OWN } from '../../../kit/bench/models';
import { LEFT } from './outputs';
import { AUDIBLE, type Click, clickOf, pull, type Pull } from './pull';
import { type Curves, simulate } from '../../../kit/bench/simulate';

/** Nr 10: how loud and how long the click is when the plug is pulled, and what would help. Then switching on. */
const SLOW = 3e-3;
const QUICK = 1.2e-3;
/** Silence, everything else at its worst: the relay is slow, and the converter jumps. */
const WORST: Pull = {
  name: 'pull-now',
  converter: 'jumps',
  isPlaying: false,
  release: SLOW,
  load: 'worst',
};

export type Way = Readonly<{
  way: string;
  volt: number;
  lasts: number;
  until: number;
  supply: number;
}>;
/** A capacitor may have 20 % less than its name says. */
const SHORT = 0.8;
const WAYS: readonly (readonly [way: string, how: Partial<Pull>])[] = [
  ['As it is, relay of 3 ms', {}],
  ['As it is, relay of 1.2 ms', { release: QUICK }],
  ['As it is, usual load, relay of 3 ms', { load: 'usual' }],
  ['As it is, usual load, relay of 1.2 ms', { load: 'usual', release: QUICK }],
  ['Sees it earlier: at 4.45 V', { seenAt: 4.45 }],
  ['680 µF more', { more: 680e-6 * SHORT }],
  ['1000 µF more', { more: 1000e-6 * SHORT }],
  ['**With C1006**, 1500 µF', { fitted: SHORT }],
  ['With C1006 at the end of its life', { fitted: SHORT * 0.7 }],
  ['Four switches in the filters', { hasSwitches: true }],
];
const compare = () =>
  WAYS.map(([way, how], i) => ({
    way,
    click: clickOf(pull({ ...WORST, ...how, name: `pull-${String(i)}` })),
  }));
const rowOf = ({ way, click }: Readonly<{ way: string; click: Click }>): Way => ({
  ...{ way, volt: click.volt, lasts: click.lasts, until: click.until, supply: click.supply },
});

/** Each amplifier may be 2 mV wrong, SBOS855E page 8. The worst: the two of one XLR in opposite ways. */
const OFFSET = 2e-3;
const switchOn = () => {
  const wrong = (deck: string, letter: 'A' | 'B', leg: string) =>
    deck.replace(
      `X_U5${letter} GND `,
      `V_WRONG_${letter} WRONG_${letter} 0 ${leg}\nX_U5${letter} WRONG_${letter} `,
    );
  const deck = [
    ...[OPA167X, OWN, `VP VPLUS 0 ${spice(rail.plus[0])}\nVN VMINUS 0 ${spice(-rail.minus[0])}`],
    ...parts(LEFT, { only: /^XLR_L_/, relay: { operate: SLOW, release: SLOW } }),
    ...[
      'VDP MAIN_L_P 0 0',
      'VDN MAIN_L_N 0 0',
      'V5 V5 0 5',
      'VC MAIN_COIL 0 pwl(0 5 1m 5 1.001m 0.2)',
    ],
    ...['RL XLR_L_HOT XLR_L_COLD 10k', 'BB both 0 V = V(XLR_L_HOT) - V(XLR_L_COLD)'],
  ].join('\n');
  const [curve] = simulate(
    'switch-on',
    wrong(wrong(deck, 'A', spice(OFFSET)), 'B', spice(-OFFSET)),
    [{ analysis: 'tran 2u 8m', keep: ['v(both)'] }],
  );
  return peak(curve, 'v(both)');
};

/** Only with models of our own, so this also runs where the makers' are not. */
export const pulled = () => {
  const [music, quiet]: readonly Curves[] = [
    pull({ ...WORST, name: 'pull-music', isPlaying: true }),
    pull({ ...WORST, name: 'pull-quiet' }),
  ];
  const helped = pull({ ...WORST, name: 'pull-helped', fitted: SHORT });
  const ways = compare();
  const [now, quick] = ways.map(({ click }) => click);
  const loud = clickOf(music ?? {});
  const findings: readonly Finding[] = [
    most(
      10,
      'Plug pulled in silence: how long a click can last, relay of 3 ms',
      [(now?.lasts ?? NaN) * 1e3, 'ms'],
      SLOW * 1e3,
    ),
    known(10, 'The same: the most it can be. Over 0.01 V, so nr 10 is not met', [
      now?.volt ?? NaN,
      'V',
    ]),
    known(10, 'The same: how long, relay of 1.2 ms', [(quick?.lasts ?? NaN) * 1e3, 'ms']),
    most(
      10,
      'Plug pulled in silence, with C1006 fitted, 20 % too small',
      [clickOf(helped).volt * 1e3, 'mV'],
      AUDIBLE * 1e3,
    ),
    known(10, 'Plug pulled in the loudest music: the most it can be', [loud.volt, 'V']),
    known(10, 'The same: the music itself', [loud.before, 'V']),
  ];
  return {
    findings,
    ways: ways.map(rowOf),
    curves: { quiet: quiet ?? {}, helped },
  };
};
export const silence = () => {
  const { findings, ...others } = pulled();
  const closing = most(
    10,
    'Relay closes, amplifiers as wrong as allowed, converter perfect',
    [switchOn() * 1e3, 'mV'],
    AUDIBLE * 1e3,
  );
  return { ...others, findings: [...findings, closing] };
};
