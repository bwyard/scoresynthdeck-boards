import type { Results } from './results';

/** Tables for the documents of a board. */
const number = (value: number) =>
  Math.abs(value) >= 100 ? value.toFixed(0) : String(Number(value.toPrecision(3)));
const limit = (low?: number, high?: number) => {
  if (low !== undefined) return `${number(low)} or more`;
  return high === undefined ? 'to know' : `${number(high)} or less`;
};
export const benchTable = ({ findings }: Results) => [
  '| Nr | What | Result | Limit |',
  '|---|---|---|---|',
  ...findings.map(
    ({ nr, what, value, unit, least, most }) =>
      `| ${String(nr)} | ${what} | ${number(value)} ${unit} | ${limit(least, most)} |`,
  ),
];
export const modelTable = ({ checks }: Results) => [
  '| Part | What | Model | Accepted | Data sheet |',
  '|---|---|---|---|---|',
  ...checks.map(
    ({ part, what, value, unit, sheet, where }) =>
      `| ${part} | ${what} | ${number(value)} ${unit} | ${number(sheet.low)} to ${number(sheet.high)} | ${where} |`,
  ),
];
