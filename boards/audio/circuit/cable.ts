import type { Item } from '../../../kit/item';
import { PLUGS } from './plugs';

/**
 * The cable between the Pi and plugs J1 and J2, contact by contact.
 *
 * Where each GPIO is on the header of the Pi: Raspberry Pi's own tool,
 * https://github.com/raspberrypi/utils/blob/master/pinctrl/gpiolib.c. Three of them also in its paper RP-009699-WP-1, table 5.
 */
export const HEADER: Readonly<Record<number, number>> = {
  ...{ 0: 27, 1: 28, 2: 3, 3: 5, 4: 7, 5: 29, 6: 31, 7: 26, 8: 24, 9: 21, 10: 19, 11: 23, 12: 32 },
  ...{ 13: 33, 14: 8, 15: 10, 16: 36, 17: 11, 18: 12, 19: 35, 20: 38, 21: 40, 22: 15, 23: 16 },
  ...{ 24: 18, 25: 22, 26: 37, 27: 13 },
};
export const HEADER_GROUND: readonly number[] = [6, 9, 14, 20, 25, 30, 34, 39];
export const HEADER_5V: readonly number[] = [2, 4];

const GPIO: Readonly<Record<string, number>> = {
  ...{ PI_BCK: 18, PI_LRCK: 19, PI_DATA_MAIN: 21, PI_DATA_HEAD: 23, PI_DATA_AMP: 25 },
  ...{ PI_DATA_MODULES: 27, DATA_IN_1: 20, DATA_IN_2: 22, PI_SDA: 2, PI_SCL: 3, PI_MUTE_N: 6 },
  ...{ PI_MAIN_ON: 16, PI_AMP_ON: 17, INPUTS_THERE: 5, PI_ARMED: 4, PI_PULSE: 0 },
};
/** The grounds, by our contact. Never 39: a plug that is turned round would join it to the 5 V of the Pi. */
const GROUND: Readonly<Record<string, readonly number[]>> = {
  J1: [14, 34, 30, 20, 25, 9],
  J2: [6],
};
/** Our contacts that are twisted together, the ground first. */
const TWISTED: Readonly<Record<string, readonly (readonly number[])[]>> = {
  J1: [
    [1, 2],
    [3, 4],
    [5, 6],
    [8, 7, 9],
    [12, 10, 11],
    [14, 13],
  ],
  J2: [[2, 1, 3]],
};
/** Centimetres. Our judgement, not measured: sound has a clock of 3.072 MHz, control at most 0.4 MHz. */
export const LONGEST = { J1: 15, J2: 30 } as const;

export type Wire = Readonly<{
  plug: string;
  contact: number;
  net: string;
  gpio?: number;
  header: number;
  /** The other contacts of the same plug in its twist. */
  partners: readonly number[];
  longest: number;
}>;
const wires = ({ name, nets }: Item): readonly Wire[] => {
  const all = Object.values(nets).map((net) => net ?? '');
  return all.map((net, i) => {
    const contact = i + 1;
    const gpio = GPIO[net];
    const nr = all.slice(0, i).filter((other) => other === 'GND').length;
    const twist = TWISTED[name]?.find((group) => group.includes(contact)) ?? [];
    return {
      ...{ plug: name, contact, net, partners: twist.filter((other) => other !== contact) },
      ...(gpio === undefined ? {} : { gpio }),
      header: gpio === undefined ? (GROUND[name]?.[nr] ?? 0) : (HEADER[gpio] ?? 0),
      longest: LONGEST[name as keyof typeof LONGEST],
    };
  });
};
export const CABLE = PLUGS.filter(({ name }) => name in LONGEST).flatMap(wires);

const partnersOf = ({ plug, partners }: Wire) =>
  partners.length === 0
    ? '-'
    : partners
        .map((nr) => {
          const net = CABLE.find((wire) => wire.plug === plug && wire.contact === nr)?.net ?? '';
          return `${String(nr)} (${net})`;
        })
        .join(', ');
export const cableTable = () => [
  '| Our contact | Net | GPIO | Contact of the Pi | Twisted with our contact | Longest |',
  '|---|---|---|---|---|---|',
  ...CABLE.map((wire) => {
    const { plug, contact, net, gpio, header, longest } = wire;
    return `| ${plug}, ${String(contact)} | ${net} | ${gpio === undefined ? '-' : String(gpio)} | ${String(header)} | ${partnersOf(wire)} | ${String(longest)} cm |`;
  }),
];
