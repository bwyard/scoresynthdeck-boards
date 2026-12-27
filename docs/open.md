# Open points

What we know is missing. What a board itself has open is in its own `requirements.md`.

| What | Why it matters |
|---|---|
| **Wires drawn by hand are not kept.** Every build writes the board file again | The audio board cannot get its wires before that. Code owns the circuit, the KiCad file has to own places and wires |
| No files for the factory yet, and no release | Needed before anything is ordered |
| **Only JLCPCB can make the audio board as it is.** Below U1, U2, U3, U11, U12 and U20 are holes of 0.2 mm with 0.125 mm of copper around them. PCBWay wants 0.15 mm around, AISLER and OSH Park do not make such small holes | With 0.5 mm of copper in place of 0.45 mm PCBWay could make it too. That has to be compared with the maker's drawing first |
| No part has the day on which it was last looked up | A part can be stopped without anybody seeing it |
| Pads are read once, by us. A second reading by somebody else is missing | A wrong pad costs a whole board |
| The ground is only checked for being joined, not for being whole | A wire across it can cut it nearly in two. On the example board a test allows nothing else on that layer |
| The makers' models only run on a PC that has them. CI only sees whether the results are as new as the circuit | Their terms do not let us pass them on |
| The limits of the factories are from the day in each file | Open the page again before ordering |
