import { DAC_HISS, DAC_LEG_PEAK, DAC_LEG_VRMS, dBu, SINK_LIMIT_AMP } from '../circuit/limits';
import { rail } from '../circuit/power';
import { spice } from '../../../kit/bench/deck';
import { parts, partsOn } from './deck';
import { at, dB, distortion, line, overBand, peak, reaches } from '../../../kit/bench/measure';
import { OPA167X, OWN } from '../../../kit/bench/models';
import { simulate } from '../../../kit/bench/simulate';
import { type Finding, least, most } from '../../../kit/bench/finding';

/** The way from the converter to a mixer: filter, amplifier, diodes, relay, plug, cable. Left side of XLR. */
const NETS = /^XLR_L_/;
export const LEFT = ['U5', ...partsOn(NETS)];
/** The lowest that the two supplies of the amplifiers may be. */
const RAILS = `VP VPLUS 0 ${spice(rail.plus[0])}\nVN VMINUS 0 ${spice(-rail.minus[0])}`;
/** All relays on. */
const RELAY = 'V5 V5 0 5\nVC MAIN_COIL 0 0.2';
/** A cable for a microphone has about 100 pF for each metre, from each contact to the screen. A guess, usual ones have less. */
const cable = (metre: number) =>
  `CC1 XLR_L_HOT 0 ${spice(metre * 100e-12)}\nCC2 XLR_L_COLD 0 ${spice(metre * 100e-12)}`;
const MIXER = 'RL XLR_L_HOT XLR_L_COLD 10k';
/** What an adapter to RCA does: contact 3 to ground. */
const RCA = 'RG XLR_L_COLD 0 0.05\nRL XLR_L_HOT 0 10k';
/** The converter: two contacts that go opposite ways. Its own faults are not in here. */
const converter = (wave: string, opposite: string) =>
  `VDP MAIN_L_P 0 ${wave}\nVDN MAIN_L_N 0 ${opposite}`;
const TONE = 1_000;
const sine = (volt: number) => `dc 0 sin(0 ${spice(volt)} ${String(TONE)})`;
const board = (...more: readonly string[]) =>
  [OPA167X, OWN, RAILS, RELAY, ...parts(LEFT, { only: NETS }), ...more].join('\n');
const MEET = 'BD both 0 V = V(XLR_L_HOT) - V(XLR_L_COLD)';

const pitch = (metre: number) => {
  const deck = board(converter('dc 0 ac 0.5 0', 'dc 0 ac 0.5 180'), cable(metre), MIXER, MEET);
  // The relay needs a moment to close, so it is held closed here.
  const [curve] = simulate(`output-pitch-${String(metre)}`, `${deck}\nVM K1_M 0 1`, [
    { analysis: 'ac dec 40 10 20meg', keep: ['vdb(both)', 'vp(both)'] },
  ]);
  return curve;
};
/** The loudest tone that the converter gives. */
const loud = (name: string, load: string, metre: number) => {
  const tone = converter(sine(DAC_LEG_PEAK), sine(-DAC_LEG_PEAK));
  const deck = board(tone, cable(metre), load, MEET, 'VM K1_M 0 1');
  const [curve] = simulate(name, deck, [
    {
      analysis: 'tran 0.5u 4m 0 0.5u',
      keep: ['v(both)', 'v(XLR_L_COLD_AMP)', 'v(XLR_L_HOT_AMP)', 'v(XLR_L_COLD_SAFE)'],
    },
  ]);
  return curve;
};
/**
 * How far the amplifier of the cold contact is from ringing: 0 degrees would be a steady tone of its own. A source between
 * what comes back and its input shows what it makes of its own output.
 */
const steady = (metre: number, load: string) => {
  const deck = board(converter('dc 0', 'dc 0'), cable(metre), load, 'VM K1_M 0 1')
    .replace('X_U5B GND XLR_L_COLD_SUM', 'X_U5B GND PROBE')
    .concat('\nVT PROBE XLR_L_COLD_SUM dc 0 ac 1');
  const [curve] = simulate(`output-steady-${String(metre)}`, deck, [
    {
      analysis: 'ac dec 40 1k 100meg',
      keep: ['vdb(XLR_L_COLD_SUM)-vdb(PROBE)', '180/pi*(cph(XLR_L_COLD_SUM)-cph(PROBE))'],
    },
  ]);
  const [gain = '', turn = ''] = Object.keys(curve ?? {}).slice(1);
  return at(curve, turn, reaches(curve, gain, 0));
};
const hiss = () => {
  const deck = board(converter('dc 0 ac 1', 'dc 0'), cable(10), MIXER, 'VM K1_M 0 1');
  const [curve] = simulate('output-hiss', deck, [
    { analysis: 'noise v(XLR_L_HOT,XLR_L_COLD) vdp dec 40 10 100k', keep: ['onoise_spectrum'] },
  ]);
  return overBand(curve, 'onoise_spectrum', [20, 20_000]);
};

export const outputs = () => {
  const [short, long] = [pitch(1), pitch(10)];
  const mixer = loud('output-mixer', MIXER, 10);
  const grounded = loud('output-rca', RCA, 10);
  const level = (curve: typeof mixer) => peak(curve, 'v(both)', 2e-3) / Math.SQRT2;
  const margin = Math.min(
    ...[1, 10, 100].flatMap((m) => [steady(m, MIXER), steady(m, RCA)]).map(Math.abs),
  );
  const own = hiss();
  const loudest = 2 * DAC_LEG_VRMS;
  const all = Math.hypot(own, DAC_HISS * Math.SQRT2);
  const flat = at(long, 'vdb(both)', 1_000);
  const drop = (hertz: number) => flat - at(long, 'vdb(both)', hertz);
  const top = Math.max(...line(long, 'vdb(both)')) - flat;
  const amp = peak(grounded, 'v(XLR_L_COLD_SAFE)', 2e-3) / 200;
  const findings: readonly Finding[] = [
    most(20, 'XLR, 20 Hz against 1 kHz, 10 m of cable', [Math.abs(drop(20)), 'dB'], 0.5),
    most(20, 'XLR, 20 kHz against 1 kHz, 10 m of cable', [drop(20_000), 'dB'], 0.5),
    most(3, 'Highest point of the curve up to 20 MHz, above 1 kHz', [top, 'dB'], 0.5),
    least(20, 'What is left out at 400 kHz', [drop(400_000), 'dB'], 20),
    least(2, 'Loudest into 10 000 ohm, supplies at their lowest', [dBu(level(mixer)), 'dBu'], 14),
    most(
      20,
      'Distortion at the loudest, by clipping',
      [distortion(mixer, 'v(both)', TONE) * 100, '%'],
      0.01,
    ),
    least(3, 'Contact 3 to ground: loudest', [level(grounded), 'V'], 1.95),
    most(
      3,
      'Contact 3 to ground: distortion, by clipping',
      [distortion(grounded, 'v(both)', TONE) * 100, '%'],
      0.01,
    ),
    most(
      3,
      'Contact 3 to ground: peak current of that amplifier',
      [amp * 1e3, 'mA'],
      SINK_LIMIT_AMP * 1e3,
    ),
    least(
      3,
      'How far from ringing, 1 to 100 m of cable, also with contact 3 to ground',
      [margin, '°'],
      45,
    ),
    least(
      20,
      'Hiss of converter, filter and amplifiers, below the loudest',
      [dB(loudest / all), 'dB'],
      100,
    ),
    most(
      20,
      'Of that, what filter and amplifiers add',
      [dB(all / (DAC_HISS * Math.SQRT2)), 'dB'],
      1,
    ),
  ];
  return { findings, curves: { short, long, mixer, grounded } };
};
