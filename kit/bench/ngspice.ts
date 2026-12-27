import { CString, dlopen, JSCallback, ptr } from 'bun:ffi';
import { kicadHome } from '../tools';

/**
 * Gives commands to the ngspice that KiCad brings along, without a window and without another program. Only bun can do
 * this. `simulate.ts` starts it.
 */
const HOME = kicadHome();
/** Each of them adds pieces that the makers' models need. */
const PIECES = ['spice2poly', 'analog', 'digital', 'xtradev', 'xtraevt', 'table', 'tlines'];

process.env.PATH = `${HOME}/bin;${process.env.PATH ?? ''}`;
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
[
  ...PIECES.map((name) => `codemodel ${HOME}/lib/ngspice/${name}.cm`),
  // The makers write for PSpice.
  'set ngbehavior=psa',
  'set num_threads=1',
  'set wr_singlescale',
  'set wr_vecnames',
  ...process.argv.slice(2),
].forEach((text) => symbols.ngSpice_Command?.(ptr(Buffer.from(`${text}\0`))));
process.exit(0);
