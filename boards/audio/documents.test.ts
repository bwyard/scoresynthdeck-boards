import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { BLOCKS, ITEMS, SIZE } from './circuit/converter';
import { documents } from './documents';

const page = (name: string) => readFileSync(new URL(name, import.meta.url), 'utf8');
const WHY = page('why.md');
const BOARD = page('requirements.md');

test('the tables and the picture in the documents are those of the code: pnpm boards', async () => {
  const old = (await documents()).filter(({ is, wanted }) => is !== wanted);
  expect(old.map(({ name }) => name)).toEqual([]);
});

test('every table in the documents is a known one, and is filled', () => {
  const empty = `${WHY}${BOARD}`.match(/<!-- \w+, from the code -->\s*<!-- end -->/g);
  expect(empty).toBeNull();
});

test.each(Object.keys(BLOCKS).map((name, i) => [i + 1, name] as const))(
  'group %i, %s, has a reason for its place under the same number as in the picture',
  (nr, name) => {
    expect(WHY).toContain(`| ${String(nr)} | ${name} | `);
  },
);

test('every chip, relay, diode, coil and transistor has its reason in words, not only in the list', () => {
  const words = WHY.slice(0, WHY.indexOf('## Every part'));
  const important = ITEMS.filter(({ name }) => /^(U|K|X|D|L|FB|Q)\d/.test(name));
  const silent = important.filter(
    ({ name, part }) =>
      !words.includes(part.number) || !new RegExp(`(^|[^A-Z0-9])${name}([^A-Z0-9]|$)`).test(words),
  );
  expect(silent.map(({ name, part }) => `${name} ${part.number}`)).toEqual([]);
});

test('the size in both documents is that of the board', () => {
  const size = `${String(SIZE.width)} x ${String(SIZE.height)} mm`;
  expect(WHY).toContain(size);
  expect(BOARD).toContain(size);
});
