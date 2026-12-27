import { expect, test } from 'vitest';
import { apart } from './results';

const BEFORE = [
  { name: 'volt', value: 6 },
  { name: 'silence', value: 0 },
];
test('a result may be a little different', () => {
  expect(
    apart(BEFORE, [
      { name: 'volt', value: 6.2 },
      { name: 'silence', value: 0.01 },
    ]),
  ).toEqual([]);
});
test.each([
  ['volt', 6.4],
  ['silence', 0.03],
  ['volt', Number.NaN],
  ['other', 1],
])('%s of %d is not', (name, value) => {
  expect(apart(BEFORE, [{ name, value }])).toHaveLength(1);
});
