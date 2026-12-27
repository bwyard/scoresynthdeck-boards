import { expect, test } from 'vitest';
import { FABS, makersFor, OURS, ringOf } from './limits';

const FINE = { parts: ['U1'], hole: 0.2, via: 0.45, why: 'its maker draws it' };
const names = (exceptions: Parameters<typeof makersFor>[0]) =>
  makersFor(exceptions).map(({ name }) => name);

test('every factory we know can make a board that keeps to our limits', () => {
  expect(names([])).toEqual(FABS.map(({ name }) => name));
  expect(ringOf(OURS)).toBeCloseTo(OURS.ring);
});
test('an exception leaves out the factories that cannot make it', () => {
  expect(names([FINE])).toEqual(['JLCPCB']);
  expect(names([{ ...FINE, via: 0.5 }])).toEqual(['JLCPCB', 'PCBWay']);
});
test.each(FABS)('$name has a link and the day it was read', ({ link, read }) => {
  expect(link).toMatch(/^https:/);
  expect(read).toMatch(/^2\d{3}-\d\d-\d\d$/);
});
