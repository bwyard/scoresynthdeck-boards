import { expect, test } from 'vitest';
import { ITEMS } from './converter';
import { canPlay, channelsOf, NAMES, SETS } from './together';

test('what has to work together does, and each source has its own channel', () => {
  expect(SETS.filter((names) => !canPlay(names))).toEqual([]);
  const channels = SETS.map((names) => channelsOf(names).join(', ').split(', '));
  expect(channels.filter((all) => new Set(all).size !== all.length)).toEqual([]);
});
test('what cannot work together is refused', () => {
  expect(canPlay(['Microphone', 'Instrument in the combo socket'])).toBe(false);
  expect(canPlay(['Guitar in Line in', 'Line in, stereo'])).toBe(false);
  expect(canPlay(['Microphone', 'Module left', 'Module right'])).toBe(false);
  expect(canPlay(['Line in, stereo', 'Module left', 'Module right'])).toBe(false);
});
test('nobody gets more than four channels', () => {
  const sets = NAMES.reduce<readonly (readonly (typeof NAMES)[number][])[]>(
    (all, name) => [...all, ...all.map((names) => [...names, name])],
    [[]],
  );
  const most = sets.filter(canPlay).map((names) => channelsOf(names).join(', ').split(', ').length);
  expect(Math.max(...most)).toBe(4);
});
/** The table says which side a contact is on. It has to agree with the drawing. */
test('each source is wired to the side of the converter that the table counts on', () => {
  const nets = ITEMS.find(({ name }) => name === 'U4')?.nets ?? {};
  const sideOf = (net: string) => {
    const [pin = ''] = Object.entries(nets).find(([, other]) => other === net) ?? [];
    return pin.slice(3, 4);
  };
  expect(['ADC_MIC_P', 'ADC_MIC_N', 'ADC_NORMAL_L', 'ADC_LOUD_L'].map(sideOf)).toEqual([
    ...['L', 'L', 'L', 'L'],
  ]);
  expect(['ADC_INSTRUMENT', 'ADC_BUILT_IN', 'ADC_NORMAL_R', 'ADC_LOUD_R'].map(sideOf)).toEqual([
    ...['R', 'R', 'R', 'R'],
  ]);
});
