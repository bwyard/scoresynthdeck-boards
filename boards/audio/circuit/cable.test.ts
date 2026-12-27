import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { CABLE, HEADER, HEADER_5V, HEADER_GROUND } from './cable';
import { ITEMS } from './converter';

const DOC = readFileSync(new URL('../requirements.md', import.meta.url), 'utf8');
const between = (start: string, end: string) => DOC.split(start)[1]?.split(end)[0] ?? '';
const rows = (text: string) =>
  text
    .split('\n')
    .filter((line) => line.startsWith('| '))
    .slice(1)
    .map((line) => line.split('|').map((cell) => cell.trim()));
const headers = CABLE.map(({ header }) => header);

test('the table in the document has each contact of J1 and J2, with the net that the board has there', () => {
  const written = rows(between('<!-- cable, from the code -->', '<!-- end -->')).map(
    ([, contact, net]) => `${contact ?? ''} ${net ?? ''}`,
  );
  const real = ITEMS.filter(({ name }) => name === 'J1' || name === 'J2').flatMap(
    ({ name, nets }) =>
      Object.values(nets).map((net, i) => `${name}, ${String(i + 1)} ${net ?? ''}`),
  );
  expect(real).toHaveLength(14 + 9);
  expect(written).toEqual(real);
});

test('each line has a GPIO, each ground a ground, and no contact of the Pi is used twice', () => {
  const grounds = CABLE.filter(({ gpio }) => gpio === undefined);
  expect(new Set(grounds.map(({ net }) => net))).toEqual(new Set(['GND']));
  expect(grounds.filter(({ header }) => !HEADER_GROUND.includes(header))).toEqual([]);
  expect(new Set(headers).size).toBe(CABLE.length);
});

test('the header has 40 contacts: 28 GPIO, 8 of ground, 2 of 5 V and 2 of 3.3 V', () => {
  const all = [...Object.values(HEADER), ...HEADER_GROUND, ...HEADER_5V, 1, 17];
  expect(all.toSorted((a, b) => a - b)).toEqual(Array.from({ length: 40 }, (_, i) => i + 1));
  // Raspberry Pi RP-009699-WP-1, table 5.
  expect([HEADER[18], HEADER[19], HEADER[21]]).toEqual([12, 35, 40]);
});

test('the list of GPIO in the document knows each one that the cable uses', () => {
  const listed = new Set(
    rows(between('### The pins of the Pi', '###')).flatMap(([, pins]) =>
      (pins ?? '').startsWith('GPIO') ? ((pins ?? '').match(/\d+/g) ?? []).map(Number) : [],
    ),
  );
  const used = CABLE.flatMap(({ gpio }) => (gpio === undefined ? [] : [gpio]));
  expect(used.filter((gpio) => !listed.has(gpio))).toEqual([]);
});

test.each(['PI_BCK', 'PI_LRCK', 'PI_SCL'])(
  '%s has a ground in the next contact, twisted with it',
  (clock) => {
    const wire = CABLE.find(({ net }) => net === clock);
    const ground = CABLE.filter(
      ({ plug, contact, net }) =>
        net === 'GND' && plug === wire?.plug && wire.partners.includes(contact),
    );
    expect(ground).toHaveLength(1);
    expect(Math.abs((ground[0]?.contact ?? 99) - (wire?.contact ?? 0))).toBe(1);
  },
);

test('a plug that is turned round on the Pi joins nothing of ours to its 5 V', () => {
  const turned = headers.map((header) => 41 - header);
  expect(turned.filter((header) => HEADER_5V.includes(header))).toEqual([]);
});
