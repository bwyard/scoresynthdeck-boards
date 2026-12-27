import { expect, test } from 'vitest';
import { screwsOf } from '../../../kit/board';
import { between as apart, square } from '../../../kit/checks/board';
import { BOARD } from '../board';
import { ITEMS, SIZE } from './converter';
import { type Item, onBoard, roomOf } from '../../../kit/item';
import { G6K } from '../../../parts/g6k';
import type { Part } from '../../../kit/part';
import { PCM1865 } from '../../../parts/pcm1865';
import { PCM5242 } from '../../../parts/pcm5242';
import { PLUGS } from './plugs';
import { CUT, rail, raw } from './power';
import { CAPACITORS, type Farad } from '../../../parts/ceramic';
import { POLYMERS } from '../../../parts/large-capacitor';

const the = (name: string) => {
  const item = ITEMS.find((other) => other.name === name);
  if (item === undefined) throw new Error(`There is no ${name}`);
  return item;
};
const netOf = (name: string, pin: string) => the(name).nets[pin];
const namesOf = (part: Part) =>
  ITEMS.filter((item) => item.part.number === part.number).map(({ name }) => name);
/** Parts with two ends: from net to net. */
const joins = (item: Item, a: string, b: string) => {
  const nets = Object.values(item.nets);
  return nets.length === 2 && nets.includes(a) && nets.includes(b);
};
const between = (a: string, b: string) =>
  ITEMS.filter((item) => joins(item, a, b)).map(({ value, part }) => value ?? part.number);

test('the four converters out have their own data and their own address', () => {
  const dacs = namesOf(PCM5242);
  const address = (name: string) =>
    0x4c + (netOf(name, 'ADR1') === 'V3D' ? 1 : 0) + (netOf(name, 'ADR2') === 'V3D' ? 2 : 0);
  expect(dacs.map(address)).toEqual([0x4d, 0x4c, 0x4e, 0x4f]);
  expect(dacs.map((name) => netOf(name, 'DIN'))).toEqual([
    ...['DATA_MAIN', 'DATA_HEAD', 'DATA_AMP', 'DATA_MODULES'],
  ]);
});

test('all five converters get the same clocks and the same I2C', () => {
  const chips = [...namesOf(PCM5242), ...namesOf(PCM1865)];
  expect(chips).toHaveLength(5);
  const shared = ['BCK', 'LRCK', 'SDA', 'SCL'];
  expect(chips.map((name) => shared.map((pin) => netOf(name, pin)))).toEqual(
    chips.map(() => shared),
  );
});

test('everything is silent until the program says otherwise', () => {
  expect(namesOf(PCM5242).map((name) => netOf(name, 'XSMT'))).toEqual(Array(4).fill('MUTE_N'));
  expect(
    [
      ...['MUTE_N', 'MAIN_ON', 'AMP_ON', 'SUPPLY_ON', 'CLOCK_ON'],
      ...['PICK_A', 'PICK_B', 'PICK_GUITAR'],
    ].map((net) => between(net, 'GND')),
  ).toEqual(Array(8).fill(['10000ohm']));
  const fromPi = ['PI_MUTE_N', 'PI_MAIN_ON', 'PI_AMP_ON', 'PI_PULSE'];
  expect(fromPi.map((net) => between(net, 'GND'))).toEqual(Array(4).fill(['4700ohm']));
  const relays = namesOf(G6K);
  expect(relays).toHaveLength(3);
  expect(relays.flatMap((name) => [netOf(name, 'REST_A'), netOf(name, 'REST_B')])).toEqual(
    Array(6).fill('GND'),
  );
});

const LEGS = [
  ['MAIN_L_N', 'XLR_L_HOT', 'J5', 0],
  ['MAIN_L_P', 'XLR_L_COLD', 'J5', 2],
  ['MAIN_R_N', 'XLR_R_HOT', 'J6', 0],
  ['MAIN_R_P', 'XLR_R_COLD', 'J6', 2],
  ['AMP_L_N', 'AMP_TIP', 'J7', 0],
  ['AMP_R_N', 'AMP_RING', 'J7', 2],
] as const;
/** Every part of one output, with its own name taken out of the nets, so that all six can be compared. */
const structure = (from: string, to: string) => {
  const own = (net: string | null | undefined) =>
    net === from || net === to || net?.startsWith(`${to}_`) === true;
  const neutral = (net: string | null) => {
    if (net === from) return 'FROM';
    if (own(net)) return String(net).replace(to, 'TO');
    return String(net);
  };
  return (
    ITEMS.flatMap(({ name, part, nets, value }) => {
      const mine = Object.values(nets).filter(own).map(neutral);
      if (mine.length === 0) return [];
      // Of a part with two ends the other end counts too. Of a chip only the contacts of this output.
      const all =
        part.pins.length < 4 && !name.startsWith('J') ? Object.values(nets).map(neutral) : mine;
      return [
        `${/^[A-Z]+/.exec(name)?.[0] ?? ''} ${value ?? part.number} ${all.toSorted().join(' ')}`,
      ];
    })
      // Only left goes to the headphones from here, and only from the plus.
      .filter((line) => !line.startsWith('R 470ohm'))
      .map((line) => line.replace(/B\dB-PH/, 'BnB-PH'))
      .toSorted()
  );
};
test('all six outputs are built in the same way, left like right, hot like cold, tip like ring', () => {
  const [first, ...others] = LEGS.map(([from, to]) => structure(from, to));
  expect(first).toHaveLength(12);
  expect(others).toEqual(others.map(() => first));
});
test.each(LEGS)('%s reaches %s, and 48 V from there meets 200 ohm and two diodes', (...row) => {
  const [from, to, socket, contact] = row;
  expect(between(from, `${to}_MID`)).toEqual(['5100ohm 0.1%']);
  expect(between(`${to}_MID`, `${to}_SUM`)).toEqual(['5100ohm 0.1%']);
  expect(between(`${to}_SUM`, `${to}_AMP`)).toEqual(['10000ohm 0.1%', '150pF']);
  expect(between(`${to}_AMP`, `${to}_SAFE`)).toEqual(['49.9ohm 0.1%']);
  expect(between(`${to}_RELAY`, to)).toEqual(['200ohm']);
  const clamps = ITEMS.filter(({ nets }) => nets.MIDDLE === `${to}_SAFE`).map(({ nets }) => nets);
  expect(clamps).toEqual([{ ANODE: 'VMINUS', CATHODE: 'VPLUS', MIDDLE: `${to}_SAFE` }]);
  const contacts = namesOf(G6K).flatMap((name) =>
    ['A', 'B'].map((half) => [netOf(name, `ON_${half}`), netOf(name, `ARM_${half}`)]),
  );
  expect(contacts).toContainEqual([`${to}_SAFE`, `${to}_RELAY`]);
  expect(Object.values(the(socket).nets)[contact]).toBe(to);
});

/** Lines of a module place, with its letter taken out, so that both can be compared. */
const placeOf = (letter: 'A' | 'B') =>
  ITEMS.flatMap(({ part, nets, value }) => {
    const all = Object.values(nets).map(String);
    const isMine = all.some((net) =>
      new RegExp(`^(MOD|FROM)_${letter}_|^PULSE_${letter}$`).test(net),
    );
    if (!isMine || part.pins.length !== 2) return [];
    const neutral = all.map((net) => net.replace(new RegExp(`(^|_)${letter}(_|$)`), '$1X$2'));
    return [`${value ?? part.number} ${neutral.toSorted().join(' ')}`];
  }).toSorted();
test('both module places are the same, and each line has a resistor before it meets a chip', () => {
  expect(placeOf('A')).toEqual(placeOf('B'));
  // 6 at the plug, and 12 at the two amplifiers.
  expect(placeOf('A')).toHaveLength(18);
  const atPlug = Object.values(the('J10').nets).filter((net) => net !== 'GND');
  const chips = ITEMS.filter(({ name }) => /^[UD]/.test(name)).flatMap(({ nets }) =>
    Object.values(nets),
  );
  expect(atPlug.filter((net) => chips.includes(net ?? ''))).toEqual([]);
});
test('no supply reaches a module', () => {
  const nets = new Set(Object.values(the('J10').nets));
  expect([...nets].filter((net) => /^V|RAW/.test(net ?? ''))).toEqual([]);
  expect(between('MOD_A_QUIET', 'GND')).toEqual(['10ohm']);
});
test('what the switches pick at rest is Line in and the instrument of the microphone board', () => {
  // TMUX6234: low is B, SCDS442C page 27. TMUX6219: low is S1, SCDS420E page 32.
  expect(['S1B', 'S2B', 'S4B', 'S3B'].map((pin) => netOf('U22', pin))).toEqual([
    ...['TAP_NORMAL_L', 'TAP_NORMAL_R', 'TAP_LOUD_L', 'TAP_LOUD_R'],
  ]);
  expect(netOf('U23', 'S1')).toBe('INSTRUMENT');
});
test('with both modules picked, nothing but the guitar input hangs on the left contact of Line in', () => {
  const on = ITEMS.filter(({ nets }) => Object.values(nets).includes('LINE_L'));
  const ends = on.map(({ name, nets }) => [
    name,
    Object.values(nets).find((net) => net !== 'LINE_L'),
  ]);
  expect(Object.fromEntries(ends)).toEqual({
    ...{ C418: 'GND', J9: 'GND', R414: 'TAP_NORMAL_L', R416: 'TAP_LOUD_L' },
    ...{ R2401: 'GND', R2402: 'GUITAR_IN' },
  });
});

/** Table 38 and two sentences in the data sheet give the numbers of a smaller chip. These are of table 1, pages 4 and 5. */
test('the contacts of the PCM5242 are those of its table 1 and of the evaluation board', () => {
  const nr = (pin: string) => PCM5242.pins.indexOf(pin) + 1;
  expect(['SDA', 'SCL', 'ADR1', 'ADR2', 'SCK', 'MODE1', 'MODE2', 'XSMT'].map(nr)).toEqual([
    17, 18, 32, 22, 26, 23, 24, 1,
  ]);
});

type Lines = Readonly<Record<string, boolean>>;
/** What U14, U18 and U19 make of the lines, read from the nets and not from the drawing. */
const gates = (from: Lines): Lines => {
  const buffered = ['U18', 'U19'].flatMap((name) =>
    [1, 2].map(
      (n) =>
        [
          netOf(name, `${String(n)}Y`) ?? '',
          from[netOf(name, `${String(n)}A`) ?? ''] === true,
        ] as const,
    ),
  );
  const lines: Lines = { ...from, ...Object.fromEntries(buffered) };
  return Object.fromEntries(
    [1, 2, 3, 4].map((n) => {
      const net = (pin: string) => netOf('U14', `${String(n)}${pin}`) ?? '';
      return [net('Y'), lines[net('A')] === true && lines[net('B')] === true];
    }),
  );
};
const ALL = [false, true];
/** 10 ns for each volt at the flip-flop, 8 at the gates. SCES560H page 5, SCAS283W page 6. */
test('the gates and the flip-flop only hear lines with fast edges', () => {
  const drivers = new Map(
    ITEMS.flatMap(({ name, part, nets }) =>
      (part.kinds?.output ?? []).map((pin) => [nets[pin] ?? '', name] as const),
    ),
  );
  const inputs = ['U14', 'U15'].flatMap((name) =>
    (the(name).part.kinds?.input ?? []).map((pin) => netOf(name, pin) ?? ''),
  );
  const slow = inputs.filter((net) => net !== 'V3D' && !drivers.has(net));
  expect(slow).toEqual([]);
});
/** What a resistor of 10 000 ohm makes of it with 30 pF, and why the buffers are there: 220 ns for each volt. */
test('POWER_SEEN and the lines of the Pi are too slow for a gate, so they go through a buffer', () => {
  const riseNs = 2.2 * 10_000 * 30e-12 * 1e9;
  expect(riseNs / (0.8 * 3.3)).toBeGreaterThan(10);
  const slow = ['PI_MUTE_N', 'PI_MAIN_ON', 'PI_AMP_ON', 'POWER_SEEN'];
  const heard = slow.map((net) =>
    ITEMS.filter(
      ({ name, part, nets }) =>
        name.startsWith('U') && (part.kinds?.input ?? []).some((pin) => nets[pin] === net),
    ).map(({ part }) => part.number),
  );
  expect(heard).toEqual(slow.map(() => ['SN74LVC2G17DBVR']));
});

/** SLASE12A page 9: 5000 ohm or more. High up the capacitor behind the first resistor is a short circuit. */
test('no contact of a converter has to drive less than 5000 ohm in the range of the sound', () => {
  const outs = [
    ...['MAIN_L_P', 'MAIN_L_N', 'MAIN_R_P', 'MAIN_R_N'],
    ...['AMP_L_N', 'AMP_R_N', 'MOD_L_N', 'MOD_R_N'],
  ];
  const loads = outs.map((net) =>
    ITEMS.filter(({ nets, part }) => part.pins.length === 2 && Object.values(nets).includes(net)),
  );
  expect(loads.map((items) => items.map(({ value }) => value))).toEqual(
    outs.map(() => ['5100ohm 0.1%']),
  );
});
test('the headphone lines have the filter of the data sheet, and nothing else hangs on the converter', () => {
  const lines = ['HEAD_L_P', 'HEAD_L_N', 'HEAD_R_P', 'HEAD_R_N'];
  expect(lines.map((net) => between(net, `C_${net}`))).toEqual(lines.map(() => ['470ohm 0.1%']));
  expect(lines.map((net) => between(`C_${net}`, 'GND'))).toEqual(lines.map(() => ['1000pF']));
});
test('every input that is used has its small capacitor, and it is one that keeps its value', () => {
  const used = Object.values(the('U4').nets).filter((net) =>
    /^ADC_(MIC|INS|BUI|LOUD|NORMAL)/.test(net ?? ''),
  );
  expect(used).toHaveLength(8);
  const small = used.map((net) => between(net ?? '', 'GND'));
  expect(
    small.every(
      ([farad = '1uF'], i) => small[i]?.length === 1 && CAPACITORS[farad as Farad].kind === 'C0G',
    ),
  ).toBe(true);
});
test('all resistors in the way of the sound are thin film', () => {
  const sound =
    /^(MAIN|AMP|HEAD|MOD)_[LR]_[PN]$|_(MID|SUM|AMP|SAFE|PLUS|MINUS)$|^(TAP_)?(LOUD|NORMAL)_|_IN$|^FROM_/;
  // One keeps an empty input at 0 V, and one is in a line with data.
  const supplies = /^(RAW_)?(VPLUS|VMINUS|PLUS|MINUS)|^RAW_/;
  const others = ['R105', 'R411'];
  const thick = ITEMS.filter(
    ({ name, part, nets }) =>
      part.number.startsWith('RC0603') &&
      !others.includes(name) &&
      Object.values(nets).some((net) => sound.test(net ?? '') && !supplies.test(net ?? '')),
  );
  expect(thick.map(({ name }) => name)).toEqual([]);
});

test('no line of the Pi makes a sound while ARMED is off, whatever the others say', () => {
  const states = ALL.flatMap((a) => ALL.flatMap((b) => ALL.map((c) => [a, b, c] as const)));
  const heard = states
    .map(([a, b, c]) => gates({ PI_MUTE_N: a, PI_MAIN_ON: b, PI_AMP_ON: c, ARMED: false }))
    .filter((out) => out.MUTE_N === true || out.MAIN_ON === true || out.AMP_ON === true);
  expect(states).toHaveLength(8);
  expect(heard).toEqual([]);
});
test('ARMED goes when the power does, and only comes back when the Pi asks for sound again', () => {
  expect(the('U15').nets).toMatchObject({
    ...{ CLK: 'ASK_MUTE_N', D: 'V3D', Q: 'ARMED', CLR_N: 'POWER_OK' },
  });
  expect([netOf('U10', 'PG'), netOf('U16', 'RESET_N')]).toEqual(['POWER_SEEN', 'POWER_SEEN']);
  expect(between('POWER_SEEN', 'V3D')).toEqual(['10000ohm']);
  expect(gates({ POWER_SEEN: false }).SUPPLY_ON).toBe(false);
  expect(gates({ POWER_SEEN: true }).SUPPLY_ON).toBe(true);
  expect([netOf('U11', 'ENP'), netOf('U11', 'ENN')]).toEqual(['SUPPLY_ON', 'SUPPLY_ON']);
});
test('a Pi without power cannot be fed by the board, nor the board by the Pi', () => {
  const direct = new Set(Object.values(the('J1').nets).concat(Object.values(the('J2').nets)));
  // These chips let go without power, and the resistors keep the current small.
  const gated = new Set(['U13', 'U18', 'U19', 'U25', 'J1', 'J2']);
  const wrong = ITEMS.filter(
    ({ name, nets }) =>
      !gated.has(name) &&
      !/^(R|TP)/.test(name) &&
      Object.values(nets).some((net) => net !== 'GND' && direct.has(net)),
  );
  expect(wrong.map(({ name }) => name)).toEqual([]);
});

/** The highest that each net can be, in volt. What is not named here comes from 3.3 V. */
const HIGHEST: Readonly<Record<string, number>> = {
  ...{ V5_PLUG: CUT.stopsAbove[1], V5: CUT.stopsAbove[1], V5_SWITCHER: CUT.stopsAbove[1] },
  ...{
    V5_QUIET: CUT.stopsAbove[1],
    GUARD_SLOW: 5.5,
    GUARD_WAIT: 2.72,
    BOOST_COMP: CUT.stopsAbove[1],
  },
  ...{ INVERT_COMP: CUT.stopsAbove[1], RAW_PLUS: raw.plus[1], RAW_MINUS: raw.minus[1] },
  ...{ VPLUS: rail.plus[1], VMINUS: rail.minus[1], CLEAN_SLOW: 1.21, LOUD_L: 6, LOUD_R: 6 },
  ...{ NORMAL_L: 6, NORMAL_R: 6, LINE_L: 17.4, LINE_R: 17.4, GUITAR_IN: 6.7 },
  ...{ FROM_A_L: 6.2, FROM_A_R: 6.2, FROM_B_L: 6.2, FROM_B_R: 6.2 },
};
const heldBy = ({ nets }: Item) =>
  Object.values(nets).reduce(
    (sum, net) => sum + (net === 'GND' ? 0 : (HIGHEST[net ?? ''] ?? 3.4)),
    0,
  );
const CERAMIC = ITEMS.filter(
  ({ name, value }) => name.startsWith('C') && value !== undefined && value in CAPACITORS,
);
test('every ceramic capacitor takes a third more than the most it can get', () => {
  const wrong = CERAMIC.filter(
    (item) => heldBy(item) * 1.33 > CAPACITORS[item.value as Farad].volt,
  );
  expect(CERAMIC.length).toBeGreaterThan(70);
  expect(wrong.map((item) => `${item.name} ${String(heldBy(item))}`)).toEqual([]);
});
test('every polymer capacitor gets no more than its maker recommends for a long life', () => {
  const found = ITEMS.filter(({ part }) => part.number.startsWith('T5'));
  const known = found.flatMap((item) =>
    POLYMERS.filter(({ number }) => number === item.part.number).map((part) => ({ item, part })),
  );
  expect(known.map(({ item }) => item.name)).toEqual(found.map(({ name }) => name));
  expect(known.length).toBeGreaterThan(0);
  const wrong = known.filter(({ item, part }) => heldBy(item) > part.volt * part.share);
  expect(wrong.map(({ item }) => `${item.name} ${String(heldBy(item))}`)).toEqual([]);
});
test('only C1006 is an empty place, on the 5 V and with plus on plus', () => {
  expect(ITEMS.filter(({ isLeftOut }) => isLeftOut === true).map(({ name }) => name)).toEqual([
    'C1006',
  ]);
  expect(the('C1006').nets).toEqual({ PLUS: 'V5', MINUS: 'GND' });
});
test('capacitors that shape the sound keep their value under voltage', () => {
  const shaping = CERAMIC.filter(({ nets }) =>
    Object.values(nets).some((net) =>
      /_(MID|SUM|AMP)$|^LINE_|^C_HEAD_|^FROM_|^GUITAR/.test(net ?? ''),
    ),
  );
  expect(shaping).toHaveLength(31);
  expect(new Set(shaping.map(({ value }) => CAPACITORS[value as Farad].kind))).toEqual(
    new Set(['C0G']),
  );
});

test('a surge to a supply has somewhere to go, and each coil has its diode', () => {
  const diodes = (from: string, to: string) =>
    ITEMS.filter(({ nets }) => nets.ANODE === from && nets.CATHODE === to && !('MIDDLE' in nets));
  expect(diodes('GND', 'VPLUS')).toHaveLength(1);
  expect(diodes('VMINUS', 'GND')).toHaveLength(1);
  // Around U12, when an output is held up longer than the input.
  expect(diodes('VPLUS', 'RAW_PLUS')).toHaveLength(1);
  expect(diodes('RAW_MINUS', 'VMINUS')).toHaveLength(1);
  expect(diodes('GND', 'V5_PLUG')).toHaveLength(1);
  expect(diodes('MAIN_COIL', 'V5')).toHaveLength(2);
  expect(diodes('AMP_COIL', 'V5')).toHaveLength(1);
});

test('nothing gets 5 V without going through U10', () => {
  const direct = ITEMS.filter(({ nets }) => Object.values(nets).includes('V5_PLUG'));
  expect(direct.map(({ name }) => name).toSorted()).toEqual([
    'C1001',
    'D50',
    'J3',
    'R1001',
    'TP1',
    'U10',
  ]);
});

test('no two plugs can be swapped, except the two XLR and the two for modules', () => {
  const plugs = PLUGS;
  const counts = plugs
    .filter(({ name }) => name !== 'J6' && name !== 'J11')
    .map(({ part }) => part.pins.length);
  expect(new Set(counts).size).toBe(counts.length);
  expect(Object.values(the('J5').nets).map((net) => net?.replace('_L_', '_R_'))).toEqual(
    Object.values(the('J6').nets),
  );
  expect(Object.values(the('J10').nets).map((net) => net?.replace('_A_', '_B_'))).toEqual(
    Object.values(the('J11').nets),
  );
});

// VPOS and VNEG of U11 only measure, and U12 has its own in front of it.
/** From one contact to the nearest end of a capacitor on the same net. */
const nearest = (chip: Item, pin: string) => {
  const padAt = (item: Item, name: string) => {
    const [, x = 0, y = 0] = item.part.pads[item.part.pins.indexOf(name)] ?? [];
    return onBoard(item.at, [x, y]);
  };
  const [x, y] = padAt(chip, pin);
  const ends = ITEMS.filter(({ name }) => name.startsWith('C')).flatMap((item) =>
    item.part.pins
      .filter((end) => item.nets[end] === chip.nets[pin])
      .map((end) => padAt(item, end)),
  );
  return Math.min(...ends.map(([a, b]) => Math.hypot(a - x, b - y)));
};
const SUPPLIES = [
  ...['V5_PLUG', 'V5', 'V5_SWITCHER', 'V5_QUIET', 'RAW_PLUS', 'RAW_MINUS'],
  ...['VPLUS', 'VMINUS', 'V3A', 'V3P', 'V3D', 'V3M'],
];
const FED = ITEMS.filter(({ name }) => name.startsWith('U')).flatMap((chip) =>
  Object.entries(chip.nets)
    .filter(([pin, net]) => SUPPLIES.includes(net ?? '') && !/^(ADR|MODE|EN|VPOS|VNEG)/.test(pin))
    .map(([pin]) => ({ name: `${chip.name} ${pin}`, chip, pin })),
);
test.each(FED)('$name has a capacitor within 5 mm', ({ chip, pin }) => {
  expect(nearest(chip, pin)).toBeLessThan(5);
});

const SCREWS = screwsOf(BOARD);
/** The other half of a JST PH is as large as the body, and the wires leave upwards. JST, pages 21 and 22. */
test('two plugs next to each other leave 0.8 mm between them, and so does a screw', () => {
  const bodies = PLUGS.map((plug) => [plug.name, roomOf(plug)] as const);
  const near = bodies.flatMap(([name, room], i) => [
    ...bodies.slice(i + 1).map(([other, to]) => [`${name} ${other}`, apart(room, to)] as const),
    ...SCREWS.map((at) => [`${name} screw`, apart(room, square(at, 2.5))] as const),
  ]);
  expect(near.filter(([, room]) => room < 0.8)).toEqual([]);
});
test('every plug is at an edge, and says what it is for', () => {
  const [x, y] = [SIZE.width / 2, SIZE.height / 2];
  const far = PLUGS.filter((plug) => {
    const [left, bottom, right, top] = roomOf(plug);
    return Math.min(left + x, x - right, bottom + y, y - top) > 1.5;
  });
  expect(far.map(({ name }) => name)).toEqual([]);
  expect(new Set(PLUGS.map(({ says }) => says)).size).toBe(PLUGS.length);
});

test('each supply, clock and line with data can be reached with a probe', () => {
  const reached = ITEMS.filter(({ name }) => name.startsWith('TP')).map(({ nets }) => nets.TEST);
  const chips = ITEMS.filter(({ name }) => name.startsWith('U'));
  const wanted = chips.flatMap(({ nets }) =>
    Object.entries(nets)
      .filter(([pin]) =>
        /^(BCK|LRCK|DIN|SDA|SCL|SCK|XSMT|OUT|OUTP|OUTN|VPOS|VNEG|AVDD|CPVDD|DVDD)$/.test(pin),
      )
      .map(([, net]) => net),
  );
  // The clocks of our own can be reached at their source, in front of the four equal ways.
  const own = /^(DAC_|V5_GATED|MCLK_)/;
  expect(
    [...new Set(wanted)].filter((net) => !reached.includes(net) && !own.test(net ?? '')),
  ).toEqual([]);
  expect(reached.filter((net) => net === 'GND')).toHaveLength(3);
});
