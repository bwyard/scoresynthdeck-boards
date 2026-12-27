import { expect, test } from 'vitest';
import { RULES, settingsOf } from '../kit/kicad/rules';
import { BAD_BOARD, BY_RULE, BY_SETTING } from './bad-board';

test('every one of our rules has its own mistake on the bad board', () => {
  const words = BY_RULE.map(([, text]) => text);
  expect(words.toSorted()).toEqual(Object.values(RULES).toSorted());
});
test('so has every setting that asks for something', () => {
  const asking = Object.values(settingsOf(BAD_BOARD)).filter((value) => value > 0);
  expect(BY_SETTING).toHaveLength(asking.length);
});
