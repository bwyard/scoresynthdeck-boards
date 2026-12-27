# Example board

The smallest board that has everything: a plug, a regulator, a light, wires and a ground plane. **Not built and not measured.**

It is here for two reasons:
- **To copy.** A new board begins as a copy of this folder, see [how to start a new board](../../docs/new-board.md)
- **To try the kit.** It is always complete: no open connections, and nothing that KiCad complains about

![The board from above](picture.svg)

## What it must do
| Nr | What | How we know |
|---|---|---|
| 1 | Make 3.3 V from the 5 V at J1 | Not simulated. The regulator gives 3.26 to 3.33 V, [its data sheet](https://www.ti.com/lit/ds/symlink/tps7a20.pdf) SBVS338H, 5.5 |
| 2 | Show with a light that 3.3 V is there, with 1 to 5 mA | A test, from the limits of the parts. Usual: 2 mA |
| 3 | Stay cool | A test: the regulator gets less than 3 °C warmer |
| 4 | Keep both capacitors within 5 mm of the regulator. It needs 0.47 µF or more that is really there, and we give it 1 µF | A test |
| 5 | Have a whole ground on the lower side, without any other wire | A test, and KiCad |

## What can go wrong
- **J1 has no guard.** Turned round is not possible, the plug has a key. But 6.5 V or more at J1 can break U1. A real board needs a guard here
- It has no test points. A real board needs one for each supply, and ground beside it

## Parts
<!-- parts, from the code -->
| Part | How many | Where |
|---|---|---|
| [B2B-PH-K-S](https://www.jst.com/wp-content/uploads/2025/06/ePH.pdf) | 1 | J1 |
| [CL10B105KA8NNNC](https://product.samsungsem.com/mlcc/CL10B105KA8NNN.do) | 2 | C1, C2 |
| [TPS7A2033PDBVR](https://www.ti.com/lit/ds/symlink/tps7a20.pdf) | 1 | U1 |
| [RC0603FR-07680RL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 1 | R1 |
| [150060VS75000](https://www.we-online.com/components/products/datasheet/150060VS75000.pdf) | 1 | D1 |
<!-- end -->
