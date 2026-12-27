import { writeFileSync } from 'node:fs';
import { checks, fits } from '../../../kit/bench/checks';
import { holds } from '../../../kit/bench/finding';
import { written } from '../../../kit/bench/results';
import { modelProblems, need, ngspiceProblems } from '../../../kit/tools';
import { comesIn } from './inputs';
import { outputs } from './outputs';
import { ownResults } from './own';
import { pictures } from './pictures';
import { regulator } from './regulator';
import { type AllResults, fingerprint, RESULTS } from './results';
import { silence } from './silence';
import { supplies } from './supplies';

/**
 * The virtual test bench: `bun boards/audio/bench/run.ts`. It takes the circuit from the same code as the KiCad project, measures it in
 * ngspice, and writes `bench/results.json` and the curves. Needs ngspice and the makers' models. See
 * bench.md. With `--own` it only runs what needs no model of a maker, and
 * compares it with the results that are there.
 */
const say = (isGood: boolean, words: string) => {
  console.log(`${isGood ? 'ok ' : 'BAD'} ${words}`);
};
if (process.argv.includes('--own')) {
  need(ngspiceProblems());
  const { problems, words } = ownResults();
  console.log(words);
  need(problems);
  say(true, 'Our own models give what we know');
  process.exit(0);
}
need([...ngspiceProblems(), ...modelProblems()]);

const known = [...checks(), ...regulator()];
known.forEach((check) => {
  say(fits(check), `${check.part}: ${check.what} ${check.value.toPrecision(4)} ${check.unit}`);
});
if (!known.every(fits)) throw new Error('A model does not do what its data sheet says');

const [out, quiet, into, clean] = [outputs(), silence(), comesIn(), supplies()];
const findings = [out, quiet, into, clean].flatMap((part) => part.findings);
findings.forEach((finding) => {
  say(
    holds(finding),
    `nr ${String(finding.nr)}: ${finding.what} ${finding.value.toPrecision(4)} ${finding.unit}`,
  );
});
const results: AllResults = { made: fingerprint(), checks: known, findings, ways: quiet.ways };
writeFileSync(RESULTS, written(results));
writeFileSync(
  new URL('../bench.svg', import.meta.url),
  pictures({
    ...{ long: out.curves.long ?? {}, quiet: quiet.curves.quiet },
    ...{ helped: quiet.curves.helped, phantom: into.curves.phantom, clean: clean.curves.clean },
  }),
);
if (!findings.every(holds)) process.exitCode = 1;
