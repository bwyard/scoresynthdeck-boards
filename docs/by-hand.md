# By hand or by the factory

What a person can solder, and what not. This is our judgement from the shape of each part. Nothing has been soldered yet.
The names are those of the [audio board](../boards/audio/why.md).

| | Parts | Why |
|---|---|---|
| **By hand, also the first time** | All plugs. The relays K1 to K3. C1006, the large capacitor. Test points need nothing | Large contacts that an iron can reach |
| **By hand, with practice** | Resistors and capacitors 0603 (1.6 x 0.8 mm), the larger capacitors, diodes, transistor. Chips with legs: OPA1679, OPA1677, PCM1865, TPS7A2033 and the small logic | Small, but every contact can be seen. Needs a fine tip, flux, copper braid and a magnifier. **Try it on the example board first** |
| **Better not** | X1, the clock, and the two coils | Their contacts are mostly below them. Hot air can do it |
| **Not by hand: 7 chips** | The four PCM5242, U10 (TPS259474), U11 (TPS65130) and U12 (TPS7A39) | Contacts below the chip, 0.5 mm or less apart, most with a metal plate in the middle. Nobody can see whether they are joined. **The factory places these** |

**What we suggest:** the factory places everything on the upper side but the plugs. A person solders the plugs, and C1006 when it is needed. With 377 parts, by hand is
several days, and a mistake is hard to find.

If only the 7 chips come from the factory, solder in the order below, and measure after each step.

## Switching on for the first time
**Without the Pi**, and without anything in the other plugs. With a bench supply of 5 V that has a current limit. The numbers are for the audio board.

| | Do | Go on only when |
|---|---|---|
| 1 | No power. Look at everything with a magnifier: contact 1 of each chip, bridges of solder | All is right |
| 2 | No power. Meter from each supply to ground, on the test points | No short |
| 3 | **Limit 0.1 A**, 5 V on, for a second. A board with everything on it can ask for more than that, then the supply says so. That is no fault yet | Nothing gets warm, nothing smells |
| 4 | **Limit 0.5 A**. At its worst the board asks for 0.34 A while it starts | About 0.34 A or less stays, and the 5 V stay |
| 5 | Measure in the order in which they come: `5 V`, then the 3.3 V, then ±7.5 V, then ±6 V | Each is inside [its limits](../boards/audio/requirements.md#measure-on-the-first-board). If not: off, and look for it there |
| 6 | A finger near each chip, or better a thermometer | Nothing is above 60 °C in a room of 20 °C |
| 7 | Turn the bench supply down and up. The guard U10 has to cut off | It does |
| 8 | **Limit 1.4 A**. Now the outputs, loud and shorted | As in the list of the board |
| 9 | Power off. Measure the cable to the Pi: from contacts 2 and 4 of the Pi to the ground of the board | No short |
| 10 | Only now the Pi. Main and headphones into a cheap amplifier first, never into ears | |

When soldering in steps: first U10 with its parts, then steps 2 to 4. Then the 3.3 V and U16, then U11, then U12. Everything that is fed by them comes last. So a fault in a
supply does not take the converters with it.
