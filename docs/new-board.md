# How to start a new board

1. Write the idea and the requirements first, stages 0 and 1 of [the stages](stages.md). No code before that
2. Copy `boards/example` to `boards/<name>`. Change `project`, `title` and `about` in `board.ts`, and begin with revision `0.1`
3. `pnpm boards <name>`. It must be green before you change anything else
4. New parts go into `parts`, one file each: contacts, pads, height, link to the maker's sheet, and the pages you read. `parts/index.ts` lists them. A part that
   the drawing does not know yet stops the build with "There is no drawing for", then it gets one in `kit/kicad/symbols.ts`
5. Change the circuit in small steps, with a test for each line of the requirements

What a board has to have is the type `Board` in `kit/board.ts`. The kit finds the folder by itself.

## Our limits
`fabs/limits.ts` has what our boards keep to, and it is enough for four factories. A finer hole needs an exception in `board.ts`, with the parts and the reason. Then ask
`makersFor` who can still make it.

KiCad gets them twice: as settings of the project, and as a file of rules. **When that file has one wrong word, KiCad ignores all of it and says nothing.** So
`fabs/bad-board.ts` has every mistake on purpose, and the build stops when KiCad does not find one of them. A new rule needs its own mistake there.

## Wires
- **None:** as long as a board has no wires, open connections are the only thing that KiCad may say about it
- **As code:** `tracks`, `vias` and `areas` in `board.ts`, as in the example board. Good for a small board. After the first wire, one open connection stops the build
- **By hand in KiCad:** the right way for a large board, but **not possible yet**. Every build writes the board file again, and would throw such wires away. Code that keeps them has to come first

An area is only an outline in our file. In KiCad, press `B` to fill it. The checks fill it by themselves.
