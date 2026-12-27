import { ADC_CLAMP_AMP, ADC_PIN_VRMS, dBu, OUT } from '../circuit/limits';
import { rail, raw } from '../circuit/power';
import { spice } from '../../../kit/bench/deck';
import { parts, partsOn } from './deck';
import { type Finding, known, most } from '../../../kit/bench/finding';
import { at, distortion, line, peak } from '../../../kit/bench/measure';
import { OPA167X, OWN } from '../../../kit/bench/models';
import { LEFT } from './outputs';
import { simulate } from '../../../kit/bench/simulate';

/** What comes in from outside: a guitar, a loud mixer, and 48 V into an output. All on the left side. */
const TONE = 1_000;
const RAILS = `VP VPLUS 0 ${spice(rail.plus[0])}\nVN VMINUS 0 ${spice(-rail.minus[0])}`;
const vrms = (dbu: number) => Math.sqrt(0.6) * 10 ** (dbu / 20);
const LEFT_IN =
  /^(LINE_L|TAP_NORMAL_L|TAP_LOUD_L|NORMAL_L|LOUD_L|ADC_NORMAL_L|ADC_LOUD_L|GUITAR_IN|GUITAR|INSTRUMENT_PICKED|INSTRUMENT_IN|ADC_INSTRUMENT)$/;
/**
 * A contact of the PCM1865: 10 000 ohm, and its own protection, which holds it at 0.3 V beyond 3.3 V. SLAS831D pages 13 and
 * 74. Harder than the real one, so its current here is the most that can be.
 */
const listener = (net: string) => `
R_${net} ${net} 0 10k
V_${net} ${net} C_${net} 0
DU_${net} C_${net} HOLD_TOP HOLDS
DL_${net} HOLD_BOTTOM C_${net} HOLDS`;
/** What any chip on +-6 V has at a contact: a diode to each supply. */
const guarded = (net: string) => `DU_${net} ${net} VPLUS D4148\nDL_${net} VMINUS ${net} D4148`;
/** A closed switch of the TMUX6234, SCDS442C page 12, and an open one, page 13: 19 pF. */
const closed = (from: string, to: string) => `RS_${to} ${from} ${to} 16`;
const open = (net: string) => `CS_${net} ${net} 0 19p`;
const HOLD = `VHT HOLD_TOP 0 3.25
VHB HOLD_BOTTOM 0 -3.25
.model HOLDS D(IS=1n N=1 RS=5)
.option method=gear`;
const inputs = (source: string, switches: readonly string[]) =>
  [
    ...[OPA167X, OWN, RAILS, source, HOLD, ...parts(['U24', ...partsOn(LEFT_IN)]), ...switches],
    ...['TAP_NORMAL_L', 'TAP_LOUD_L', 'GUITAR_IN'].map(guarded),
    ...['ADC_NORMAL_L', 'ADC_LOUD_L', 'ADC_INSTRUMENT'].map(listener),
  ].join('\n');
/** The program sends the guitar on, and takes both taps of Line in away. */
const GUITAR = [
  ...[open('TAP_NORMAL_L'), open('TAP_LOUD_L'), closed('GUITAR', 'INSTRUMENT_PICKED')],
  'RZ1 NORMAL_L 0 1k\nRZ2 LOUD_L 0 1k',
];
const LINE = [
  ...[closed('TAP_NORMAL_L', 'NORMAL_L'), closed('TAP_LOUD_L', 'LOUD_L')],
  open('INSTRUMENT_PICKED'),
];
const tone = (volt: number, ohm: number) =>
  `VS S 0 dc 0 sin(0 ${spice(volt * Math.SQRT2)} ${String(TONE)}) ac 1\nRS S LINE_L ${String(ohm)}`;
const TIME = 'tran 0.5u 6m 0 0.5u';

const guitar = (): readonly Finding[] => {
  // TI's model starts stuck at one of its supplies here, so this is our simple one.
  const loss = (ohm: number) =>
    simulate(
      `input-guitar-${String(ohm)}`,
      inputs(tone(1, ohm), GUITAR).replaceAll('GUITAR OPA167x', 'GUITAR OPASIMPLE'),
      [{ analysis: 'ac dec 40 10 100k', keep: ['vdb(ADC_INSTRUMENT)'] }],
    )[0];
  const [wire, pickup] = [loss(1), loss(10_000)];
  const NAME = 'vdb(ADC_INSTRUMENT)';
  const [loud] = simulate('input-guitar-loud', inputs(tone(vrms(10), 10_000), GUITAR), [
    { analysis: TIME, keep: ['v(ADC_INSTRUMENT)'] },
  ]);
  const level = peak(loud, 'v(ADC_INSTRUMENT)', 4e-3) / Math.SQRT2;
  return [
    most(
      14,
      'Guitar: lost by 10 000 ohm in the way, 1 kHz',
      [Math.abs(at(wire, NAME, 1000) - at(pickup, NAME, 1000)), 'dB'],
      0.2,
    ),
    known(14, 'Guitar: 20 kHz against 1 kHz, behind 10 000 ohm', [
      at(pickup, NAME, 1000) - at(pickup, NAME, 20_000),
      'dB',
    ]),
    most(14, 'Guitar at +10 dBu: at the converter', [level, 'V'], ADC_PIN_VRMS),
    most(
      14,
      'Guitar at +10 dBu: distortion, by clipping',
      [distortion(loud, 'v(ADC_INSTRUMENT)', TONE) * 100, '%'],
      0.01,
    ),
  ];
};
/** Ohm of the mixer. Between 50 and 600 is usual. A guess. */
export const MIXER_OHM = 150;
const lineIn = (): readonly Finding[] => {
  const run = (dbu: number, ohm: number) =>
    simulate(`input-line-${String(dbu)}-${String(ohm)}`, inputs(tone(vrms(dbu), ohm), LINE), [
      {
        analysis: TIME,
        keep: [
          'v(ADC_LOUD_L)',
          'v(ADC_NORMAL_L)',
          'i(V_ADC_NORMAL_L)',
          'v(LINE_L)',
          'v(GUITAR_IN)',
        ],
      },
    ])[0];
  const [loud, stiff, normal] = [run(24, MIXER_OHM), run(24, 0.01), run(14, MIXER_OHM)];
  const quiet = run(14, 0.01);
  const [LOUD, NORMAL] = ['v(ADC_LOUD_L)', 'v(ADC_NORMAL_L)'];
  const follower = line(loud, 'v(LINE_L)').map(
    (volt, i) => (volt - (line(loud, 'v(GUITAR_IN)')[i] ?? 0)) / 10_000,
  );
  return [
    most(
      15,
      'Line in, loud, +24 dBu: at the converter',
      [peak(loud, LOUD, 4e-3) / Math.SQRT2, 'V'],
      ADC_PIN_VRMS,
    ),
    most(
      15,
      'The same: distortion, from a mixer without any ohm',
      [distortion(stiff, LOUD, TONE) * 100, '%'],
      0.01,
    ),
    known(15, `The same: distortion, from a mixer with ${String(MIXER_OHM)} ohm`, [
      distortion(loud, LOUD, TONE) * 100,
      '%',
    ]),
    most(
      15,
      'The same: into the contact for "normal", which is not in use',
      [peak(loud, 'i(V_ADC_NORMAL_L)') * 1e3, 'mA'],
      ADC_CLAMP_AMP * 1e3,
    ),
    most(
      15,
      'The same: into the amplifier for the guitar',
      [Math.max(...follower.map(Math.abs)) * 1e3, 'mA'],
      10,
    ),
    most(
      15,
      'Line in, normal, +14 dBu: at the converter',
      [peak(normal, NORMAL, 4e-3) / Math.SQRT2, 'V'],
      ADC_PIN_VRMS,
    ),
    most(
      15,
      'The same: distortion, from a mixer without any ohm',
      [distortion(quiet, NORMAL, TONE) * 100, '%'],
      0.01,
    ),
    known(15, `The same: distortion, from a mixer with ${String(MIXER_OHM)} ohm`, [
      distortion(normal, NORMAL, TONE) * 100,
      '%',
    ]),
  ];
};

/** 100 m of cable, charged to 48 V, and then the two resistors of the mixer. Plugged in at 2.1 ms, while the loudest tone plays. */
const PLUGGED_AT = 2.1e-3;
const phantom = (): Readonly<{
  findings: readonly Finding[];
  curve: Readonly<Record<string, readonly number[]>>;
}> => {
  const contact = (net: string) => `
RM_${net} V48 P_${net} 6810
CM_${net} P_${net} 0 10n
SM_${net} P_${net} ${net} IN 0 PLUGGED`;
  const deck = [
    ...[
      OWN,
      ...parts([...LEFT, 'D51', 'D52', 'C1204', 'C1205'], {
        only: /^XLR_L_/,
        amplifier: 'OPASIMPLE',
        kept: { '10uF 25V': 0.48 },
      }),
    ],
    // The regulators give, but cannot take.
    `VGP GP 0 ${spice(rail.plus[0])}
DGP GP VPLUS GIVES
VGM GM 0 ${spice(-rail.minus[0])}
DGM VMINUS GM GIVES`,
    '.model GIVES D(IS=1u N=0.2 RS=0.2)',
    ...['V5 V5 0 5', 'VC MAIN_COIL 0 0.2', 'VM K1_M 0 1', 'V48 V48 0 48'],
    `VDP MAIN_L_P 0 dc 0 sin(0 2.9698 ${String(TONE)})\nVDN MAIN_L_N 0 dc 0 sin(0 -2.9698 ${String(TONE)})`,
    `VIN IN 0 pwl(0 0 ${spice(PLUGGED_AT)} 0 ${spice(PLUGGED_AT + 1e-6)} 1)`,
    '.option method=gear',
    ...['.model PLUGGED SW(VT=0.5 VH=0.4 RON=0.5 ROFF=1G)', 'RL XLR_L_HOT XLR_L_COLD 10k'],
    ...['BB both 0 V = V(XLR_L_HOT) - V(XLR_L_COLD)', contact('XLR_L_HOT'), contact('XLR_L_COLD')],
  ].join('\n');
  const SAFE = ['v(XLR_L_HOT)-v(XLR_L_HOT_SAFE)', 'v(XLR_L_COLD)-v(XLR_L_COLD_SAFE)'];
  const [curve = {}] = simulate('input-phantom', deck, [
    {
      analysis: 'tran 0.5u 12m 0 0.5u',
      keep: [
        'v(both)',
        'v(VPLUS)',
        'v(VMINUS)',
        'v(XLR_L_HOT)',
        ...SAFE,
        'v(XLR_L_HOT_SAFE)-v(XLR_L_HOT_AMP)',
      ],
    },
  ]);
  const surge = Math.max(...SAFE.map((name) => peak(curve, name))) / OUT.outer;
  const long =
    line(curve, 'x')
      .filter((_, i) => SAFE.some((name) => Math.abs(line(curve, name)[i] ?? 0) / OUT.outer > 0.05))
      .at(-1) ?? PLUGGED_AT;
  const steady = peak(curve, SAFE[0] ?? '', 8e-3) / OUT.outer;
  const findings = [
    most(
      4,
      '48 V plugged into XLR while it plays: peak current through the diodes',
      [surge, 'A'],
      0.6,
    ),
    most(
      4,
      'The same: how long it is above 0.05 A',
      [Math.max(long - PLUGGED_AT, 0) * 1e3, 'ms'],
      10,
    ),
    most(
      4,
      'The same: highest volt on +6 V',
      [Math.max(...line(curve, 'v(VPLUS)')), 'V'],
      raw.plus[0] + 0.3,
    ),
    most(
      4,
      'The same: watt in the 200 ohm, for as long as it lasts',
      [steady ** 2 * OUT.outer, 'W'],
      0.125,
    ),
    most(
      4,
      'The same: distortion of the tone while 48 V are there',
      [distortion(curve, 'v(both)', TONE) * 100, '%'],
      0.01,
    ),
    known(4, 'The same: the loudest tone while 48 V are there', [
      dBu(peak(curve, 'v(both)', 10e-3) / Math.SQRT2),
      'dBu',
    ]),
  ];
  return { findings, curve };
};

export const comesIn = () => {
  const { findings, curve } = phantom();
  return { findings: [...guitar(), ...lineIn(), ...findings], curves: { phantom: curve } };
};
