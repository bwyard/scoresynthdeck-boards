/** The little of bun that `ngspice.ts` needs. */
declare module 'bun:ffi' {
  type Kind = 'ptr' | 'i32' | 'bool';
  type Shape = Readonly<{ args: readonly Kind[]; returns: Kind }>;
  type Pointer = Readonly<{ pointer: true }>;
  export const dlopen: (
    path: string,
    shapes: Readonly<Record<string, Shape>>,
  ) => Readonly<{ symbols: Readonly<Record<string, (...args: readonly unknown[]) => number>> }>;
  export const JSCallback: new (
    run: (first: Pointer) => number,
    shape: Shape,
  ) => Readonly<{ ptr: Pointer }>;
  export const CString: new (from: Pointer) => Readonly<{ toString: () => string }>;
  export const ptr: (bytes: Uint8Array) => Pointer;
}
