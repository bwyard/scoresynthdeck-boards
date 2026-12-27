# The virtual test bench

The important circuits of the [converter board](requirements.md), measured in a program before anything is built. The parts, values and wires come from the same
code as the KiCad project, and the limits from the [requirements](requirements.md#what-it-must-do). **All tables here are from the last run.**

**It does not replace the measurements on the first board.** It cannot show hum, noise that wires pick up, a bad ground, sound that gets from one wire into
another, a bad solder joint, or how hot parts get in the real case.

![Four curves](bench.svg)

## In short
- **Outputs, Line in, guitar, 48 V from outside and ±6 V hold their limits**
- **Pulling the plug of the 5 V does not (nr 10).** For up to 2.6 ms the converter may do what it wants, and up to 6.3 V can come out of XLR. That is the
  worst that is possible, not what we expect: its maker only says "some pop". The first board has to show it
- **It can happen in silence too.** Then it is not "no louder than the sound was", as we said before
- 1500 µF more would end it, for about 1.70 €. **The board has an empty place for that, C1006.** Four switches would do it too, for about $3.50

## When somebody pulls the plug
Nothing plays, everything else is at its worst: the largest load, the slowest relay, and a converter that jumps to full scale the moment its supply is below 3.2 V
(PCM5242 SLASE12A page 7). If it goes to 0 V instead, nothing comes out.

<!-- ways, from the code -->
| | Highest volt at XLR | How long | Relay is open after | 3.3 V of the converter then |
|---|---|---|---|---|
| As it is, relay of 3 ms | 6.3 V | 2.6 ms | 3.1 ms | 0.9 V |
| As it is, relay of 1.2 ms | 6.3 V | 0.8 ms | 1.3 ms | 2.2 V |
| As it is, usual load, relay of 3 ms | 6.2 V | 2.5 ms | 3.3 ms | 1.5 V |
| As it is, usual load, relay of 1.2 ms | 6.2 V | 0.7 ms | 1.5 ms | 2.6 V |
| Sees it earlier: at 4.45 V | 6.3 V | 2.5 ms | 3.1 ms | 1.0 V |
| 680 µF more | 1.7 V | 0.9 ms | 3.7 ms | 2.9 V |
| 1000 µF more | 1.2 V | 0.1 ms | 4.0 ms | 3.2 V |
| **With C1006**, 1500 µF | nothing | | 4.3 ms | 3.3 V |
| With C1006 at the end of its life | nothing | | 4.0 ms | 3.2 V |
| Four switches in the filters | nothing | | 3.1 ms | 0.9 V |
<!-- end -->

The capacitors here have 20 % less than their name says. The time of the relay is 3 ms at most, and Omron measured 1.2 to 1.8 ms with 50 of them (G6K pages 3 and 5). **But that is without a diode across the coil.** D13, D23
and D33 make ours slower. By how much nobody says, so it has to be measured.

| What helps | What it does | Price for one board | What it costs else |
|---|---|---|---|
| **C1006**, 1500 µF more on the 5 V. The place is there, and stays empty | No click, also with 20 % less than its name says. At the end of its life, with 30 % less again, it is still just enough | [About 1.70 €](https://www.digikey.de/en/products/detail/panasonic-industry/EEE-FT1A152GP/6048925) | [More current at the start](requirements.md#power-and-heat), up to 1.03 A. The highest part, 10.5 mm |
| Seeing it earlier, at 4.45 V | 0.2 ms less. **Does not help** | Nothing, two other resistors | A weak 5 V would then switch the sound off |
| **Four switches in the filters** (one more TMUX6234), to ground without a signal | No click at XLR | [About $3.50](why.md#switches-in-front-of-the-inputs) | Amp needs another one. More room, and one more part in the way of the sound |
| **A Zener diode** in series with D13, D23 and D33, the other way round, about 15 V. Not in the circuit. To try on the first board: lift one end of the diode and put it between | The relay lets go about as quickly as without a diode. Makes the click shorter, but does not end it | Cents. Not looked up | Three parts. The transistor then sees about 21 V, and stands 40 |

**C1006 is only fitted if the first board clicks.** What to measure is in [the list](requirements.md#measure-on-the-first-board).

With the largest load the amplifiers have no supply left before the relay is open, in all of these. What they do then no model shows.

## All results
"To know" has no limit in the requirements.

<!-- bench, from the code -->
| Nr | What | Result | Limit |
|---|---|---|---|
| 20 | XLR, 20 Hz against 1 kHz, 10 m of cable | 0.000641 dB | 0.5 or less |
| 20 | XLR, 20 kHz against 1 kHz, 10 m of cable | 0.253 dB | 0.5 or less |
| 3 | Highest point of the curve up to 20 MHz, above 1 kHz | 0.000641 dB | 0.5 or less |
| 20 | What is left out at 400 kHz | 23.2 dB | 20 or more |
| 2 | Loudest into 10 000 ohm, supplies at their lowest | 14.1 dBu | 14 or more |
| 20 | Distortion at the loudest, by clipping | 0.00242 % | 0.01 or less |
| 3 | Contact 3 to ground: loudest | 2.01 V | 1.95 or more |
| 3 | Contact 3 to ground: distortion, by clipping | 0.00134 % | 0.01 or less |
| 3 | Contact 3 to ground: peak current of that amplifier | 11.7 mA | 24 or less |
| 3 | How far from ringing, 1 to 100 m of cable, also with contact 3 to ground | 77.6 ° | 45 or more |
| 20 | Hiss of converter, filter and amplifiers, below the loudest | 113 dB | 100 or more |
| 20 | Of that, what filter and amplifiers add | 0.724 dB | 1 or less |
| 10 | Plug pulled in silence: how long a click can last, relay of 3 ms | 2.64 ms | 3 or less |
| 10 | The same: the most it can be. Over 0.01 V, so nr 10 is not met | 6.26 V | to know |
| 10 | The same: how long, relay of 1.2 ms | 0.839 ms | to know |
| 10 | Plug pulled in silence, with C1006 fitted, 20 % too small | 0 mV | 10 or less |
| 10 | Plug pulled in the loudest music: the most it can be | 6.28 V | to know |
| 10 | The same: the music itself | 5.54 V | to know |
| 10 | Relay closes, amplifiers as wrong as allowed, converter perfect | 7.54 mV | 10 or less |
| 14 | Guitar: lost by 10 000 ohm in the way, 1 kHz | 0.0868 dB | 0.2 or less |
| 14 | Guitar: 20 kHz against 1 kHz, behind 10 000 ohm | 0.355 dB | to know |
| 14 | Guitar at +10 dBu: at the converter | 2.02 V | 2.1 or less |
| 14 | Guitar at +10 dBu: distortion, by clipping | 0.00167 % | 0.01 or less |
| 15 | Line in, loud, +24 dBu: at the converter | 1.93 V | 2.1 or less |
| 15 | The same: distortion, from a mixer without any ohm | 0.00121 % | 0.01 or less |
| 15 | The same: distortion, from a mixer with 150 ohm | 0.265 % | to know |
| 15 | The same: into the contact for "normal", which is not in use | 0.956 mA | 5 or less |
| 15 | The same: into the amplifier for the guitar | 1.21 mA | 10 or less |
| 15 | Line in, normal, +14 dBu: at the converter | 1.9 V | 2.1 or less |
| 15 | The same: distortion, from a mixer without any ohm | 0.000441 % | 0.01 or less |
| 15 | The same: distortion, from a mixer with 150 ohm | 0.0952 % | to know |
| 4 | 48 V plugged into XLR while it plays: peak current through the diodes | 0.207 A | 0.6 or less |
| 4 | The same: how long it is above 0.05 A | 0.00367 ms | 10 or less |
| 4 | The same: highest volt on +6 V | 5.83 V | 7.59 or less |
| 4 | The same: watt in the 200 ohm, for as long as it lasts | 0.012 W | 0.125 or less |
| 4 | The same: distortion of the tone while 48 V are there | 0.00346 % | 0.01 or less |
| 4 | The same: the loudest tone while 48 V are there | 13.8 dBu | to know |
| 31 | +6 V: highest while it starts | 5.96 V | 6.14 or less |
| 31 | +6 V: is there after | 3.12 ms | to know |
| 31 | +6 V: lowest when the load jumps from 30 to 150 mA | 5.91 V | 5.78 or more |
| 31 | +6 V: highest when it goes back | 6 V | 6.14 or less |
| 31 | +6 V: still away from its place 0.2 ms after a jump | 8.74 mV | to know |
| 31 | -6 V: highest while it starts | 5.93 V | 6.2 or less |
| 31 | -6 V: is there after | 3.35 ms | to know |
| 31 | -6 V: lowest when the load jumps from 30 to 150 mA | 5.91 V | 5.67 or more |
| 31 | -6 V: highest when it goes back | 5.98 V | 6.2 or less |
| 31 | -6 V: still away from its place 0.2 ms after a jump | 17.6 mV | to know |
<!-- end -->

What we did not expect:
- **A mixer at +24 dBu gets a little distortion of its own making.** The parts that protect *normal* and the guitar amplifier take about 1 mA at the top of each wave. With 150 ohm in
  the mixer that is 0.27 % for whatever hangs on that cable. Nothing is harmed. With our own sockets it does not happen, they are not that loud
- At +14 dBu it is 0.1 %. That may only be TI's model: its input takes current above about 4 V, and the data sheet does not say that. **Measure it**
- While 48 V are there, the loudest tone is 13.8 instead of 14.1 dBu, because the two resistors of the mixer are one more load

## Are the models right?
First each model is compared with the data sheet of its part. If one is wrong, the bench stops.

<!-- models, from the code -->
| Part | What | Model | Accepted | Data sheet |
|---|---|---|---|---|
| OPA1679 | Gain without feedback | 120 dB | 106 to 125 | SBOS855E page 8: 106 at least, 114 typical |
| OPA1679 | Pitch where the gain is 10, times 10 | 17.6 MHz | 12.8 to 24 | SBOS855E page 8: 16 typical |
| OPA1679 | Speed of the output | 8.1 V/µs | 7.2 to 10.8 | SBOS855E page 8: 9 typical |
| OPA1679 | Hiss at 1 kHz | 5.44 nV/√Hz | 3.6 to 5.6 | SBOS855E page 8: 4.5 typical |
| OPA1679 | Hiss from 20 Hz to 20 kHz | 0.63 µV | 0.5 to 0.9 | SBOS855E page 9, figure 6-1 |
| OPA1679 | Current of one at rest | 2 mA | 1.8 to 2.5 | SBOS855E page 8: 2 typical, 2.5 at most |
| OPA1679 | Volt lost at the top, 23 mA | 1.77 V | 0.8 to 2 | SBOS855E page 12, figure 6-22: about 1.7 |
| OPA1679 | Volt lost at the bottom, 20 mA | 2.17 V | 1.4 to 2.2 | SBOS855E page 12, figure 6-23: about 1.8 |
| OPA1679 | Current into a short circuit | 49 mA | 35 to 60 | SBOS855E page 8: 50 typical, and figure 6-24 |
| OPA1679, our own | Pitch where the gain is 10, times 10 | 15.3 MHz | 12.8 to 24 | SBOS855E page 8: 16 typical |
| OPA1679, our own | Speed of the output | 8.65 V/µs | 7.2 to 10.8 | SBOS855E page 8: 9 typical |
| OPA1679, our own | Volt lost at the top, about 21 mA | 1.68 V | 0.8 to 2 | SBOS855E page 12, figure 6-22: about 1.7 |
| OPA1679, our own | Volt lost at the bottom, about 20 mA | 1.68 V | 1.4 to 2.2 | SBOS855E page 12, figure 6-23: about 1.8 |
| BAT54S | Volt at 0.1 mA | 0.222 V | 0.18 to 0.24 | BAT54SLT1/D page 2: 0.22 typical, 0.24 at most |
| BAT54S | Volt at 1 mA | 0.287 V | 0.25 to 0.32 | BAT54SLT1/D page 2: 0.29 typical, 0.32 at most |
| BAT54S | Volt at 10 mA | 0.361 V | 0.31 to 0.4 | BAT54SLT1/D page 2: 0.35 typical, 0.4 at most |
| BAT54S | Volt at 100 mA | 0.519 V | 0.48 to 0.8 | BAT54SLT1/D page 2: 0.52 typical, 0.8 at most |
| 1N4148W | Volt at 10 mA | 0.754 V | 0.6 to 0.855 | DS30086 page 2: 0.855 at most |
| SMAJ6.5A | Volt at 10 mA | 7.4 V | 7.22 to 7.98 | Vishay 88390 page 2 |
| SMAJ6.5A | Volt at 35.7 A | 11 V | 9.5 to 11.2 | Vishay 88390 page 2: 11.2 at most |
| MMBT3904 | Volt left at 50 mA | 0.181 V | 0.05 to 0.3 | MMBT3904/D page 4: 0.3 at most |
| TPS7A3901 | +6 V with 150 mA | 5.95 V | 5.87 to 6.05 | SBVS263B section 5.5: 1.188 V, 1.5 % |
| TPS7A3901 | -6 V with 150 mA | 5.96 V | 5.75 to 6.11 | SBVS263B section 5.5: 3 % |
| TPS7A3901 | Volt lost at 150 mA, plus | 0.328 V | 0.1 to 0.5 | SBVS263B section 5.5: 0.5 at most |
| TPS7A3901 | Volt lost at 150 mA, minus | 0.258 V | 0.1 to 0.4 | SBVS263B section 5.5: 0.4 at most |
<!-- end -->

| Part | Model |
|---|---|
| OPA1679, OPA1677 | Texas Instruments, [SBOMAC3](https://www.ti.com/lit/zip/SBOMAC3). It stops when its supply goes away or 48 V come in, so there is a second one of our own for that |
| TPS7A3901, ±6 V | Texas Instruments, [SBVM712](https://www.ti.com/lit/zip/SBVM712) |
| Diodes, transistor, relay, switches, capacitors, ferrite | Our own, simple, from their data sheets |
| PCM5242, PCM1865 | **None.** The makers only have models of the logic contacts. Out: two perfect sources. In: 10 000 ohm and a protection that is harder than the real one |
| TPS25947 (guard), TPS65130 (±7.5 V), TPS7A20 (3.3 V) | **None that ngspice can read.** For pulling the plug they are simple ones of our own |

**So this cannot say** how the guard and the ±7.5 V start, whether the ±7.5 V stay steady, how much of their ripple gets into the sound, or how the converters themselves sound. The tiny
distortion numbers only say that nothing clips. The models are for 27 °C.

## Do it again
`bun boards/audio/bench/run.ts`, about a minute. It needs KiCad 10, which has ngspice inside, with `KICAD_CLI` set to its `kicad-cli`. `SPICE_MODELS` is a folder with the two files of TI, unpacked into
`SBOMAC3` and `SBVM712`. Their terms say nothing about passing them on, so they are not here. The checksums are in `kit/bench/models.ts`, and other files are refused.
Then `bun boards/audio/documents.ts`. `pnpm boards` does all of it, with the check of KiCad and the tests.

**On Linux, and in CI**, `pnpm boards --own-bench` runs only what needs no model of a maker: our own models against the data sheets, and all ways of pulling the plug. Another version of
ngspice counts a little differently, so each number may be 5 % away from the one that is here, or 0.02 when it is small. The limits themselves are the same.

**When a part, a value or a limit changes, the tests fail until it has been run again**, and also when a result breaks its limit.
