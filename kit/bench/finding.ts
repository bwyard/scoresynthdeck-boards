/** One result, with the number of the requirement in the document of the board that it belongs to. */
export type Finding = Readonly<{
  nr: number;
  what: string;
  value: number;
  unit: string;
  /** Without one it is only to know. */
  least?: number;
  most?: number;
}>;
type Value = readonly [value: number, unit: string];
export const most = (nr: number, what: string, [value, unit]: Value, limit: number): Finding => ({
  ...{ nr, what, value, unit, most: limit },
});
export const least = (nr: number, what: string, [value, unit]: Value, limit: number): Finding => ({
  ...{ nr, what, value, unit, least: limit },
});
export const known = (nr: number, what: string, [value, unit]: Value): Finding => ({
  ...{ nr, what, value, unit },
});
/** Not a number counts as wrong. */
export const holds = ({ value, least: low = -Infinity, most: high = Infinity }: Finding) =>
  value >= low && value <= high;
