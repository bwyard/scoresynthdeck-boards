import { DAC_LEG_PEAK, lineLoadOhm, lostVolt, OUT, SEND_OHM, TO_HEADPHONES } from './limits';

/**
 * Can every supply do its work on the worst day? 5 V as low as allowed, everything as loud as it goes, every socket
 * joined to ground, hot, and each part at the bad end of what its data sheet promises. Typical values are only used
 * where a data sheet gives nothing else, and those are marked.
 *
 * Sources, all pages opened: PCM5242 SLASE12A page 10; PCM1865 SLAS831D page 14; OPA1679 SBOS855E page 8; TPS25947
 * SLVSFC9C pages 8 to 11; TPS65130 SLVS493E pages 4, 5, 17, 18; TPS7A39 SBVS263B section 5.5; TPS7A20 SBVS338H page 7;
 * Omron G6K pages 3 and 4; JST PH page 21; Bourns MH and SRN4018 page 1; ASE of Abracon page 1.
 */
export const PLUG = { least: 4.75, most: 5.25 } as const;
/** The air in the closed case, nr 32 of the document. */
const AIR = 60;
/** 1 % resistors, both at the bad end. */
const LOW = 0.99;
const HIGH = 1.01;
const above = (upper: number, lower: number) => 1 + upper / lower;

/** Ohm in the way of the 5 V: 0.3 m of wire AWG24 there and back at 0.084 ohm per m, and four old contacts of 0.02. */
const WIRE = 2 * 0.3 * 0.084 + 4 * 0.02;
const FERRITE = 0.02;
/** Hot, up to 125 °C inside. */
const SWITCH = 0.045;

/** In ampere. */
const MILLI = 1e-3;
/** Each amplifier while nothing plays. SBOS855E page 8. */
const AWAKE = 2.8 * MILLI;
const AMPLIFIERS = 13;
/** At the top of the wave: one contact of a socket joined to ground. */
const LEG = DAC_LEG_PEAK / (OUT.inner + OUT.outer);
/** A short circuit in the cable to the headphone board, one side. */
const HEADPHONE = DAC_LEG_PEAK / TO_HEADPHONES.series;
/** One side of one module place joined to ground, and one side of the sound that comes from a module. */
const SEND = DAC_LEG_PEAK / (OUT.inner + SEND_OHM);
const RECEIVE = DAC_LEG_PEAK / lineLoadOhm;
/** Converters out for the sockets and headphones. The fourth, for the modules, has its own supply. */
const CONVERTERS = 3;
/** Its data sheet has only typical values, so 30 % more. A guess. */
const ADC = { analog: 31 * 1.3, digital: 10 * 1.3 };
/** ASE page 1. */
const OSCILLATOR = 13;
/** Its buffer: 40 mA at 100 MHz (SNAS791D page 6), so 10 at 24.6 MHz, and 5 for the wires. */
const CLOCK_BUFFER = 15;
/** Logic chips and pull-ups. */
const LOGIC = 5;
export const LOAD = {
  /**
   * One supply of the amplifiers at the top of the wave, with every output joined to ground. The two contacts of an XLR
   * always go opposite ways, so only one of them asks this supply. At Amp both may.
   */
  amplifiers: AMPLIFIERS * AWAKE + (2 + 2) * LEG + 2 * HEADPHONE + 4 * SEND + 4 * RECEIVE,
  /** Both supplies together at that moment. */
  both: 2 * AMPLIFIERS * AWAKE + 6 * LEG + 2 * HEADPHONE + 4 * SEND + 4 * RECEIVE,
  /** AVDD and CPVDD are one number in the data sheet. So each of the two regulators has to be able to give all of it. */
  analog: MILLI * (CONVERTERS * 32 + ADC.analog),
  modules: MILLI * 32,
  digital: MILLI * ((CONVERTERS + 1) * 15 + ADC.digital + OSCILLATOR + CLOCK_BUFFER + LOGIC),
  /** Coils of 194 ohm, 10 % less when they are cold. */
  relays: (3 * PLUG.most) / (194 * 0.9),
} as const;

/** Resistors of the supplies, in ohm. */
export const LIMIT = {
  ...{ upper: 33_000, middle: 1_780, lower: 10_000, current: 2_740 },
  /** From V5, for "the power is there". */
  there: [27_000, 10_000],
} as const;
export const RAW = { plus: [681_000, 130_000], minus: [750_000, 121_000] } as const;
export const RAIL = { plus: [40_200, 10_000], minus: [49_900, 10_000] } as const;

const [rawPlus, rawMinus] = [above(RAW.plus[0], RAW.plus[1]), RAW.minus[0] / RAW.minus[1]];
/** Lowest and highest, in volt. The minus ones without their sign. */
export const raw = {
  plus: [1.189 * (1 + (rawPlus - 1) * (LOW / HIGH)), 1.237 * (1 + (rawPlus - 1) * (HIGH / LOW))],
  minus: [
    1.2 * rawMinus * (LOW / HIGH) - 0.024 * (1 + rawMinus),
    1.225 * rawMinus * (HIGH / LOW) + 0.024 * (1 + rawMinus),
  ],
} as const;
export const rail = {
  plus: [5.96 * 0.985 * 0.985, 5.96 * 1.015 * 1.015],
  minus: [5.93 * 0.97 * 0.985, 5.93 * 1.03 * 1.015],
} as const;
/** What the two regulators for the amplifiers need between in and out at 150 mA, at most. */
const DROPOUT = { plus: 0.5, minus: 0.4 } as const;

/** Read from figures 8-4 and 8-10 at 45 mA, 0.8 and 0.72, and then 5 less. Typical is all there is. */
const EFFICIENCY = 0.67;
const rawWatt = raw.plus[1] * LOAD.both;
const at3V = LOAD.analog + LOAD.modules + LOAD.digital + LOAD.relays;
/** The switching supply takes more when 5 V is lower, so this goes round until it does not change. */
const settle = (volt: number, rounds: number): readonly [volt: number, amp: number] => {
  const amp = at3V + rawWatt / EFFICIENCY / volt;
  const next = PLUG.least - amp * (WIRE + SWITCH + 2 * FERRITE);
  return rounds === 0 ? [volt, amp] : settle(next, rounds - 1);
};
const [board, amp] = settle(PLUG.least, 20);
export const BOARD = { volt: board, amp, watt: PLUG.least * amp } as const;
/**
 * What it takes on a usual day, for the battery: 5.0 V, music at a normal level, all relays on, the clock of the Pi.
 * Typical values of the same pages. The amplifiers are counted at rest, because music into a mixer adds only a few mW.
 */
const TYPICAL = {
  ...{ volt: 5, converter: 24 + 12, asleep: 0.7, adc: 31 + 10, relay: 23.2 },
  ...{ amplifier: 2, plus: 1.213 * rawPlus, minus: 1.213 * rawMinus },
};
const usualWatt = (converters: number, asleep: number) =>
  MILLI *
  (TYPICAL.volt *
    (converters * TYPICAL.converter +
      asleep * TYPICAL.asleep +
      TYPICAL.adc +
      LOGIC +
      3 * TYPICAL.relay) +
    (AMPLIFIERS * TYPICAL.amplifier * (TYPICAL.plus + TYPICAL.minus)) / EFFICIENCY);
export const USUAL = { withModules: usualWatt(4, 0), without: usualWatt(3, 1) } as const;
/** What the deck has to give. The board cuts itself off above this. */
export const DECK = { volt: PLUG.least, amp: 1.4 } as const;

/** Volts where the 5 V are let in, or cut off. The four resistors for this are 0.1 %. */
const FINE = { low: 0.999, high: 1.001 } as const;
const total = LIMIT.upper + LIMIT.middle + LIMIT.lower;
const RATIO = {
  under: total / (LIMIT.middle + LIMIT.lower),
  over: total / LIMIT.lower,
  there: above(...LIMIT.there),
} as const;
/** What the contacts take or give themselves, 0.1 µA, through the upper resistors. */
const LEAK = 0.1e-6 * (LIMIT.upper + LIMIT.middle);
const least = (ratio: number, volt: number) =>
  volt * (1 + (ratio - 1) * (FINE.low / FINE.high)) - LEAK;
const most = (ratio: number, volt: number) =>
  volt * (1 + (ratio - 1) * (FINE.high / FINE.low)) + LEAK;
/** SLVSFC9C page 9: rising 1.183 to 1.223 V, falling 1.076 to 1.116 V, the same for all three. */
export const CUT = {
  /** It has let the 5 V in when they are this high, at the latest. */
  startsBelow: most(RATIO.under, 1.223),
  stopsBelow: [least(RATIO.under, 1.076), most(RATIO.under, 1.116)],
  stopsAbove: [least(RATIO.over, 1.183), most(RATIO.over, 1.223)],
  /** At V5: from here on the power counts as good, and below the second one it does not any more. */
  thereFrom: most(RATIO.there, 1.223),
  goneBelow: [least(RATIO.there, 1.076), most(RATIO.there, 1.116)],
} as const;
/** TPS65130: recommended up to 5.5 V, and never above 6. SLVS493E page 4. */
export const SWITCHER_VOLT = 5.5;
/** At the chip, behind the wire, with everything on. */
export const atSwitch = PLUG.least - amp * WIRE;

/** The current in each coil at its highest. TI's equations 3 and 4, which count with 64 %. */
const coil = {
  plus: (raw.plus[1] / (board * 0.64)) * LOAD.amplifiers,
  minus: ((board + raw.minus[1]) / (board * 0.64)) * LOAD.amplifiers,
};
/** 81 % of 4.5 V at 70 °C, Omron's own curve, and what the transistor keeps, MMBT3904 Rev. 1.1.0 page 3. */
const RELAY_VOLT = 0.81 * 4.5 + 0.3;

/** Lowest and highest, in ampere. SLVSFC9C page 9 has 0.85 to 1.15 for 3320 ohm, and page 30 says that it goes with 1/R. */
export const CURRENT_LIMIT = [
  (0.85 * 3_320) / LIMIT.current,
  (1.15 * 3_320) / LIMIT.current,
] as const;

type Margin = Readonly<{
  /** Ampere that are asked for, and that the part gives for certain. */
  asked: number;
  given: number;
  /** Volts that are there, and that are needed. */
  volt: number;
  needed: number;
}>;
const threeVolt = (load: number): Margin => ({
  ...{ asked: load, given: 0.3, volt: board },
  // 3.3 V at 1.5 % too high, and what the regulator keeps at 300 mA. SBVS338H page 6 gives less than 0.2 V.
  needed: 3.3 * 1.015 + 0.2,
});
/** One line for each supply. */
export const MARGINS: Readonly<Record<string, Margin>> = {
  '5 V': { asked: amp, given: CURRENT_LIMIT[0], volt: atSwitch, needed: CUT.stopsBelow[1] },
  '+7.5 V': { asked: coil.plus, given: 0.7, volt: raw.plus[0], needed: PLUG.most + 0.5 },
  '-7.5 V': { asked: coil.minus, given: 0.7, volt: board, needed: 2.7 },
  '+6 V': {
    ...{ asked: LOAD.amplifiers, given: 0.15 },
    ...{ volt: raw.plus[0], needed: rail.plus[1] + DROPOUT.plus },
  },
  '-6 V': {
    ...{ asked: LOAD.amplifiers, given: 0.15 },
    ...{ volt: raw.minus[0], needed: rail.minus[1] + DROPOUT.minus },
  },
  '3.3 V A': threeVolt(LOAD.analog),
  '3.3 V P': threeVolt(LOAD.analog),
  '3.3 V M': threeVolt(LOAD.modules),
  '3.3 V D': threeVolt(LOAD.digital),
  Relays: { asked: LOAD.relays, given: Infinity, volt: board, needed: RELAY_VOLT },
};
/** 0.2 means that the part can give 20 % more than is asked. */
export const spareAmp = ({ asked, given }: Margin) => given / asked - 1;
export const spareVolt = ({ volt, needed }: Margin) => volt - needed;

/** Watt in each chip, with the sound of all outputs at its loudest for a long time. */
const mean = AMPLIFIERS * AWAKE + (LOAD.both - 2 * AMPLIFIERS * AWAKE) / Math.PI;
/** The chip of the main outputs has the most to do: four contacts, and the lines to the headphone board. */
const busiest = 4 * AWAKE + (4 * LEG + 2 * HEADPHONE) / Math.PI;
const heat = {
  TPS7A39: (raw.plus[1] - rail.plus[0] + (raw.minus[1] - rail.minus[0])) * mean,
  TPS65130: 2 * raw.plus[1] * mean * (1 / EFFICIENCY - 1),
  TPS259474: amp * amp * SWITCH,
  'TPS7A20, analog': (PLUG.most - 3.3) * LOAD.analog,
  'TPS7A20, digital': (PLUG.most - 3.3) * LOAD.digital,
  OPA1679: (rail.plus[1] + rail.minus[1]) * busiest,
} as const;
/** °C for each watt, on the board that the maker measures with. Ours is smaller. */
const RISE: Readonly<Record<keyof typeof heat, number>> = {
  TPS7A39: 44.4,
  TPS65130: 34.1,
  TPS259474: 74.5,
  'TPS7A20, analog': 187.1,
  'TPS7A20, digital': 187.1,
  OPA1679: 127,
};
/** °C inside each chip. 125 is the most for all of them. */
export const INSIDE = Object.fromEntries(
  Object.entries(heat).map(([name, watt]) => [name, AIR + watt * RISE[name as keyof typeof heat]]),
);

/** Volts left at the top of the loudest wave before an amplifier clips, while it gives this many ampere. */
export const headroom = (load: number) =>
  Math.min(rail.plus[0], rail.minus[0]) - lostVolt(load) - DAC_LEG_PEAK;

/** What is left of a capacitor: from the maker's page for this voltage, 10 % less when new, and 15 % when hot or cold. */
const left = (micro: number, kept: number) => micro * kept * 0.9 * 0.85;
export const FARAD = {
  /** Two of 22 and one of 10, at 7.9 V. TI wants 12 for 10 mV of ripple, SLVS493E page 14. */
  raw: 2 * left(22, 0.6) + left(10, 0.52),
  /** One of 10 at 6.2 V. The regulator needs 2.2, SBVS263B section 5.3. */
  rail: left(10, 0.63),
  /** One of 1 at 3.6 V. The regulator needs 0.5, SBVS338H page 5. */
  threeVolt: left(1, 0.9),
  /** The large one, 20 % less when new, and three of 10 at 5.25 V. */
  five: 100 * 0.8 + 3 * left(10, 0.71),
} as const;

/** SLVSFC9C page 30, equation 4: 2000 / 10 000 pF is 0.2 V in each ms. The current behind it can be 3.82 instead of 2.21 µA. */
const SLOPE = { typical: 200, fastest: (200 * 3.82) / 2.21 / 0.9 } as const;
/** Seconds until 5 V are there. */
export const RISES_IN = PLUG.most / SLOPE.typical;
/** The capacitors at their largest, filled in that time. The deck sees this and not a short circuit. */
export const INRUSH = (120 + 4 * 11) * 1e-6 * SLOPE.fastest;

/**
 * The same with C1006, which is not fitted: 20 % more than its name says. While the 5 V rise the amplifiers and relays are
 * still off, so of the rest only the 3.3 V count, here at their most.
 */
const FITTED = 1.2 * 1_500e-6;
const AWAKE_AT_START = LOAD.analog + LOAD.modules + LOAD.digital;
const startWith = (extra: number) => {
  const capacitors = INRUSH + extra * SLOPE.fastest;
  const all = capacitors + AWAKE_AT_START;
  return {
    ...{ capacitors, all, usual: (120e-6 + extra / 1.2) * SLOPE.typical },
    /** In U10, on average. SLVSFC9C page 45, equation 15. */
    watt: (all * PLUG.most) / 2,
  };
};
export const STARTS = { without: startWith(0), fitted: startWith(FITTED) } as const;

/** The switching supply in the sound: ripple, times what is left of it behind the regulator and the amplifier. */
const SWITCHING = 1.38e6;
const COIL_HENRY = 4.7e-6;
/** What the capacitors add with their own resistance and wires. A guess, and generous. */
const CAPACITOR_OHM = 0.01;
const downBy = (dB: number) => 10 ** (-dB / 20);
/** dB, read from figures 5-4 and 5-5 of the TPS7A39 and 6-12 of the OPA1679, the worse of plus and minus. Typical. */
export const HARMONICS = [
  { times: 1, regulator: 55, amplifier: 28 },
  { times: 2, regulator: 48, amplifier: 22 },
  { times: 3, regulator: 40, amplifier: 19 },
  { times: 7, regulator: 30, amplifier: 12 },
] as const;
const duty = raw.minus[1] / (raw.minus[1] + board);
const rippleVolt =
  (LOAD.amplifiers * duty) / (SWITCHING * FARAD.raw * 1e-6) +
  (coil.minus + board / (SWITCHING * COIL_HENRY) / 2) * CAPACITOR_OHM;
/** Volts at the socket for each of them. The amplifier turns signals over, so what comes in at its supply counts twice. */
export const noise = HARMONICS.map(({ times, regulator, amplifier }) => ({
  hertz: times * SWITCHING,
  volt: ((rippleVolt / times) * 2 * downBy(regulator) * downBy(amplifier)) / Math.SQRT2,
}));
export const RIPPLE = rippleVolt;

/** What happens when somebody pulls the 5 V: how long the relays need, and how long 5 V lasts. In seconds. */
export const PULLED = {
  /** Omron, page 3, "Release time". */
  relays: 3e-3,
  /** Down to where the 3.3 V go too. Without the relays, they let go at once. */
  lasts: (FARAD.five * 1e-6 * (CUT.stopsBelow[0] - 3.5)) / (amp - LOAD.relays),
} as const;
