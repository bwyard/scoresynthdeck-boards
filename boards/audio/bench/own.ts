import { fits, ownChecks } from '../../../kit/bench/checks';
import { holds } from '../../../kit/bench/finding';
import { apart, furthest } from '../../../kit/bench/results';
import { results } from './results';
import { pulled } from './silence';

/**
 * The part of the bench that needs no model of a maker: do our own models still do what the data sheets say, and does
 * pulling the plug still give what is in `results.json`? Another ngspice counts a little differently, so there is some room.
 */
const named = (name: string, value: number) => ({ name, value });
export const ownResults = () => {
  const known = results();
  const checks = ownChecks();
  const { findings, ways } = pulled();
  const before = [
    ...known.checks.map(({ part, what, value }) => named(`${part}: ${what}`, value)),
    ...known.findings.map(({ what, value }) => named(what, value)),
    ...known.ways.flatMap(({ way, volt, until }) => [
      ...[named(`${way}: volt`, volt), named(`${way}: until`, until * 1e3)],
    ]),
  ];
  const now = [
    ...checks.map(({ part, what, value }) => named(`${part}: ${what}`, value)),
    ...findings.map(({ what, value }) => named(what, value)),
    ...ways.flatMap(({ way, volt, until }) => [
      ...[named(`${way}: volt`, volt), named(`${way}: until`, until * 1e3)],
    ]),
  ];
  const problems = [
    ...checks.filter((check) => !fits(check)).map(({ part, what }) => `${part}: ${what} is wrong`),
    ...findings.filter((finding) => !holds(finding)).map(({ what }) => `${what}: beyond its limit`),
    ...apart(before, now),
  ];
  return { problems, words: furthest(before, now) };
};
