import { chart, type Panel, pointsOf } from '../../../kit/bench/chart';
import { at } from '../../../kit/bench/measure';
import { PULLED_AT } from './pull';
import type { Curves } from '../../../kit/bench/simulate';

const same = (value: number) => [value, String(value)] as const;
type All = Readonly<Record<'long' | 'quiet' | 'helped' | 'phantom' | 'clean', Curves>>;
/** Milliseconds from a moment. */
const since =
  (start: number, factor = 1) =>
  (x: number, y: number) =>
    [(x - start) * 1e3, y * factor] as const;

export const pictures = (curves: All) => {
  const flat = at(curves.long, 'vdb(both)', 1_000);
  const window = [PULLED_AT - 1e-3, PULLED_AT + 5e-3] as const;
  const both = (from: Curves) => pointsOf(from, ['v(both)', ...window], since(PULLED_AT));
  const panels: readonly Panel[] = [
    {
      title: 'XLR: how loud each pitch is',
      about: 'dB against 1 kHz, 10 m of cable, 10 000 ohm',
      x: [
        [20, '20 Hz'],
        [200, '200'],
        [2e3, '2 k'],
        [2e4, '20 k'],
        [2e5, '200 k'],
        [2e6, '2 M'],
      ],
      y: [-60, -40, -20, 0].map(same),
      isLog: true,
      lines: [
        {
          ...{ name: '', label: [0, 0] },
          points: pointsOf(curves.long, ['vdb(both)', 20, 2e6], (x, y) => [
            x,
            Math.max(y - flat, -60),
          ]),
        },
      ],
    },
    {
      title: 'XLR: the plug is pulled while nothing plays',
      about: 'Volt, and ms from then. The converter does the worst it can. Relay of 3 ms',
      x: [-1, 0, 1, 2, 3, 4, 5].map(same),
      y: [-2, 0, 2, 4, 6, 8].map(same),
      lines: [
        { name: 'With C1006', label: [400, 80], points: both(curves.helped) },
        { name: 'Without', label: [400, 102], points: both(curves.quiet) },
      ],
    },
    {
      title: 'XLR: 48 V from a mixer, plugged in while it plays',
      about: 'Volt between contact 2 and 3, and ms from then',
      x: [-1, 0, 1, 2, 3].map(same),
      y: [-10, -5, 0, 5, 10].map(same),
      lines: [
        {
          ...{ name: '', label: [0, 0] },
          points: pointsOf(curves.phantom, ['v(both)', 1.1e-3, 5.1e-3], since(2.1e-3)),
        },
      ],
    },
    {
      title: '+6 V: the load jumps from 30 to 150 mA and back',
      about: 'Volt, and ms from the first jump',
      x: [-0.2, 0, 0.5, 1, 1.5].map(same),
      y: [5.8, 5.9, 6, 6.1].map((value) => [value, value.toFixed(1)] as const),
      lines: [
        {
          ...{ name: '', label: [0, 0] },
          points: pointsOf(curves.clean, ['v(VPLUS)', 24.8e-3, 26.5e-3], since(25e-3)),
        },
      ],
    },
  ];
  return chart('Curves from the virtual test bench', panels);
};
