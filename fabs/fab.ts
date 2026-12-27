/** What a factory can make, in mm: the smallest values for four layers of normal copper, from its own page. */
export type Fab = Readonly<{
  name: string;
  link: string;
  /** The day we read that page. */
  read: string;
  /** Wires, and the gap between them. */
  track: number;
  /** The hole of a via. */
  hole: number;
  /** Copper around a hole. */
  ring: number;
  /** From copper to the edge of the board. */
  edge: number;
  open?: string;
}>;
