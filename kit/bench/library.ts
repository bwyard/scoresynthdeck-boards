import { CString, dlopen, JSCallback, ptr } from 'bun:ffi';

/**
 * Gives commands to the ngspice that KiCad for Windows brings along. That one is only a library, without a program, so this
 * is the program. `start.ts` starts it, with the folder of KiCad first and then the commands.
 */
const [HOME = '', ...COMMANDS] = process.argv.slice(2);
/** Each of them adds pieces that the makers' models need. The program for Linux loads them by itself. */
const PIECES = ['spice2poly', 'analog', 'digital', 'xtradev', 'xtraevt', 'table', 'tlines'];

const { symbols } = dlopen(`${HOME}/bin/ngspice.dll`, {
  ngSpice_Init: { args: ['ptr', 'ptr', 'ptr', 'ptr', 'ptr', 'ptr', 'ptr'], returns: 'i32' },
  ngSpice_Command: { args: ['ptr'], returns: 'i32' },
});
const say = new JSCallback(
  (text) => {
    process.stdout.write(`${new CString(text).toString()}\n`);
    return 0;
  },
  { args: ['ptr', 'i32', 'ptr'], returns: 'i32' },
);
const nothing = new JSCallback(() => 0, { args: ['ptr', 'i32', 'ptr'], returns: 'i32' });
const stop = new JSCallback(() => process.exit(3), {
  args: ['i32', 'bool', 'bool', 'i32', 'ptr'],
  returns: 'i32',
});
symbols.ngSpice_Init?.(say.ptr, nothing.ptr, stop.ptr, null, null, null, null);
[...PIECES.map((name) => `codemodel ${HOME}/lib/ngspice/${name}.cm`), ...COMMANDS].forEach((text) =>
  symbols.ngSpice_Command?.(ptr(Buffer.from(`${text}\0`))),
);
process.exit(0);
