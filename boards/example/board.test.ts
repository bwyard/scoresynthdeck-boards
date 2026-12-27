import { expect, test } from 'vitest';
import { itemIn, itemsOf } from '../../kit/board';
import { testBoard } from '../../kit/checks/board';
import { BOARD } from './board';
import { LIGHT_AMP, REGULATOR_WATT } from './limits';

testBoard(BOARD);

test('2: the light gets 1 to 5 mA, also with the light and the resistor at their limits', () => {
  expect(LIGHT_AMP.least).toBeGreaterThan(0.001);
  expect(LIGHT_AMP.most).toBeLessThan(0.005);
});
test('3: the regulator gets less than 3 °C warmer', () => {
  // 187 °C for each watt, SBVS338H page 6.
  expect(REGULATOR_WATT * 187).toBeLessThan(3);
});
test.each(['C1', 'C2'])('4: %s is within 5 mm of the regulator', (name) => {
  const items = itemsOf(BOARD);
  const [[x, y], [chipX, chipY]] = [itemIn(items, name).at, itemIn(items, 'U1').at];
  expect(Math.hypot(x - chipX, y - chipY)).toBeLessThan(5);
});
test('5: nothing but the ground is on the lower side', () => {
  const { tracks = [], areas = [] } = BOARD;
  const below = [...tracks, ...areas].filter(({ layer }) => layer === 'B.Cu');
  expect(below.map(({ net }) => net)).toEqual(['GND']);
});
