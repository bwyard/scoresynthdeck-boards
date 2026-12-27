# Why the converter board is like this

For somebody who is technical but does not build electronics. What the board must do is in [requirements.md](requirements.md).

- **Data sheet** means that we opened the page that is named
- **Our sum** is in the code (`circuit/limits.ts`, `circuit/power.ts`), with a test
- **Judgement** is an opinion. The last chapter says what would change it
- "Not weighed then" means that we chose without comparing, and compared now
- Prices are for one piece, seen in shops on 2026-12-26, and change every week

## In short
- **Four converters out, one in.** All of them are made by TI, work from one 3.3 V, and make their own fast clock. That is why they work with a Pi, which has none
- **±6 V for the amplifiers, made in two steps:** a switching chip makes ±7.5 V, a quiet one makes ±6 V of it. It costs about $4.50 more than the first design (estimate) and
  gives five times as much room before a loud sound clips
- **Relays at every output.** They are the only part that is silent without power
- **Only one thing looks better than what we have:** one AK4458 could replace the four converters out. It cannot work with the clock of the Pi, so we do not change now.
  Look again when our own clock is proven. See [converters out](#converters-out)
- **The board is large on purpose**: 120 x 94 mm. The noisy supply is at the bottom, the sound at the top and right, the lines of the Pi on the left

## Where everything sits
![The board from above. Every part with its name, coloured by group](picture.svg)

The picture is made from the code. A test fails when it is old.

| Nr | Group | Why there | What goes wrong elsewhere |
|---|---|---|---|
| 1 | Plugs | At the edge, near the thing they go to: Pi left, sockets right, other boards on top. The names are printed | Cables across the board pick up noise, and cover the parts you want to measure |
| 2 | Lines from the Pi | Between the plug of the Pi and the rest. 33 ohm close to the plug, before the switch | Without the switch a Pi that is off is fed through its data pins, and can break |
| 3 | Silence until it is meant | Next to the Pi, far from the sound. It only has slow lines | Not critical. Far from the sound it does no harm |
| 4 | 5 V, guarded | Right behind the 5 V plug, first the diode, then the switch | A surge runs through the board before anything stops it |
| 5 | ±7.5 V, switched | In a corner of the supplies, as far from the inputs as it goes. Coil, diode and capacitor touch the chip almost | This is the loudest part. A long way for its pulses is an antenna, and it is heard as hiss or whistling in the inputs |
| 6 | ±6 V, clean | Between the noisy supply and the amplifiers | Close to the coils it picks up again what it just took away |
| 7 | 3.3 V, three times | Between the 5 V and the converters | Longer ways, more voltage lost, more warmth in one spot |
| 8 | Converters out | In the middle. Digital lines come from the left, sound leaves to the right | Fast clocks would run beside the sound |
| 9 | Converter in | In the middle above, its inputs point up to the plugs | The inputs are the most sensitive lines. Each centimetre more collects noise |
| 10 | Own clock | Next to the converters, in the middle of all five | Long clock lines ring, and the chips no longer switch at the same moment |
| 11 | Headphone filters | At the contacts of the converter | What is above hearing would leave by the cable |
| 12 | To other boards | Below the plug of the headphone board | Not critical |
| 13 | Main amplifiers | Between their converter and the relays, left and right mirrored | Left and right would differ |
| 14 | XLR protection | Right behind the XLR plugs | 48 V from a mixer would run past the amplifiers before it meets the diodes |
| 15 | Amp amplifiers | As 13 | As 13 |
| 16 | Amp protection | As 14 | As 14 |
| 17 | Test points | Two free columns beside the lines, and one for the supplies. No other part in their room | A probe that slips makes a short circuit |
| 18 | Converter for modules | On top left, with its own 3.3 V beside it | A fault at a module would pull down the other converters |
| 19 | Module amplifiers | Between that converter and the inputs | As 13 |
| 20 | What is heard | Between Line in and the converter in | Loud and quiet lines would cross |
| 21 | Guitar input | At the Line in plug. The line with 1 million ohm is about 2 cm long | A line like that is an antenna. It would hum |
| 22 | Module places | At the plugs, the resistors first | A live cable would reach a chip before a resistor |

**The board itself**

| Choice | Why | Fact or judgement |
|---|---|---|
| 120 x 94 mm | All parts with their room, 1 mm for the iron at the plugs, names and test points that can be read. It grew three times: stronger supplies, checks, modules. The first one was 100 x 56.5 mm | Our sum: no two parts are in each other's room, there is a test. 10 % smaller is possible, without test points |
| Four layers | One whole layer is ground, right below the parts. Every current then finds a short way back. The makers ask for that (PCM5242 SLASE12A page 71, section 11.1; PCM1865 SLAS831D page 84, section 12.1). A second inner layer carries the supplies | With two layers the ground is cut by lines. Costs a few dollars less, and the noise figures would be luck |
| One ground, not two | The same pages. One TI paper (SLAA749) splits it, the sheets of our chips do not | Data sheet |
| Four holes at the corners, no metal around | The board touches the case only through a wire. More than one way for the current gives hum | Judgement, the usual way |
| All parts on one side | The factory places them in one go, and everything can be measured | Judgement |
| Three round marks | The machine that places the parts looks at them. They are not a mirror image, so a turned board is noticed | The factory asks for it |

## The chips

### Converters out
**PCM5242RHBR** (U1, U2, U3, U20): makes two channels of sound from numbers. 5 x 5 mm. [Data sheet](https://www.ti.com/lit/ds/symlink/pcm5242.pdf) SLASE12A. [$3.31](https://www.lcsc.com/product-detail/C471871.html) to about $10.

| | **PCM5242 (chosen), four** | [PCM5122](https://www.ti.com/product/PCM5122), four | [AK4458](https://www.akm.com/content/dam/documents/products/audio/audio-dac/ak4458vn/ak4458vn-en-datasheet.pdf), one |
|---|---|---|---|
| Channels | 2 each | 2 each | 8 |
| Below the loudest is its hiss | 114 dB (page 8) | 112 dB | 115 dB (page 11) |
| Distortion | -94 dB (page 8) | -93 dB | -107 dB with 5 V (page 11) |
| Output | Two opposite lines for each channel, 2.1 V each, around 0 V | One line, 2.1 V, around 0 V | Two opposite lines, 1 V each, around half of its supply |
| Fast clock | Makes it itself (page 47) | Makes it itself | **Needs one from outside** |
| Price for eight channels | $13 to 40 | Not looked up | About $8 |

- **Why:** the two opposite lines are what XLR needs, without a chip more. And it works with the slow clock of the Pi
- **Weakness:** the data sheet names the wrong contacts for I2C in table 38 (page 57). The drawings on pages 4, 5 and 60 are right, and a test holds us to those. It wants 5000 ohm or more
  at each output (page 9), although page 7 allows 2000. We give it 5000
- **The AK4458 is the better chip on paper**, and one is cheaper than four. Not weighed then. Against it now: without our own clock it plays nothing, and that clock is not tried with a Pi. It
  needs capacitors or other amplifiers behind it, and a clean 5 V. One broken chip silences everything. What the board must do (distortion below 0.01 %, which is -80 dB) both do.
  **Look again** when the Pi has followed our clock for a day

### Converter in
**PCM1865DBTR** (U4): records four channels, and picks them from eight contacts. 7.8 x 6.4 mm. [Data sheet](https://www.ti.com/lit/ds/symlink/pcm1865.pdf) SLAS831D. [$3.64](https://www.lcsc.com/product-detail/C181312.html) to about $7.50.

| | **PCM1865 (chosen)** | PCM1863 | [TLV320ADC5140](https://www.ti.com/product/TLV320ADC5140) |
|---|---|---|---|
| Channels | 4 | 2 | 4 |
| Hiss below the loudest | 110 dB, 106 at least (page 13) | The same | 120 dB with its helper on, 108 without |
| Loudest on one line | 2.1 V | 2.1 V | 1 V |
| Contacts to pick from | 8 | 8 | 4 |

- **Why:** eight contacts for seven sources. With the TLV320ADC5140 more switches are needed, and two sheets of settings
- **Weakness:** only 106 dB for certain, 8 dB less than the output. A recording of a quiet room is limited by the microphone long before that. Four channels, so not everything at once

### Amplifiers
**OPA1679IPWR** (U5, U6, U21) has four amplifiers, **OPA1677DBVR** (U24) one. They take away what the converters make above the sound, and drive the cables. 5 x 6.4 mm and 2.9 x 1.6 mm.
[Data sheet](https://www.ti.com/lit/ds/symlink/opa1679.pdf) SBOS855E. [$0.51](https://www.lcsc.com/product-detail/C2057264.html) to 1.30, and about $0.50.

| | **OPA1679 (chosen)** | [OPA1656](https://www.ti.com/product/OPA1656) |
|---|---|---|
| Noise at 1000 Hz | 4.5 nV/√Hz (page 8) | 4.3 |
| Distortion | 0.0001 % (page 1) | 0.00003 % |
| Current for each amplifier | 2 mA (page 8) | 3.9 mA |
| In one case | 4 | 2 |

- **Why:** its noise is far below that of the converters (our sum: less than 1 dB is added), it is happy with ±6 V, and four in one case save room. The OPA1656 is better, but nobody would hear or measure it behind these converters, and it takes twice the current
- The OPA1677 is the same amplifier alone. With almost no input current (10 pA, page 1) it suits the guitar
- **Weakness:** how far it goes with 12 mA at ±6 V is read from a figure for ±18 V. Not weighed then: old ones like the NE5532. We did not open their sheets

### Supply for the amplifiers
**TPS65130RGER** (U11) makes ±7.5 V from 5 V by switching, 4 x 4 mm, [data sheet](https://www.ti.com/lit/ds/symlink/tps65130.pdf) SLVS493E, [$1.70 to 1.86](https://www.lcsc.com/product-image/C54989.html).
**TPS7A3901DSCR** (U12) makes a quiet ±6 V of that, 3 x 3 mm, [data sheet](https://www.ti.com/lit/ds/symlink/tps7a39.pdf) SBVS263B, [$1.69](https://www.lcsc.com/product-detail/C2685819.html) to 5.39.

| | LM27762 (first design) | **TPS65130 with TPS7A39 (chosen)** | [TPS65133](https://www.ti.com/lit/ds/symlink/tps65133.pdf) with a regulator | [TPS65135](https://www.ti.com/lit/ds/symlink/tps65135.pdf) with a regulator |
|---|---|---|---|---|
| Voltage for the amplifiers | ±4.5 V, 5 at most | **±6 V** | ±4.5 V, because it makes ±5 V and nothing else (page 5). **It takes 5.0 V at most (page 4), and ours can be 5.25** | About ±5.4 V, because it makes +6 V at most (page 5) |
| Left before a loud sound clips, one contact shorted | 0.32 V | **1.57 V** | About 0.3 V (estimate) | About 0.9 V (estimate) |
| Can give | 250 mA, but only from 4.81 V or more at our plug | 150 mA each, 31 % more than we ask | 250 mA | 0.75 W in all at 2.9 V, and one side at most twice the other (page 4). We need 1.3 W |
| Noise | 22 µV at ±1.8 V (page 5) | About 28 µV, and 18 µV of switching is left at the sockets (our sum), above hearing | Switching at 1.7 MHz, then as chosen | It slows down at low load, usually to 100 kHz, 20 kHz at the least (page 9). Too near to hearing |
| Warmth | About 0.2 W (estimate) | 0.8 W, all outputs loud (our sum) | Less | Less |
| Room | About 1 cm² | About 9 cm² | About 6 cm² | About 5 cm² |
| Price with its small parts (estimate) | $1.50 | $6 | $5 | $5 |

- **Why:** it is the only one of these with enough volts. Amplifiers that clip are heard at once, 20 µV above 1 MHz never
- **Weakness:** two coils that make noise, 0.6 W more warmth, and the most room. So it sits in its own corner

Its helpers: **SRN4018-4R7M** (L1, L2) coils from Bourns, 2 A, and we need 0.5 at most. **SS14-E3/61T** (D60, D61) diodes with a low loss. The same type (D53, D54) lets current pass
around U12 when its output stays up longer than its input, as TI asks (SBVS263B page 35).

### 3.3 V
**TPS7A2033PDBVR** (U7, U8, U9, U26): makes 3.3 V from 5 V with 7 µV of noise. 2.9 x 1.6 mm. [Data sheet](https://www.ti.com/lit/ds/symlink/tps7a20.pdf) SBVS338H. [$0.32](https://www.digikey.com/en/products/detail/texas-instruments/TPS7A2033PDBVR/13566866).

- **Why four small ones and not one:** the pumps and clocks of the converters make noise. Each kind gets its own, and the modules too. It also spreads the warmth
- **Weakness:** a chip like this burns what it does not need: 1.7 V at every ampere. A switching one wastes less, but would have to be cleaned again. Not weighed then. At 0.8 W it is not worth it

### Guard for the 5 V
**TPS259474ARPWR** (U10): a switch that lets 5 V in slowly, and cuts off when it is too low, too high, or too much flows. 2 x 2 mm. [Data sheet](https://www.ti.com/lit/ds/symlink/tps25947.pdf) SLVSFC9C. [$1.09](https://www.lcsc.com/product-detail/C3662807.html).

| | A fuse that heals itself (first design) | TPS25921A (second) | **TPS259474A** |
|---|---|---|---|
| Too much voltage | Does nothing | Cuts off somewhere from 5.44 to 5.94 V. The chip behind it wants 5.5 at most | **From 5.29 to 5.49 V** |
| Too little | Does nothing | Cuts off | From 4.08 to 4.25 V |
| Too much current | 0.52 A when warm. We need 0.81 | 0.93 to 1.06 A | 1.03 to 1.39 A |

- **Weakness:** tiny, cannot be soldered by hand

Around it: **SMAJ6.0A-E3/61** (D50) eats a surge at the plug, **MH2029-600Y** (FB1, FB2) keep fast noise from running back into the deck, and **T520B107M010ATE055** (C1003), 100 µF, holds the voltage. It is made for 10 V. Its maker recommends 8.0 V at most for a long life (KEMET T2076 pages 24 and 33), and it gets 5.49 V at most. **SMAJ6.5A-E3/61** (D51, D52) eat what
48 V from a mixer push into the ±6 V.

**An empty place: C1006**, [EEE-FT1A152GP](https://industrial.panasonic.com/cdbs/www-data/pdf/RDE0000/RDE0000COL99.pdf), 1500 µF, 10 V, 10 x 12 mm and 10.5 mm high. It keeps the 5 V up until the relays are open. Left of C1003, near U10.
Panasonic's catalog of April 2026 (pages 11, 76, 78): 0.06 ohm, 1.19 A of ripple, 5000 hours at 105 °C, and not marked as old. [About 1.70 €](https://www.digikey.de/en/products/detail/panasonic-industry/EEE-FT1A152GP/6048925), active there. One shop in Japan calls it
no longer made, so ask before ordering. A normal one with wires (EEU-FR1A152) is cheaper, but 16 mm high. **Weakness:** at the end of its life 30 % are gone, and then it is only just enough.

### Silence
| Part | What it does | Why this one |
|---|---|---|
| **G6K-2F-Y DC4.5** (K1, K2, K3), 10 x 6.5 mm, [about $3 to 4](https://octopart.com/part/omron/G6K-2F-Y%20DC4.5). [Data sheet](https://omronfs.omron.com/en_US/ecb/products/pdf/en-g6k.pdf) | Joins the sockets to ground until the program wants sound | A relay is silent without power, and takes 48 V. A switch made of silicon does neither well. The type for 4.5 V still works at 4.0 V. The one for 5 V of the first design did not for certain. Weakness: 3 ms slow, a click you can hear in a quiet room, 23 mA each |
| **MMBT3904** (Q1, Q2) with **1N4148W-7-F** (D13, D23, D33) | Switches the relays. The diode takes the kick of the coil | The most usual ones, cents, many makers |
| **SN74LVC1G175DBVR** (U15) | Remembers "sound is allowed", and forgets it when power fails | A Pi that restarts cannot switch sound on by accident |
| **SN74LVC08APWR** (U14) | Lets mute and relays through only when U15 agrees | Four in one case, and we need four |
| **SN74LVC2G17DBVR** (U18, U19, U25) | Makes slow lines fast. The two chips above want an edge faster than 10 and 8 ns per volt (SCES560H page 5, SCAS283W page 6), ours took 250 | Found in a review. Without it the board can switch several times instead of once. U25 also protects the Pi from the modules |
| **TLV803EA29DBZR** (U16) | Holds everything silent until 3.3 V has been above 2.93 V for 0.2 seconds | The value fits 3.3 V |
| **SN74CBTLV3245APWR** (U13) | Separates the Pi from the board when one of them has no power | It is only a switch of a few ohm (page 7), so it hardly slows the clocks, and lets nothing through without power (page 1) |

### Protection at the outputs
**BAT54SLT1G** (D11, D12, D21, D22, D31, D32): two diodes to the supplies at each contact. They hold 48 V from a mixer below what the amplifiers survive.
[Data sheet](https://www.onsemi.com/download/data-sheet/pdf/bat54slt1-d.pdf) Rev. 18: 0.6 A for up to 10 ms. We get 0.24 A (our sum). The other way is a capacitor in every output, as pedal-codec has. It
blocks 48 V for good, but it is large, its two sides differ, and it thumps when it charges.

### Switches in front of the inputs
**TMUX6234PWR** (U22), four switches, 6.5 x 6.4 mm, [data sheet](https://www.ti.com/lit/ds/symlink/tmux6234.pdf) SCDS442C, about $3.50. **TMUX6219DGKR** (U23), one, 3 x 4.9 mm, [data sheet](https://www.ti.com/lit/ds/symlink/tmux6219.pdf) SCDS420E, about $2.50.

- **Why:** they work with ±6 V, are controlled by 3.3 V, add 0.0006 % of distortion and only 3 pC when they switch, so no click. The PCM1865 has not enough contacts for both modules and Line in
- **Weakness:** dear for a switch. The [TMUX4053](https://www.ti.com/lit/ds/symlink/tmux4053.pdf) is the cheap way. It has 60 to 240 ohm and more change with the sound (page 10), where ours has a few ohm. Behind 10 000 ohm that may be good enough and would save about $5. We took the safe one for the first board. A relay would be cleaner still, but clicks and is large

### Clock
**ASE-24.576MHZ-LC-T** (X1) swings 24.576 million times a second, 3.2 x 2.5 mm, [data sheet](https://abracon.com/Oscillators/ASEseries.pdf). **LMK1C1104PWR** (U17) hands that to the five converters, [data sheet](https://www.ti.com/lit/ds/symlink/lmk1c1104.pdf) SNAS791D.

- **Why the second chip:** the oscillator may drive 15 pF (page 1), and five converters with their lines are more. Two of them share one output of U17
- **Off at first.** See [the clock](requirements.md#the-clock)
- **Weakness:** the number of the oscillator is put together from a table. Check with the shop that it exists

### Resistors, capacitors and plugs
- **In the way of the sound: thin film, 0.1 %** (Yageo RT0603BRD). Usual resistors change a little with the voltage on them, which is distortion, and TI asks for thin film. Also where a voltage has to be exact. Cents more each
- **Capacitors in the way of the sound: C0G** (KEMET). They keep their value. The others, **X7R** (Samsung), lose up to half at their voltage. So they are only used for supplies, chosen large, and counted with what is left. The pages of the maker show how much
- **One exception:** 10 µF of X7R in front of each input. There the voltage across it stays near zero, so it adds almost nothing. C0G is not made that large for a price or a size that fits
- **Plugs: JST PH**, 2 mm. They fit one way, can be crimped by hand, and carry 2 A (page 21 of the maker). We gave each another number of contacts, so two cannot be swapped, except left with right. Weakness: no lock, only friction. JST XH and Molex locks were not weighed then. They need a third more edge. A drop of glue
  at the end does the same

## Judgement, and what would change it
| We judged | What would change it |
|---|---|
| Relays, not silicon, at the outputs | A good switch that is closed to ground without power |
| ±6 V is worth 8 cm² and 0.6 W | If a cable from XLR to RCA is never used, ±4.5 V are enough |
| The clock of the Pi first | If nr 20 fails with it, or measures 6 dB better with ours |
| Four PCM5242 | A Pi that follows our clock for a day. Then weigh the AK4458 for the second board |
| TMUX6234 and not a cheaper switch | If the first board shows that the switches add nothing at all, try the TMUX4053 |
| No large capacitor against the click when somebody pulls the power, only its place | If the first board gives more than 0.1 V behind the relays, fit C1006 |
| One PCM1865 | Decided: four channels are enough |
| Guitar in Line in, no second combo socket | If microphone, guitar and a synth in Line in are wanted together |
| 1.8 mm between small parts, no test points for resistors | If the case has no room: 10 % smaller without test points |
| JST PH | If a plug comes loose on stage |

## What an outside look at the picture brought up
| Hint | Outcome |
|---|---|
| Solder in windows and holes below the chips with a plate | **Taken.** PCM5242, TPS65130 and TPS7A39 have them as on TI's drawings. A test holds it |
| Three round marks, not a mirror image | **Taken**, with a test |
| Contact 1, plus side, and what each plug is for, printed where it can be seen afterwards | **Taken**, with a test. Small resistors have no name on the board, only in the drawings. There is no room for letters that can be read |
| Real room around each part, for iron and probe | **Taken**: at least KiCad's own room, compared by `kit/checks/kicad.ts`, and 0.25 mm more. **Partly:** the small parts need a fine iron |
| Test points for each supply, clock and line with data | **Taken**, 35 of them, with a test |
| Plugs next to each other must not collide | **Taken**: 0.8 mm between them, with a test |
| Enough copper around each hole | **Taken**: 0.225 mm at the plugs, the factory asks for 0.15 |
| "The sound of Amp is upside down" | **Rejected.** We use the opposite line of the converter, and the filter turns it over once more, so it is upright |
| "The contacts for I2C are wrong" | **Rejected.** The hint used table 38 of the data sheet, which is the wrong one |

## Every part
Made from the code. The link is the data sheet.

These places stay empty, and are not in the list below:

<!-- empty, from the code -->
| Place | Part, only if it is needed |
|---|---|
| C1006 | [EEE-FT1A152GP](https://industrial.panasonic.com/cdbs/www-data/pdf/RDE0000/RDE0000COL99.pdf), 1500uF 10V |
<!-- end -->

<!-- parts, from the code -->
| Part | How many | Where |
|---|---|---|
| [B14B-PH-K-S](https://www.jst.com/wp-content/uploads/2025/06/ePH.pdf) | 1 | J1 |
| [B9B-PH-K-S](https://www.jst.com/wp-content/uploads/2025/06/ePH.pdf) | 1 | J2 |
| [B2B-PH-K-S](https://www.jst.com/wp-content/uploads/2025/06/ePH.pdf) | 1 | J3 |
| [B6B-PH-K-S](https://www.jst.com/wp-content/uploads/2025/06/ePH.pdf) | 1 | J4 |
| [B3B-PH-K-S](https://www.jst.com/wp-content/uploads/2025/06/ePH.pdf) | 2 | J5, J6 |
| [B4B-PH-K-S](https://www.jst.com/wp-content/uploads/2025/06/ePH.pdf) | 1 | J7 |
| [B10B-PH-K-S](https://www.jst.com/wp-content/uploads/2025/06/ePH.pdf) | 1 | J8 |
| [B5B-PH-K-S](https://www.jst.com/wp-content/uploads/2025/06/ePH.pdf) | 1 | J9 |
| [B11B-PH-K-S](https://www.jst.com/wp-content/uploads/2025/06/ePH.pdf) | 2 | J10, J11 |
| [RC0603FR-0733RL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 11 | R101, R102, R103, R104, R105, R106, R1701, R1702, R1703, R1704, R1706 |
| [SN74CBTLV3245APWR](https://www.ti.com/lit/ds/symlink/sn74cbtlv3245a.pdf) | 1 | U13 |
| [CL10B104KB8NNNC](https://product.samsungsem.com/mlcc/CL10B104KB8NNN.do) | 41 | C101, C102, C104, C108, C1103, C1301, C1401, C1501, C1601, C1701, C1801, C1901, C2001, C2002, C2004, C2008, C201, C202, C204, C208, C2101, C2102, C2201, C2202, C2301, C2302, C2402, C2403, C2501, C301, C302, C304, C308, C402, C403, C404, C405, C501, C502, C601, C602 |
| [RC0603FR-0710KL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 15 | R1201, R1203, R1301, R1302, R1401, R1402, R1601, R1705, R2001, R2002, R2003, R2705, R2805, R712, R722 |
| [SN74LVC2G17DBVR](https://www.ti.com/lit/ds/symlink/sn74lvc2g17.pdf) | 3 | U18, U19, U25 |
| [SN74LVC08APWR](https://www.ti.com/lit/ds/symlink/sn74lvc08a.pdf) | 1 | U14 |
| [SN74LVC1G175DBVR](https://www.ti.com/lit/ds/symlink/sn74lvc1g175.pdf) | 1 | U15 |
| [TLV803EA29DBZR](https://www.ti.com/lit/ds/symlink/tlv803e.pdf) | 1 | U16 |
| [RC0603FR-074K7L](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 4 | R111, R112, R113, R2501 |
| [RC0603FR-071KL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 4 | R114, R115, R2704, R2804 |
| [SMAJ6.0A-E3/61](https://www.vishay.com/docs/88390/smaj50a.pdf) (the sheet is for the whole family, SMAJ5.0A to SMAJ188CA) | 1 | D50 |
| [TPS259474ARPWR](https://www.ti.com/lit/ds/symlink/tps25947.pdf) | 1 | U10 |
| [CL10B105KA8NNNC](https://product.samsungsem.com/mlcc/CL10B105KA8NNN.do) | 10 | C1001, C2601, C2602, C401, C701, C702, C801, C802, C901, C902 |
| [CL10B103KB8NNNC](https://product.samsungsem.com/mlcc/CL10B103KB8NNN.do) | 7 | C1002, C1005, C110, C1106, C1202, C1206, C1207 |
| [RT0603BRD0733KL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RT_1-TO-0-01_ROHS_L) | 1 | R1001 |
| [RT0603BRD071K78L](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RT_1-TO-0-01_ROHS_L) | 1 | R1002 |
| [RT0603BRD0710KL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RT_1-TO-0-01_ROHS_L) | 31 | R1003, R1006, R2113, R2123, R2131, R2132, R2133, R2134, R2141, R2142, R2143, R2144, R2402, R414, R415, R416, R417, R513, R523, R533, R543, R613, R623, R631, R632, R633, R634, R641, R642, R643, R644 |
| [RC0603FR-072K74L](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 1 | R1004 |
| [RT0603BRD0727KL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RT_1-TO-0-01_ROHS_L) | 1 | R1005 |
| [MH2029-600Y](https://www.bourns.com/docs/product-datasheets/mh.pdf) | 2 | FB1, FB2 |
| [T520B107M010ATE055](https://content.kemet.com/datasheets/KEM_T2076_T52X-530.pdf) | 1 | C1003 |
| [CL31B106KAHNNNE](https://product.samsungsem.com/mlcc/CL31B106KAHNNN.do) | 7 | C1004, C1101, C1102, C1201, C1203, C1204, C1205 |
| [TPS65130RGER](https://www.ti.com/lit/ds/symlink/tps65130.pdf) | 1 | U11 |
| [SRN4018-4R7M](https://www.bourns.com/docs/product-datasheets/srn4018.pdf) | 2 | L1, L2 |
| [RC0603FR-07100RL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 1 | R1101 |
| [SS14-E3/61T](https://www.vishay.com/docs/88746/ss12.pdf) | 4 | D53, D54, D60, D61 |
| [CL32B226KAJNNNE](https://product.samsungsem.com/mlcc/CL32B226KAJNNN.do) | 4 | C1104, C1105, C1111, C1112 |
| [RC0603FR-07130KL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 1 | R1102 |
| [RC0603FR-07681KL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 1 | R1103 |
| [C0603C100J5GACTU](https://content.kemet.com/datasheets/KEM_C1003_C0G_SMD.pdf) | 3 | C1107, C1110, C2401 |
| [CL10B472KB8NNNC](https://product.samsungsem.com/mlcc/CL10B472KB8NNN.do) | 1 | C1108 |
| [CL10B224KA8NNNC](https://product.samsungsem.com/mlcc/CL10B224KA8NNN.do) | 1 | C1109 |
| [RC0603FR-07121KL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 1 | R1104 |
| [RC0603FR-07750KL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 1 | R1105 |
| [TPS7A3901DSCR](https://www.ti.com/lit/ds/symlink/tps7a39.pdf) | 1 | U12 |
| [RC0603FR-0740K2L](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 1 | R1202 |
| [RC0603FR-0749K9L](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 1 | R1204 |
| [SMAJ6.5A-E3/61](https://www.vishay.com/docs/88390/smaj50a.pdf) (the sheet is for the whole family, SMAJ5.0A to SMAJ188CA) | 2 | D51, D52 |
| [TPS7A2033PDBVR](https://www.ti.com/lit/ds/symlink/tps7a20.pdf) | 4 | U26, U7, U8, U9 |
| [PCM5242RHBR](https://www.ti.com/lit/ds/symlink/pcm5242.pdf) | 4 | U1, U2, U20, U3 |
| [CL21B106KOQNNNE](https://product.samsungsem.com/mlcc/CL21B106KOQNNN.do) | 19 | C103, C109, C2003, C2009, C203, C209, C303, C309, C406, C407, C408, C410, C411, C412, C413, C414, C415, C416, C417 |
| [CL10B225KP8NNNC](https://product.samsungsem.com/mlcc/CL10B225KP8NNN.do) | 12 | C105, C106, C107, C2005, C2006, C2007, C205, C206, C207, C305, C306, C307 |
| [PCM1865DBTR](https://www.ti.com/lit/ds/symlink/pcm1865.pdf) | 1 | U4 |
| [RC0603FR-07220RL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 2 | R401, R402 |
| [RC0603FR-07100KL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 4 | R410, R411, R412, R413 |
| [RT0603BRD071KL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RT_1-TO-0-01_ROHS_L) | 7 | R2701, R2702, R2801, R2802, R420, R421, R422 |
| [C0603C102J5GACTU](https://content.kemet.com/datasheets/KEM_C1003_C0G_SMD.pdf) | 10 | C211, C212, C213, C214, C420, C421, C422, C423, C426, C427 |
| [RT0603BRD072KL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RT_1-TO-0-01_ROHS_L) | 1 | R423 |
| [C0603C331J5GACTU](https://content.kemet.com/datasheets/KEM_C1003_C0G_SMD.pdf) | 2 | C424, C425 |
| [RT0603BRD072K4L](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RT_1-TO-0-01_ROHS_L) | 2 | R418, R419 |
| [C0603C101J5GACTU](https://content.kemet.com/datasheets/KEM_C1003_C0G_SMD.pdf) | 2 | C418, C419 |
| [ASE-24.576MHZ-LC-T](https://abracon.com/Oscillators/ASEseries.pdf) | 1 | X1 |
| [LMK1C1104PWR](https://www.ti.com/lit/ds/symlink/lmk1c1104.pdf) | 1 | U17 |
| [RT0603BRD07470RL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RT_1-TO-0-01_ROHS_L) | 6 | R205, R206, R211, R212, R213, R214 |
| [OPA1679IPWR](https://www.ti.com/lit/ds/symlink/opa1679.pdf) | 3 | U21, U5, U6 |
| [RT0603BRD075K1L](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RT_1-TO-0-01_ROHS_L) | 16 | R2111, R2112, R2121, R2122, R511, R512, R521, R522, R531, R532, R541, R542, R611, R612, R621, R622 |
| [C0603C471J5GACTU](https://content.kemet.com/datasheets/KEM_C1003_C0G_SMD.pdf) | 8 | C2111, C2121, C511, C521, C531, C541, C611, C621 |
| [C0603C151J5GACTU](https://content.kemet.com/datasheets/KEM_C1003_C0G_SMD.pdf) | 16 | C2112, C2122, C2131, C2132, C2141, C2142, C512, C522, C532, C542, C612, C622, C631, C632, C641, C642 |
| [RT0603BRD0749R9L](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RT_1-TO-0-01_ROHS_L) | 8 | R2114, R2124, R514, R524, R534, R544, R614, R624 |
| [BAT54SLT1G](https://www.onsemi.com/download/data-sheet/pdf/bat54slt1-d.pdf) | 6 | D11, D12, D21, D22, D31, D32 |
| [G6K-2F-Y DC4.5](https://omronfs.omron.com/en_US/ecb/products/pdf/en-g6k.pdf) | 3 | K1, K2, K3 |
| [1N4148W-7-F](https://www.diodes.com/assets/Datasheets/ds30086.pdf) | 3 | D13, D23, D33 |
| [RC1206FR-07200RL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 6 | R181, R182, R281, R282, R381, R382 |
| [MMBT3904](https://www.onsemi.com/download/data-sheet/pdf/pzt3904-d.pdf) | 2 | Q1, Q2 |
| [RC0603FR-07390RL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 2 | R711, R721 |
| [TMUX6234PWR](https://www.ti.com/lit/ds/symlink/tmux6234.pdf) | 1 | U22 |
| [RC0603FR-071ML](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 1 | R2401 |
| [OPA1677DBVR](https://www.ti.com/lit/ds/symlink/opa1677.pdf) | 1 | U24 |
| [TMUX6219DGKR](https://www.ti.com/lit/ds/symlink/tmux6219.pdf) | 1 | U23 |
| [RC0603FR-07470RL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 2 | R2703, R2803 |
| [RC1206FR-0710RL](https://www.yageogroup.com/content/datasheet/asset/file/PYU-RC_GROUP_51_ROHS_L) | 2 | R2706, R2806 |
<!-- end -->
