import { expect, test } from 'vitest';
import { BAD_BOARD } from '../../fabs/bad-board';
import type { Board } from '../board';
import { R } from '../item';
import { copperNodes } from './copper';
import { rulesOf, settingsOf } from './rules';
import { drawingOf } from './symbols';
import { write } from './text';

const written = (board: Board) =>
  copperNodes(board)
    .map((node) => write(node))
    .join('\n');

test('an area is as large as the board when it has no corners', () => {
  const text = written({ ...BAD_BOARD, areas: [{ net: 'A', layer: 'B.Cu' }] });
  const [, area = ''] = text.split('(zone');
  expect(area).toContain('(net "A")');
  const corners = [...area.matchAll(/\(xy (\S+) ([^\s)]+)\)/g)].map(([, x, y]) => [
    Number(x),
    Number(y),
  ]);
  expect(corners).toEqual([
    [128, 120],
    [168, 120],
    [168, 90],
    [128, 90],
  ]);
});
test('copper of a net that no part has is an error', () => {
  expect(() => written({ ...BAD_BOARD, areas: [{ net: 'C', layer: 'B.Cu' }] })).toThrow(
    'Copper of C',
  );
});
test('a board with two layers has no copper inside', () => {
  expect(() => written({ ...BAD_BOARD, layers: 2 })).toThrow('In1.Cu');
});
test('smaller holes are only allowed below the parts of the exception', () => {
  const exceptions = [{ parts: ['R1', 'R2'], hole: 0.2, via: 0.45, why: '' }];
  const rules = rulesOf({ ...BAD_BOARD, exceptions });
  const where = "A.memberOfFootprint('R1') || A.memberOfFootprint('R2')";
  const fine = rules.split('(rule').filter((rule) => rule.includes(where));
  expect(fine.join('')).toMatch(/hole_size \(min 0\.2mm\)[\s\S]*annular_width \(min 0\.125mm\)/);
  expect(rules.indexOf('(min 0.3mm)')).toBeLessThan(rules.indexOf('(min 0.2mm)'));
  expect(settingsOf({ ...BAD_BOARD, exceptions }).min_through_hole_diameter).toBe(0.2);
  expect(settingsOf(BAD_BOARD).min_through_hole_diameter).toBe(0.3);
});
test('a part without a drawing is an error, and not a capacitor', () => {
  const item = R('R1', 1000, ['A', 'B'], [0, 0]);
  const strange = { ...item, part: { ...item.part, number: 'XYZ' } };
  expect(() => drawingOf({}, strange)).toThrow('There is no drawing for XYZ');
});
