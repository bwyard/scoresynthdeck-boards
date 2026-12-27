import { fileURLToPath } from 'node:url';

/** Before every circuit. The makers write for PSpice. */
const SETTINGS = [
  ...['set ngbehavior=psa', 'set num_threads=1'],
  ...['set wr_singlescale', 'set wr_vecnames'],
];
/** KiCad for Windows has ngspice only as a library, and Linux has it as a program. */
export type Ngspice = Readonly<
  { kind: 'program'; file: string } | { kind: 'library'; home: string }
>;
export type Start = Readonly<{
  program: string;
  args: readonly string[];
  path: string;
  /** What has to be in the file \`script\` first. */
  script: string;
}>;
/** How to give these commands to ngspice, always in a process of its own. */
export const startOf = (
  ngspice: Ngspice,
  commands: readonly string[],
  { script, path, delimiter }: Readonly<{ script: string; path: string; delimiter: string }>,
): Start => {
  const all = [...SETTINGS, ...commands];
  if (ngspice.kind === 'program')
    return {
      ...{ program: ngspice.file, args: ['-b', script], path },
      script: ['* commands', '.control', ...all, 'quit 0', '.endc', '.end', ''].join('\n'),
    };
  return {
    program: process.execPath,
    args: [fileURLToPath(new URL('library.ts', import.meta.url)), ngspice.home, ...all],
    path: [`${ngspice.home}/bin`, path].join(delimiter),
    script: '',
  };
};
