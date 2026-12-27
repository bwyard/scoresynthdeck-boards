import { rm } from 'node:fs/promises';
import { ALWAYS, BAD_BOARD, BY_RULE, BY_SETTING } from '../../fabs/bad-board';
import { writeProject } from '../kicad/write';
import { boardReport, type Found } from './run';

/** What should have been said about the bad board, and was not. */
const silent = (found: readonly Found[], wanted: typeof BY_RULE, how: string) =>
  wanted
    .filter(
      ([kind, words]) =>
        !found.some(({ type, description }) => type === kind && description.includes(words)),
    )
    .map(([kind, words]) => `${how}: KiCad does not say ${kind} ${words}`.trim());

/** True when KiCad finds every mistake on the bad board: with our file of rules, and with the settings alone. */
export const checkRules = async (folder: string) => {
  const { project } = BAD_BOARD;
  await writeProject(BAD_BOARD, folder);
  const byRule = silent(await boardReport(folder, project), [...BY_RULE, ...ALWAYS], 'With rules');
  await rm(`${folder}/${project}.kicad_dru`);
  const bySetting = silent(await boardReport(folder, project), BY_SETTING, 'Settings alone');
  const wrong = [...byRule, ...bySetting];
  const all = BY_RULE.length + ALWAYS.length + BY_SETTING.length;
  console.log(`Mistakes found on the bad board: ${String(all - wrong.length)} of ${String(all)}`);
  if (wrong.length > 0) console.error(wrong.join('\n'));
  return wrong.length === 0;
};
