# The stages of a board

A board goes from one stage to the next only when everything in "Must be true" is true.

| | Stage | What is made | Must be true | Who looks |
|---|---|---|---|---|
| 0 | **Idea** | One page: what for, what not, size, supply, neighbours | It cannot be done by a board we have, or one we can buy | Owner |
| 1 | **Requirements** | A numbered list with limits, where each comes from, and its test. What can hurt ears, people or a computer | Every line can be measured | Owner |
| 2 | **Parts** | Parts with contacts, pads, height and link | The pads are read a second time. The parts are still sold. All fit the supply | Tests, and somebody else for the second reading |
| 3 | **Circuit** | Code, drawing, sums | KiCad has nothing to say about the drawing. The tests pass | A full review of our own |
| 4 | **Bench** | Curves, worst cases | The limits hold, or it is written down why not | A full review of our own |
| **R1** | **A person with experience, first time** | Drawing as PDF, requirements, reasons, open questions | Every finding has an answer in writing | **A person with experience.** A change is still cheap here |
| 5 | **Places** | Every part has its place | It fits, plugs can be reached, the loops of the switching supply are short | A review of our own, and the owner looks at a picture |
| 6 | **Wires** | The board is complete | No open connection. The rules of the factory hold. The ground is whole | A full review of our own, layer by layer |
| **R2** | **A person with experience, second time** | KiCad project, pictures of the layers, answers to R1 | As R1. **Without R2 nothing is ordered** | **A person with experience**, best the same one |
| 7 | **Ready to order** | The files for the factory | [The list before ordering](before-ordering.md), all ticked | The owner says yes |

- **A check by a program or by an AI is not R1 and not R2.** It finds other mistakes than somebody who has built such a board
- The owner can let a rule go, in writing, with reason and date. Never R1 or R2 on a board with 48 V, or on one that is joined to a Raspberry Pi
- Places may be done before R1. Then a finding of R1 can cost more work

## Where our boards are
| Board | Stage | Next |
|---|---|---|
| Example | 6, without R1. It is only here to copy and to try the kit | Nothing. It is not made |
| Audio | 5. R1 was never done | **R1, before any wire is drawn** |
