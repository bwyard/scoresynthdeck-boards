# Boards of the synth deck

Our own circuit boards, as code. The code says which parts there are, what is connected to what, and why. It writes a normal
[KiCad](https://www.kicad.org) project, and KiCad checks it.

**Nothing here has been built or measured yet, and no person with experience has looked at it. Do not order these boards.**

| Folder | What |
|---|---|
| `boards/example` | **The example board**: one regulator, one light, one plug, with wires and a ground plane. [What it is for](boards/example/requirements.md). A new board begins as a copy of it |
| `boards/audio` | **The audio board**: 4 channels in, 8 channels out, for a Raspberry Pi 5. [What it must do](boards/audio/requirements.md), [why it is like this](boards/audio/why.md), [what the simulation says](boards/audio/bench.md) |
| `parts` | One file for each part, or for each family of parts: contacts, pads, height, and a link to the data sheet |
| `fabs` | What factories can make, as data, with link and date. Our own limits, and the bad board that proves that KiCad reads them |
| `docs` | [How to start a new board](docs/new-board.md), [the stages of a board](docs/stages.md), [the list before ordering](docs/before-ordering.md), [by hand or by the factory](docs/by-hand.md), [what is still missing](docs/open.md) |
| `kit` | What every board needs. It knows none of them, and a test keeps it like that |

## One command
`pnpm install`, then `pnpm boards`. First KiCad has to find every mistake on the bad board, so that we know it reads our rules. For each board it then writes the KiCad project twice, has KiCad check the drawing and the board, compares every
connection with the code, runs the test bench, fills the tables in the documents, and runs the tests. About three minutes.

- `pnpm boards audio`: only that board
- `pnpm boards --no-bench`: without the models of the makers
- `pnpm boards --kicad`: only what needs KiCad
- `pnpm boards --own-bench`: only the part of the bench with models of our own. This also runs on Linux, with the package `ngspice`
- `pnpm check`: types, linter and tests. Needs neither KiCad nor models

It needs [Bun](https://bun.sh) and [KiCad 10.0](https://www.kicad.org/download), with `KICAD_CLI` set to its `kicad-cli`. The bench also needs `SPICE_MODELS`, see
[its page](boards/audio/bench.md#do-it-again). When one of them is missing or another version, it says so before it starts.

The project, the circuit as PDF, the list of parts and pictures of the board are then in `out/<board>/kicad`.

## The kit
| File | What |
|---|---|
| `board.ts` | What the kit has to know about a board: size, parts, pages of the drawing, wires |
| `part.ts`, `item.ts` | What a part is, and a part with its place |
| `kicad/` | Writes the KiCad project: the drawing, the board, and an own library |
| `checks/` | Has KiCad check it, compares code, circuit, board and KiCad's own footprints, and what has to be right on every board |
| `bench/` | The test bench: gives circuits to ngspice, reads the curves, and draws them. Models of the parts, each compared with its data sheet |
| `picture.ts`, `documents.ts` | A picture of the board, and tables for the documents |
| `tools.ts` | Finds KiCad and the models, and says what is wrong with them |
| `all.ts` | The one command |
| `changed.ts` | Which boards a pull request changes, for CI |

## Data sheets and models
Only links, page numbers and checksums are here. The makers' files are theirs, so no copy of a data sheet or a model belongs in this repository.

## Licence
[Apache License 2.0](LICENSE)
