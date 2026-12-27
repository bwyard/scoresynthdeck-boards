import { expect, test } from 'vitest';
import { fits } from '../../../kit/bench/checks';
import { holds } from '../../../kit/bench/finding';
import { MAKERS } from '../../../kit/bench/models';
import { fingerprint, results } from './results';

const { made, checks, findings, ways } = results();

test('the results are from the circuit as it is now: pnpm boards', () => {
  expect(made).toBe(fingerprint());
});
test.each(checks)('the model of $part does what its data sheet says: $what', (check) => {
  expect(fits(check)).toBe(true);
});
test.each(findings)('nr $nr holds in the simulation: $what', (finding) => {
  expect(holds(finding)).toBe(true);
});
test('it looked at each part of the bench', () => {
  expect([...new Set(findings.map(({ nr }) => nr))].toSorted((a, b) => a - b)).toEqual([
    ...[2, 3, 4, 10, 14, 15, 20, 31],
  ]);
  expect(ways.length).toBeGreaterThan(5);
});
test('a finding that is not a number, or beyond its limit, does not hold', () => {
  const some = { nr: 2, what: '', unit: 'V' };
  expect(holds({ ...some, value: Number.NaN, most: 1 })).toBe(false);
  expect(holds({ ...some, value: 1.1, most: 1 })).toBe(false);
  expect(holds({ ...some, value: 0.9, least: 1 })).toBe(false);
  expect(holds({ ...some, value: 1, least: 1, most: 1 })).toBe(true);
});
test('each model of a maker has its link and checksum', () => {
  MAKERS.forEach(({ link, sha256 }) => {
    expect(link).toMatch(/^https:\/\/www\.ti\.com\//);
    expect(sha256).toMatch(/^[0-9a-f]{64}$/);
  });
});
