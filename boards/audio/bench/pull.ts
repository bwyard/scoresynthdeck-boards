import { DAC_LEG_PEAK } from '../circuit/limits';
import { CUT, LOAD, raw } from '../circuit/power';
import { spice } from '../../../kit/bench/deck';
import { parts, partsOn } from './deck';
import { at, line } from '../../../kit/bench/measure';
import { OWN } from '../../../kit/bench/models';
import { type Curves, simulate } from '../../../kit/bench/simulate';

/**
 * The plug of the 5 V is pulled while sound plays: how large and how long is what comes out of XLR. The chips that make the
 * supplies are simple ones of our own. The converter is not a model at all: its maker says nothing about what it does
 * without power, so both ends of what it can do are looked at.
 */
export type Converter =
  /** It goes to 0 V together with its supply. */
  | 'falls'
  /** The worst that it can do: it jumps to 3.3 V on one contact and -3.3 V on the other, and stays there. */
  | 'jumps';
export type Pull = Readonly<{
  name: string;
  converter: Converter;
  isPlaying: boolean;
  /** Seconds. Omron page 3: at most 0.003. Page 5: 0.0012 was the quickest of 50. */
  release: number;
  load: 'worst' | 'usual';
  /** The answer to a click: more farad on the 5 V, volt where the board sees that they go, or switches in the filters. */
  more?: number;
  /** With C1006, and how much of it is left. */
  fitted?: number;
  seenAt?: number;
  hasSwitches?: boolean;
}>;

/** What is left of the capacitors at their voltage, after \`power.ts\`: maker's page, tolerance, heat. Usual: the first alone. */
const KEPT = { '22uF 25V': 0.6, '10uF 25V': 0.65, '10uF': 0.7, '2.2uF': 0.8, '1uF': 0.9 };
const WORN = Object.fromEntries(
  Object.entries(KEPT).map(([name, part]) => [name, part * 0.9 * 0.85]),
);
const NETS = /^XLR_L_/;
const SOUND = ['U5', ...partsOn(NETS), 'Q1', 'R711', 'R712', 'D13'];
/** Every capacitor of the supplies, and what sits in their way. */
const SUPPLIES = [
  ...['C1003', 'FB1', 'FB2', 'D53', 'D54', 'D51', 'D52', 'C1206', 'C1207'],
  ...partsOn(/^(V5|V5_SWITCHER|RAW_PLUS|RAW_MINUS|VPLUS|VMINUS|V3A|V3P|V3D)$/, /^(?!C\d)/),
];
const USUAL = { analog: 0.103, digital: 0.08, amplifiers: 0.026 } as const;
const WORST = { analog: LOAD.analog, digital: LOAD.digital, amplifiers: LOAD.both / 2 } as const;
/** Volt over the clean supplies before their regulator stops: as in TI's model of it. */
const LOST = 0.33;
/** Nr 10 of requirements.md. */
export const AUDIBLE = 0.01;
export const PULLED_AT = 8.25e-3;
const TONE = 1_000;
/** From 0 to 1 while a value goes through a small `width`. A hard step makes ngspice stop. */
const step = (value: string, width: number) =>
  `min(max((${value}) / ${String(width)} + 0.5, 0), 1)`;

const guard = (seenAt: number) => `
VS SOURCE 0 pwl(0 0 1m 5)
RS SOURCE SOCKET 0.13
SP SOCKET V5_PLUG IN 0 PLUGGED
VIN IN 0 pwl(0 1 ${spice(PULLED_AT)} 1 ${spice(PULLED_AT + 1e-6)} 0)
.model PLUGGED SW(VT=0.5 VH=0.1 RON=0.001 ROFF=100meg)
RU V5_PLUG 0 44.78k
CU V5_PLUG 0 1u
* U10. It stops when its input is too low, and says so after 12 us: SLVSFC9C page 11.
BO OPEN1 0 V = ${step(`V(V5_PLUG) - ${CUT.stopsBelow[0].toFixed(3)}`, 0.01)}
RO OPEN1 OPEN 1k
CO OPEN 0 2n
SU V5_PLUG V5_GATED OPEN 0 GATE
.model GATE SW(VT=0.5 VH=0.3 RON=0.03 ROFF=100meg)
BT TOLD 0 V = V(READY) * min(${step(`${seenAt.toFixed(3)} - V(V5)`, 0.005)} + ${step('0.5 - V(OPEN)', 0.1)} + ${step('V(GONE) - 0.6', 0.05)}, 1)
VR READY 0 pwl(0 0 ${spice(PULLED_AT - 1e-3)} 0 ${spice(PULLED_AT - 0.99e-3)} 1)
BG 0 GONE I = V(TOLD) * ${spice(0.5e-9 / 12e-6)} * min(max((1 - V(GONE)) * 20, 0), 1)
CG GONE 0 1n
RG GONE 0 1000meg
BR RUN 0 V = ${step('0.5 - V(GONE)', 0.05)}
`;
/** The two steps to ±6 V, and 3.3 V twice. Input currents come from the power that goes out. */
const chips = (load: typeof USUAL | typeof WORST) => `
* U11 gives what is asked until SUPPLY_ON goes.
BP 0 RAW_PLUS I = V(RUN) > 0.5 ? min(max((${raw.plus[0].toFixed(3)} - V(RAW_PLUS)) / 0.05, 0), 0.5) : 0
BM RAW_MINUS 0 I = V(RUN) > 0.5 ? min(max((${raw.minus[0].toFixed(3)} + V(RAW_MINUS)) / 0.05, 0), 0.5) : 0
BI V5_SWITCHER 0 I = min((V(RAW_PLUS) * I(BP) - V(RAW_MINUS) * I(BM)) / 0.67 / max(V(V5_SWITCHER), 2), 2)
* U12.
BCP CP 0 V = max(min(5.96, V(RAW_PLUS) - ${String(LOST)}), 0)
VCP CP CP1 0
RCP CP1 VPLUS 0.05
BCQ RAW_PLUS 0 I = max(I(VCP), 0)
BCM CM 0 V = min(max(-5.93, V(RAW_MINUS) + ${String(LOST)}), 0)
VCM CM1 CM 0
RCM VMINUS CM1 0.05
BCN 0 RAW_MINUS I = max(I(VCM), 0)
* The other eleven amplifiers.
BLA VPLUS VMINUS I = ${spice(load.amplifiers)} * min(max((V(VPLUS) - V(VMINUS)) / 5, 0), 1)
* U7 and U8 together, then U9. Behind them the converters and the logic.
BA A 0 V = min(3.3, max(V(V5) - 0.1, 0))
VA A A1 0
RA A1 V3A 0.1
BAI V5 0 I = I(VA)
RAP V3A V3P 0.01
BAL V3A 0 I = ${spice(load.analog)} * min(max(V(V3A) / 3, 0), 1)
BD D 0 V = min(3.3, max(V(V5) - 0.1, 0))
VD D D1 0
RD D1 V3D 0.1
BDI V5 0 I = I(VD)
BDL V3D 0 I = ${spice(load.digital)} * min(max(V(V3D) / 3, 0), 1)
* The other two relays.
BRR V5 0 I = V(RUN) > 0.5 ? 2 * V(V5) / 194 : 0
BMO MAIN_ON 0 V = V(RUN) > 0.5 ? V(V3D) : 0
`;
/** Below this the converter does not work by its data sheet: PCM5242 SLASE12A page 7. */
export const CONVERTER_NEEDS = 3.2;
const converterLines = ({ converter, isPlaying }: Pull) => {
  const wave = isPlaying ? `${spice(DAC_LEG_PEAK)} * sin(2 * pi * ${String(TONE)} * time)` : '0';
  const [end, still] =
    converter === 'falls'
      ? ['0', 'min(max((V(V3A) - 1.6) / 1.6, 0), 1)']
      : ['3.3', step(`V(V3A) - ${String(CONVERTER_NEEDS)}`, 0.005)];
  return `
BST STILL 0 V = ${still}
BDP MAIN_L_P 0 V = V(STILL) * (${wave}) + (1 - V(STILL)) * ${end}
BDN MAIN_L_N 0 V = -V(STILL) * (${wave}) - (1 - V(STILL)) * ${end}`;
};
/**
 * One more TMUX6234, its four switches between the two resistors of each filter: to the converter, or to ground. Without a
 * signal it is ground. SCDS442C page 12: 7 ohm typical, 16.2 at most. Page 13: 0.23 us.
 */
const SWITCHES = `
BSW LET1 0 V = V(RUN)
RSW LET1 LET 1k
CSW LET 0 0.3n
SW1 XLR_L_HOT_MID HOT_IN LET 0 PASS
SW2 HOT_IN 0 0 LET QUIET
SW3 XLR_L_COLD_MID COLD_IN LET 0 PASS
SW4 COLD_IN 0 0 LET QUIET
CS1 XLR_L_HOT_MID HOT_IN 1p
CS2 XLR_L_COLD_MID COLD_IN 1p
.model PASS SW(VT=0.5 VH=0.1 RON=16 ROFF=1G)
.model QUIET SW(VT=-0.5 VH=0.1 RON=16 ROFF=1G)`;
/** Puts them into the way of the sound. */
const withSwitches = (deck: string) =>
  deck
    .replace('R_R512 XLR_L_HOT_MID', 'R_R512 HOT_IN')
    .replace('R_R522 XLR_L_COLD_MID', 'R_R522 COLD_IN')
    .concat(SWITCHES);
const MIXER = `
CC1 XLR_L_HOT 0 1n
CC2 XLR_L_COLD 0 1n
RL XLR_L_HOT XLR_L_COLD 10k
BB both 0 V = V(XLR_L_HOT) - V(XLR_L_COLD)`;

const KEEP = [
  ...['v(both)', 'v(V5)', 'v(V3A)', 'v(VPLUS)', 'v(VMINUS)', 'v(RUN)', 'v(K1_M)', 'v(STILL)'],
  'v(XLR_L_HOT)',
];
export const pull = (how: Pull): Curves => {
  const isWorst = how.load === 'worst';
  const options = {
    ...{ only: NETS, amplifier: 'OPASIMPLE' as const, kept: isWorst ? WORN : KEPT },
    relay: { operate: 1e-3, release: how.release },
  };
  const deck = [
    ...[
      '.option method=gear',
      OWN,
      ...parts(SOUND, options),
      ...parts([...new Set(SUPPLIES)], options),
    ],
    ...[guard(how.seenAt ?? CUT.goneBelow[0]), chips(isWorst ? WORST : USUAL)],
    ...[converterLines(how), MIXER],
    ...(how.fitted === undefined ? [] : parts(['C1006'], { kept: { '1500uF 10V': how.fitted } })),
    how.more === undefined ? '' : `CX V5 CXR ${spice(how.more)}\nRX CXR 0 0.02`,
  ].join('\n');
  const [curves = {}] = simulate(how.name, how.hasSwitches === true ? withSwitches(deck) : deck, [
    { analysis: 'tran 2u 20m 7m 2u uic', keep: KEEP },
  ]);
  return curves;
};

export type Click = Readonly<{
  /** Highest volt between the two contacts from the plug on, while the relay still lets it out. */
  volt: number;
  /** Highest volt before that: the loudest tone, or nothing. */
  before: number;
  /** Seconds from the first `AUDIBLE` until the relay has let go. For a circuit that was silent. */
  lasts: number;
  /** Seconds from the plug to the relay. */
  until: number;
  /** Of the converter's supply when the relay has let go. Below `CONVERTER_NEEDS` nobody says what comes out. */
  supply: number;
  /** Lowest of the two supplies of the amplifiers at that moment. */
  amplifiers: number;
}>;
export const clickOf = (curves: Curves): Click => {
  const [xs, ys] = [line(curves, 'x'), line(curves, 'v(both)')];
  const end =
    xs[line(curves, 'v(K1_M)').findIndex((m, i) => (xs[i] ?? 0) > PULLED_AT && m < 0.05)] ?? 0;
  const between = (start: number, stop: number) =>
    xs.flatMap((x, i) => (x > start && x < stop ? [{ x, volt: Math.abs(ys[i] ?? 0) }] : []));
  const after = between(PULLED_AT, end);
  const highest = (points: typeof after) => Math.max(...points.map(({ volt }) => volt));
  return {
    volt: highest(after),
    before: highest(between(PULLED_AT - 1 / TONE, PULLED_AT)),
    lasts: end - (after.find(({ volt }) => volt > AUDIBLE)?.x ?? end),
    until: end - PULLED_AT,
    supply: at(curves, 'v(V3A)', end),
    amplifiers: Math.min(at(curves, 'v(VPLUS)', end), -at(curves, 'v(VMINUS)', end)),
  };
};
