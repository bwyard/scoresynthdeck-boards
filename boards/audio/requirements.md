# Our own audio board

What it has to do, and how it could be made. Nothing is built, ordered or measured. "Estimate" is our own guess. Numbers
marked "calculated" come from `circuit/limits.ts`, and its tests fail when one of them no longer holds.

## In short
- 4 channels in, 8 channels out, one clock, one sound device in Linux
- **The deck gets a Raspberry Pi 5.** It sends and receives up to 8 channels over its own sound pins, with a driver that is
  already in its Linux. So there is no USB sound chip
- Three small boards: converters, microphone, and headphones with speakers. The first one is useful alone, and the microphone
  board can come later
- Each of the two places for a module has sound both ways on a small plug, next to its USB-C
- They need about five times the room that is in the case now

**Where it stands:** the converter board has a complete circuit and every part has its place, both as [code](circuit).
KiCad has no error and no warning, except that the wires are not drawn yet. The automatic checks and the reviews by an AI are done. **No person with
experience has looked at it yet.** That comes before the wires, see [the stages](../../docs/stages.md).
Nothing is bought for now. [The next step](#the-next-step) is below.

**Why each part was chosen, and why it sits where it does:** [why.md](why.md), with a picture.

**What a simulation says about it:** [bench.md](bench.md), with curves.

## What it must do

### Outputs
| Nr | Requirement | Why, and where it comes from | Test |
|---|---|---|---|
| 1 | Four separate pairs: **main** (XLR and speakers), **headphones**, **Amp**, **modules** | Listening to the next song while the first one plays, and an amp with its own level. See [4 or 6](#4-or-6-channels-out) | A different tone on each of the 8. None is heard in another, 80 dB down or more |
| 2 | XLR left and right, balanced: +14 dBu (4 V) or more into 10 000 ohm, about 250 ohm in each contact | The input of a mixer. [PCM5242](https://www.ti.com/lit/ds/symlink/pcm5242.pdf): 2.1 V on each contact. Calculated: +14.3 dBu | Loudest tone into 10 000 ohm |
| 3 | An XLR to RCA cable, which joins contact 3 to ground, does no harm: **2 V (+8.4 dBu)**, half of the level of nr 2. No oscillation, distortion below 0.01 % | Many DJ systems have RCA. See [the grounded contact](#the-grounded-contact) | Contact 3 to ground, loudest tone, one hour, with 1 m and 10 m of cable. Look for oscillation up to 10 MHz. Then nr 2 again |
| 4 | 48 V coming back from a mixer does no harm, also when plugged in live, on or off | Some mixers send it on all inputs. See [48 V from outside](#48-v-from-outside) | 48 V through 2 x 6810 ohm, plugged in 20 times on and 20 times off. Then nr 2 and nr 20 again |
| 5 | **Amp**, one 6.35 mm stereo socket, is switched by the program: *mono*, left and right together and balanced, or *stereo*, left on the tip and right on the ring | An amp for instruments has one input. A cable from 6.35 mm to two RCA goes into a DJ system. See [Amp](#the-amp-socket) | Both settings with a stereo plug, a mono plug and an RCA cable |
| 6 | Amp starts silent, then *mono* at 10 dB below the loudest. It keeps no other setting after switching off | The setting nobody can be hurt by | Switch on 20 times with an amp connected |
| 7 | Both headphone sockets play the headphone pair, each with its own volume. The program sends the main mix there too, until somebody asks for another | Two people, or a lap and a table. Decided | Listen, then nr 1 |
| 8 | Headphones from 16 to 300 ohm, 100 mW or more into 32 ohm, starts quiet | [TPA6130A2](https://www.ti.com/lit/ds/symlink/tpa6130a2.pdf): 138 mW | 32 ohm on both, loudest, no clipping |
| 9 | Two speakers of 4 ohm, about 2.5 W each, off while headphones are in | [TPA2016D2](https://www.ti.com/lit/ds/symlink/tpa2016d2.pdf): 2.8 W | 4 ohm load. Noise of the microphone while they play |
| 10 | Nothing above 10 mV comes out while switching on or off, starting, or after a crash of the program | It would hurt ears and speakers | Oscilloscope on all outputs, 20 times each, also pulling the power |

### Inputs
| Nr | Requirement | Why, and where it comes from | Test |
|---|---|---|---|
| 11 | One combo socket: XLR for a microphone, 6.35 mm for an instrument. 48 V only ever reaches the XLR contacts | A guitar must never get 48 V | Meter on the tip and ring with 48 V on |
| 12 | Microphone: gain 0, and 9 to 60 dB in steps of 3 dB, by the program. About 2000 to 7000 ohm (estimate) | [PGA2505](https://www.ti.com/lit/ds/symlink/pga2505.pdf) | Each step within 0.5 dB |
| 13 | Microphone: noise at the input of -120 dBu or less at 30 dB of gain, 20 Hz to 20 kHz | The chip gives about -123 | 150 ohm instead of a microphone |
| 14 | Instrument: 1 million ohm, up to +10 dBu (2.4 V) | A pickup loses its high notes with less. The level is an estimate for loud active ones | 10 000 ohm in series loses less than 0.2 dB |
| 15 | **Line in: loudest +24 dBu (12.3 V)** in the setting *loud*, and +14 dBu (3.9 V) in *normal*. About 7500 ohm | The booth output of a DJ mixer, or RCA. Calculated: +24.5 and +14.7. See [Line in](#line-in) | +24 dBu without clipping, also while it is set to *normal* by mistake, then again nr 20 |
| 16 | A quiet source (-10 dBV, a phone or RCA) is 80 dB or more above the hiss | Calculated: 83 dB | Measure in *normal* |
| 17 | One built-in microphone, only used when chosen | Quick recordings | Record speech at 50 cm |
| 18 | Four channels at the same time, for example Line in (2), the microphone, and *one* of instrument or built-in microphone | See [at the same time](#what-works-at-the-same-time) | Record 4 channels, a different tone in each |

### Sound and time
| Nr | Requirement | Why, and where it comes from | Test |
|---|---|---|---|
| 19 | 48 000 per second, 24 bit, one rate only | The instrument works at 48 000. One clock | A tone of 1000 Hz against a known counter |
| 20 | From XLR out to Line in: noise 100 dB below the loudest, distortion below 0.01 %, level within 0.5 dB from 20 Hz to 20 kHz | A little below what the chips can do. The output gives 114 dB, the input 106 | A cable, and the free program REW |
| 21 | In and out again in 10 ms or less | More is felt while playing. Blocks of 64: 2.7 ms for two. Converters: about 1 ms | A click through the cable of nr 20 |
| 22 | All channels on one clock, less than one sample between any two outputs, for an hour | With two clocks a click or a gap comes every few minutes | The same click on all 8, at the start and after an hour |

### 48 V for a microphone
| Nr | Requirement | Why, and where it comes from | Test |
|---|---|---|---|
| 23 | 44 to 52 V with 10 mA, through 6810 ohm in each contact, the two within 0.4 % | The standard for it (IEC 61938) | Meter, open and with a load of 10 mA |
| 24 | Switched by the program. Off at start and after a crash. On only after somebody asks. The light for it shows the 48 V itself, not the setting | A ribbon microphone can break. A light that follows the setting can lie | Stop the program while it is on |
| 25 | Goes up over about 1.5 seconds. That input is silent for 3 seconds. Below 5 V within 5 seconds after switching off | No bang | Record while switching |
| 26 | Survives a short circuit of one or both contacts, 20 times | Plugging in with 48 V on. At most 14 mA in all, but the capacitors give amperes for a moment | Then nr 13 and nr 20 again |

### Everything else
| Nr | Requirement | Why, and where it comes from | Test |
|---|---|---|---|
| 27 | MIDI in and out, 3.5 mm type A. In is separated by light | The usual way for this plug. No hum from another instrument | Out to in, 10 000 messages, none lost |
| 28 | One stereo socket for two pedals, and four sliders: 10 bit or better, 100 times a second or more | Steps should not be heard | Move slowly, look for jumps |
| 29 | One sound device in Linux, with a driver that is in the Linux of the Pi. No kernel and no driver of our own | A driver of our own has to be repaired with every update | A new SD card, plug in, `aplay -l` |
| 30 | Sound to and from a computer over the `Computer` socket: 2 channels each way or more | Decided. Only software: the Pi acts as a sound card there. The audio board does nothing for it | Record on a computer for an hour |
| 31 | 5 V in, 4.75 to 5.25 V, on its own pair of wires for each board. Board A takes 0.81 A at most, and cuts itself off between 1.03 and 1.39 A | See [power](#power-and-heat) | Meter in series |
| 32 | Works in the closed case with the air around the boards at 60 °C. No part above 85 °C | The case is the heat sink | One hour at the loudest, with a thermometer on each chip |
| 33 | Boards touch the case at **one** point. Contact 1 of each XLR goes to the case at the socket, by the shortest way. All other sockets are insulated | More than one way for the current gives hum | Everything of nr 13 and nr 20 again in the closed case, also while charging |
| 34 | Every wire to a socket ends in a plug that fits one way only. Different numbers of contacts, so that two cannot be swapped | Wired by hand | Try to swap them |
| 35 | At most 17 mm high, with the plugs in | The place in the case | Calliper |
| 36 | 1 pin of the Pi stays free, 3 with our own setting file, and 1 contact of the converters on a test point | For what we forgot | Look at the drawing |
| 37 | Only our own 5 V comes in. No mains. A fuse or a current limit for each board, and 48 V is marked on the board | A short circuit must not reach the battery | Short each supply, on a bench supply with a limit |

### Room for a module
| Nr | Requirement | Why, and where it comes from | Test |
|---|---|---|---|
| 38 | Each module place, left and right, has USB-C and a sound plug: stereo in, stereo out, a quiet ground, a time pulse, and "a module is here" | Decided. USB-C has power and data, but sound over it would be late and on another clock | A tone each way at both places, while the USB-C there gives 1 A |
| 39 | A module gets its own mix, and is heard and recorded like Line in | A fourth converter out | A different tone in each pair |
| 40 | Nothing breaks when a wrong plug, a coin or a live cable touches the contacts, and no supply is on them | Somebody will do it | Each contact to ground, and to 5 V, for a minute |
| 41 | Nothing is sent to a module, and nothing is heard from it, before it is recognised | No bang when it slides in | Slide it in and out 50 times, with an oscilloscope on XLR |
| 42 | The plug finds its own way in, and lives for 10 000 times or more | The deck is slid onto a module without looking | The figure of the maker, then nr 38 again after 500 times |
| 43 | A microphone and a guitar at the same time, on separate channels. The guitar sees 1 million ohm | To record singing and playing on separate layers. See [microphone and guitar](#microphone-and-guitar) | Record both, and hear how much of one is in the other: 70 dB down or more |
| 44 | Beside a DJ system, both on mains power: no hum that is heard. 70 dB or more below the loudest | The deck stands beside one most of the time. See [beside a DJ system](#beside-a-dj-system) | Both cables in, both on mains, everything silent, and look at 50, 100 and 150 Hz |

## Why it is like this

### The driver
Read on 2026-12-26. Nothing of it is tried on a real Pi 5.

| Question | Answer | Where it says so |
|---|---|---|
| How many lines for sound reach the pins? | **Four in and four out**, each with 2 channels | [Raspberry Pi's paper on I2S](https://pip-assets.raspberrypi.com/categories/1259-audio-camera-and-display/documents/RP-009699-WP-1-Using%20the%20I2S%20peripherals%20on%20Raspberry%20Pi%20SBCs.pdf), tables 3 and 4. The same in [the document of the chip](https://datasheets.raspberrypi.com/rp1/rp1-peripherals.pdf), 3.7.1, and in [its driver for the pins](https://github.com/raspberrypi/linux/blob/rpi-6.12.y/drivers/pinctrl/pinctrl-rp1.c) |
| "Only two are connected to usable pins"? | That is about the three sound *units* in the chip, not about lines. The two are the same pins twice: one unit makes the clock, the other follows one | The same paper, "Raspberry Pi 5" |
| 8 out and 4 in at once? | Yes, on one clock, when the program opens **8 in and 8 out**. Four of the inputs stay silent | [The ready driver](https://github.com/raspberrypi/linux/blob/rpi-6.12.y/sound/soc/bcm/rpi-simple-soundcard.c), `hifiberry-dac8x`: up to 8 each way, and as many in as out. [The driver below it](https://github.com/raspberrypi/linux/blob/rpi-6.12.y/sound/soc/dwc/dwc-i2s.c) takes 2, 4, 6 or 8 |
| Has anybody done it? | HiFiBerry sells 8 out with 8 in for the Pi 5, and [shows it recording 8 channels](https://www.hifiberry.com/docs/projects/build-a-multi-channel-digital-audio-workstation-daw/) | We found no measurement with all in and out at the same time |
| Who makes the clock? | The Pi. 3.072 MHz, which is exactly one twentieth of its sound clock of 61.44 MHz | [The list of its clocks](https://github.com/raspberrypi/linux/blob/rpi-6.12.y/arch/arm64/boot/dts/broadcom/rp1.dtsi) |

What follows from it:

- **No driver of our own.** `dtoverlay=hifiberry-dac8x` is enough for the first test. It looks at GPIO5: joined to ground means that there are
  inputs. So the board joins it to ground through 1000 ohm
- **The modules make it 8 out.** The ready setting has 8 out on GPIO21, 23, 25 and 27, so the fourth converter needs nothing new. Then the
  program opens 8 in and 8 out, and four of the inputs stay silent
- That setting also takes GPIO24 and 26, which we do not need. A file of our own of about 40 lines gives those back. It is a
  setting, not a driver
- The program has to open it with **32 bits**. The ready driver does not fix the speed of the clock, and with 24 bits it becomes 48 instead of 64
  steps for each sample
- Linux does not know which converters are there. So **our program sets them up** over I2C at every start: volume, which input,
  and that they take their clock from the Pi. The converters stay silent until that is done
- A Pi gives no fast clock (MCLK). The PCM5242 and the PCM1865 make it themselves from the slow one, both data sheets describe that. The
  first chip needs a setting for it, the second does it by itself
- If the clock of the Pi turns out to be too restless, the board makes it. See [the clock](#the-clock)

A Pi 4 has one line each way, so it can only play the main pair. Before this choice the plan was a USB sound chip on a fourth board. That
is still the way out if the Pi 5 disappoints: the converter board would stay the same.

The app has to learn it too: it opens one device with 2 channels now, and needs 8.

### The clock
**What we recommend: a clock of our own on the board, off at first.** An oscillator of 24.576 MHz and a small chip that hands it to the five
converters are on the board. They cost about $3.50 (estimate).

| | The Pi makes the clock | Our oscillator makes it |
|---|---|---|
| What the makers say | Works. The converters make a fast clock from the slow one with a circuit inside | "Best performance" with a clean clock from outside: PCM5242 SLASE12A page 47, section 8.8.1, and PCM1865 SLAS831D page 73, section 10.1.3 |
| How restless | Not published for the Pi 5. We found no measurement | 5 ps at most: Abracon ASE page 2 |
| Linux | A driver that is there, `hifiberry-dac8x` | A setting file of our own. The Pi can follow a clock, but we did not try it |
| Would anybody hear it | - | Probably not. It can probably be measured. Our judgement |
| When it fails | - | The Pi makes the clock again, by a setting |

So: start with the clock of the Pi, because that is ready. Then let the program switch on ours through the PCM1865 (`CLOCK_ON`), which
makes the slow clocks for everybody. No part has to be changed. **The Pi and the PCM1865 may never both drive the clock**, so the program first
turns the pins of the Pi into inputs. 33 ohm in each line make a mistake harmless for a short time.

### The pins of the Pi
| Pins | For |
|---|---|
| GPIO18, 19 | Clock for each bit, and for left and right |
| GPIO21, 23, 25, 27 | Out: main, headphones, Amp, modules |
| GPIO20, 22 | In: channels 1 and 2, then 3 and 4 |
| GPIO2, 3 | I2C: the five converters, the first headphone amp, speakers, sliders and pedals |
| GPIO12, 13 | A second I2C, for the second headphone amp. Both have the same address, which cannot be changed |
| GPIO6 | Silences the converters. Silent until the program says otherwise |
| GPIO16, 17 | Relays of the XLR sockets, and of Amp |
| GPIO4 | Tells the program whether the board allows sound (`ARMED`) |
| GPIO0 | The time pulse for the modules. The Pi looks for a memory chip on this pin when it starts, so a few pulses go out then. **We want to move it**, see [below](#the-time-pulse-should-move) |
| GPIO8, 9, 10, 11 | SPI: gain of the microphone |
| GPIO7 | 48 V on. Off until the program says otherwise |
| GPIO14, 15 | MIDI in and out (`midi-uart0-pi5`) |
| GPIO5 | Joined to ground on the converter board, see above |
| **Free** | GPIO1. With our own setting file also 24 and 26 |

### The time pulse should move
Nothing stops the pulses on GPIO0 while the Pi starts, so a module that follows them makes a few steps. The [rules for boards on the
Pi](https://raw.githubusercontent.com/raspberrypi/hats/master/README.md) also want GPIO0 and GPIO1 left alone when there is no memory chip.

| Way | Costs | For and against |
|---|---|---|
| **GPIO24, contact 18. Our advice** | Another contact in the cable, and one number in the code. No new part. Works only with our own setting file of about 40 lines | We want that file anyway for our own clock. With the ready setting GPIO24 is an input, so the pulse stays off and all else works. It is pulled down when the Pi starts, as we know it, **to be tried on a real Pi** |
| GPIO26, contact 37 | The same | With the plug turned round, contact 37 meets the 5 V of contact 4. So not this one |
| A pin that is free with the ready setting | - | There is only GPIO1, and that belongs to the memory chip too |
| Let it pass only when `ARMED` | A chip with two AND gates (SN74LVC2G08, not checked) in place of U25, about $0.30 (estimate) | U14 has no gate to spare. The pulses still go out on GPIO0 while it is `ARMED` and the Pi starts again |
| `force_eeprom_read=0` in [the settings of the Pi](https://www.raspberrypi.com/documentation/computers/config_txt.html) | One line on the card | It stops the search. But another card brings the pulses back, so only until the pin has moved |

The circuit is as before until the owner has decided.

### The cable to the Pi
Two plugs on our side, J1 for sound and J2 for control, and one on the Pi.

<!-- cable, from the code -->
| Our contact | Net | GPIO | Contact of the Pi | Twisted with our contact | Longest |
|---|---|---|---|---|---|
| J1, 1 | GND | - | 14 | 2 (PI_BCK) | 15 cm |
| J1, 2 | PI_BCK | 18 | 12 | 1 (GND) | 15 cm |
| J1, 3 | GND | - | 34 | 4 (PI_LRCK) | 15 cm |
| J1, 4 | PI_LRCK | 19 | 35 | 3 (GND) | 15 cm |
| J1, 5 | GND | - | 30 | 6 (PI_DATA_MAIN) | 15 cm |
| J1, 6 | PI_DATA_MAIN | 21 | 40 | 5 (GND) | 15 cm |
| J1, 7 | PI_DATA_HEAD | 23 | 16 | 8 (GND), 9 (PI_DATA_AMP) | 15 cm |
| J1, 8 | GND | - | 20 | 7 (PI_DATA_HEAD), 9 (PI_DATA_AMP) | 15 cm |
| J1, 9 | PI_DATA_AMP | 25 | 22 | 8 (GND), 7 (PI_DATA_HEAD) | 15 cm |
| J1, 10 | DATA_IN_1 | 20 | 38 | 12 (GND), 11 (DATA_IN_2) | 15 cm |
| J1, 11 | DATA_IN_2 | 22 | 15 | 12 (GND), 10 (DATA_IN_1) | 15 cm |
| J1, 12 | GND | - | 25 | 10 (DATA_IN_1), 11 (DATA_IN_2) | 15 cm |
| J1, 13 | PI_DATA_MODULES | 27 | 13 | 14 (GND) | 15 cm |
| J1, 14 | GND | - | 9 | 13 (PI_DATA_MODULES) | 15 cm |
| J2, 1 | PI_SDA | 2 | 3 | 2 (GND), 3 (PI_SCL) | 30 cm |
| J2, 2 | GND | - | 6 | 1 (PI_SDA), 3 (PI_SCL) | 30 cm |
| J2, 3 | PI_SCL | 3 | 5 | 2 (GND), 1 (PI_SDA) | 30 cm |
| J2, 4 | PI_MUTE_N | 6 | 31 | - | 30 cm |
| J2, 5 | PI_MAIN_ON | 16 | 36 | - | 30 cm |
| J2, 6 | PI_AMP_ON | 17 | 11 | - | 30 cm |
| J2, 7 | INPUTS_THERE | 5 | 29 | - | 30 cm |
| J2, 8 | PI_ARMED | 4 | 7 | - | 30 cm |
| J2, 9 | PI_PULSE | 0 | 27 | - | 30 cm |
<!-- end -->

Where each GPIO is comes from [Raspberry Pi's own tool](https://github.com/raspberrypi/utils/blob/master/pinctrl/gpiolib.c).
The lengths are our judgement, not measured. Contact 1 of the Pi is the square one, next to the corner without USB sockets.

**What can be plugged in wrongly:**

| Mistake | Can it happen | What happens then |
|---|---|---|
| J1 or J2 turned round | No. The rim of the plug has slots on one side only | - |
| J1's plug on J2 | No. It is 29.8 mm long and the place is 19.9 mm (JST PH, page 22) | - |
| J2's plug on J1 | Only by force or carelessness: it is loose in there, and 5 contacts stay empty | No sound. Neither plug has a supply. Outputs of the Pi can be joined to ground, and whether it survives that for long is not known |
| The plug on the Pi, turned round | **Yes. The Pi has bare pins that stop nothing** | Nothing of ours meets its 5 V, a test looks at that. The data line for main meets 3.3 V through 33 ohm, harmless. Some of its outputs meet ground, as above |
| The plug on the Pi, moved by one row | **Yes** | **This breaks things.** The 5 V of the Pi can meet our ground, or go into U13, which takes 4.6 V at most (TI SN74CBTLV3245A, section 4.1) |

So on the side of the Pi:

- **One plug of 2 x 20 for both cables**, never single wires or small plugs. Moved by one row, it leaves pins bare, and that can be seen
- Mark contact 1 on the plug. Leave contacts 2, 4 and 39 of it empty. 39 is ground, but turned round it would be 5 V
- **A printed collar should make the wrong row impossible. Our advice, not drawn yet.** It is a frame around the 2 x 20 pins, held by the two screws of the Pi at both ends of
  the row, so it cannot move. The plug fits in only one way: moved by one row it stands on the frame. A slot on one side and a nose on the plug also stop it from being turned round. About
  $1 of plastic (estimate), and no soldering. It replaces the strip in the case

| Other ways | Price | Why not first |
|---|---|---|
| A [plug with a rim](https://www.sparkfun.com/products/13054) in place of the bare pins | $1.05 | The Pi comes with its pins soldered in. 40 contacts have to come out first, and that can break the Pi |
| A small board of our own, screwed on the Pi, with a socket below and plugs like J1 and J2 above | About $20 for five (estimate) | As safe as the collar, and the cables become simple. But one board more. The second choice |
| A ready adapter with a rim that is only pushed on | - | We found none. It could be pushed on one row beside, too |
| Protection on our side | A chip in place of U13 that takes 5 V, and more in each line | It does not help when 5 V meet our ground |

- Before the first start, without power: measure from contact 2 of the Pi to ground of our board. It may not be a short

"A module is here" and the three switches in front of the inputs use no pins of the Pi. They hang on spare contacts of two converters.
The addresses on I2C: 0x4a in, 0x4c, 0x4d, 0x4e and 0x4f out.

The Pico with the keys and pads, the card reader, `USB` and the modules use no pins, they are on USB. A fan has its own plug on a Pi 5.

### 4 or 6 channels out
This was before the modules, which add two more.

| | 4 | **6 (recommended)** |
|---|---|---|
| Amp plays | The same as XLR, at the same level | What we want: own level, own tone, own delay |
| Mono or stereo at Amp | A relay and two or more amplifiers | The program does it, no switch |
| Parts | Relay $1, amplifiers $2 to 3 | A third converter $3 to 7, half an amplifier chip, about $5 to 10 more |
| Room | About the same | About 3 cm² more |

An amp for instruments wants about 10 dB less than a mixer. With 4 channels, turning it down also turns down the XLR. The
Pi 5 can do either. The three converters are the same chip with another address (0x4d, 0x4c, 0x4e).

### The Amp socket
Tip and ring each have their own channel and their own 250 ohm. So no setting and no plug can do harm.

| Set to | Plug | What comes out |
|---|---|---|
| Mono | Stereo plug into a balanced input | Everything, +14 dBu at most |
| Mono | Mono plug (a guitar cable). It joins the ring to ground | Everything, half the level. The ring gives 12 mA into the ground, which it can |
| Mono | Cable to two RCA | Both sides play, but one is upside down. Added together they cancel. Harmless, sounds wrong |
| Stereo | Cable to two RCA | Left and right, 2 V |
| Stereo | Mono plug | Only left |
| Stereo | Stereo plug into a balanced input | Only what differs between left and right. The voice in the middle is gone. Harmless, sounds wrong |

### The grounded contact
The amplifier of contact 3 then works into 250 ohm, and has to take 11.9 mA. The [OPA1679](https://www.ti.com/lit/ds/symlink/opa1679.pdf)
does 24 mA at 85 °C (SBOS855E figure 6-23), and 1.57 V are left before it clips (calculated). TI asks for about 50 ohm in series against
oscillation with long cables (section 8.1.1), and there is 250. **Not certain:** that figure is for a supply of 18 V and ours has
6 V, and the data sheet gives no distortion for this case. So nr 3 has to be measured on the first board.

### 48 V from outside
- A relay for each output joins the socket to ground while it is off. That is also the mute at switch-on
- 200 ohm sit between socket and electronics, then two diodes to the supplies (BAT54S), then 50 ohm
- Plugged in live: 0.24 A for a moment, and the diodes take 0.6 A for up to 10 ms (onsemi BAT54SLT1G, Rev. 18, page 1). After that 6.8 mA for as
  long as it lasts, which the amplifier can take while it plays on. 2.05 V are left before it clips (calculated)
- The supplies need a part that eats what the diodes send there: SMAJ6.5A on each. The SMAJ5.0A of the first design would have passed current all the time at 6 V

### Line in
One stereo socket has two signals and a ground, so it is not balanced. A balanced output plugs in with a cable that uses contact 2 and
ground of each side. Transformers in the cable help if it hums.

Each side goes to two inputs of the converter: *normal* through 10 000 ohm, and *loud* with a divider behind it. The program picks. The one
not in use then gets at most 1.8 mA, below the 5 mA that the chip survives (PCM1865 SLAS831D page 74, and our sum).

Why two, when the chip can also change its own gain: with a single contact, most of its noise is there before the gain. It has 106 dB at 0 dB and
only 75 dB at 32 dB of gain (page 13). So the level has to be right before it reaches the chip.

A booth output of +24 dBu is the most a mixer usually has. **There is no XLR through on the deck**: speakers for a stage have it.

### What works at the same time
The [PCM1865](https://www.ti.com/lit/ds/symlink/pcm1865.pdf) records four channels. Decided: that is enough, no second chip. Channels 1 and 3 can
take any of its left contacts, and 2 and 4 any of its right ones (SLAS831D page 30). The app shows what can be picked together.

Two at a time:

<!-- pairs, from the code -->
| | Microphone | Guitar in Line in | Instrument in the combo socket | Built-in microphone | Line in, stereo | Module left | Module right |
|---|---|---|---|---|---|---|---|
| **Microphone** |  | yes | **no** | yes | yes | yes | yes |
| **Guitar in Line in** | yes |  | **no** | yes | **no** | yes | yes |
| **Instrument in the combo socket** | **no** | **no** |  | yes | yes | yes | yes |
| **Built-in microphone** | yes | yes | yes |  | yes | yes | yes |
| **Line in, stereo** | yes | **no** | yes | yes |  | yes | yes |
| **Module left** | yes | yes | yes | yes | yes |  | yes |
| **Module right** | yes | yes | yes | yes | yes | yes |  |
<!-- end -->

Useful sets, and where they arrive:

<!-- sets, from the code -->
| Together | Channels of the PCM1865 |
|---|---|
| Microphone + Guitar in Line in | Microphone: 1. Guitar in Line in: 2 |
| Microphone + Guitar in Line in + Module left | Microphone: 1. Guitar in Line in: 2. Module left: 3, 4 |
| Microphone + Line in, stereo | Microphone: 1. Line in, stereo: 3, 4 |
| Guitar in Line in + Module right | Guitar in Line in: 2. Module right: 3, 4 |
| Instrument in the combo socket + Line in, stereo | Instrument in the combo socket: 2. Line in, stereo: 3, 4 |
| Line in, stereo + Module left | Line in, stereo: 3, 4. Module left: 1, 2 |
| Module left + Module right | Module left: 3, 4. Module right: 1, 2 |
<!-- end -->

- Beside a module on the left, Line in uses *loud*. A phone is then 74 dB above the hiss instead of 83 (calculated). Beside a module on
  the right it uses *normal*, and takes +14 dBu
- Both modules at once fill all four channels
- The microphone and an instrument in the combo socket exclude each other, because it is one socket. The guitar then goes into Line in

**Switching without a click.** The PCM1865 can fade each channel by itself. The program fades to silence, switches, waits 100 ms until
the capacitors at the contacts have settled, and fades in again. Both sides of every switch rest at 0 V, and the switches add only 3 pC
([TMUX6234](https://www.ti.com/lit/ds/symlink/tmux6234.pdf) SCDS442C). Not measured. Test: record silence and switch 50 times, nothing above -80 dB.

### Microphone and guitar
A pickup loses its high notes with less than about 1 million ohm, and Line in has 7500. So the left side of Line in can become a guitar input:
the switches lift both ways into the converter, and an amplifier with 1 million ohm in front listens instead.

| | **Line in, left side (chosen)** | A second combo socket |
|---|---|---|
| Parts on this board | 2 chips, 3 resistors, 5 capacitors: about $3.50 | The same, if it goes to its own contact |
| Panel | Nothing new | A socket of about 26 x 31 mm, and about $3 to 4 (estimate) |
| Loudest | 2.5 V, +10.2 dBu | The same |
| Hiss at the plug | 13 µV. A soft guitar of 0.1 V is 78 dB above that | The same |
| Load | 1 million ohm and about 150 pF | The same |
| Microphone and guitar | Yes: channel 1 and channel 2 | Yes |
| With a stereo synth in Line in | No, the socket is taken. A module can still be there, or the guitar goes into the combo socket without a microphone | Yes: 1, 2, and 3 with 4 |

All numbers are calculated in `circuit/limits.ts`. **What tips it:** the only thing a second socket adds is microphone, guitar and a stereo synth in
Line in at once. If that happens often, the socket is worth its room. The guitar needs a mono plug: that joins the right contact to ground, which does no harm.

### Beside a DJ system
The deck mostly stands beside a Pioneer XDJ-RR. Its numbers are in [the quick start guide](https://www.fullcompass.com/common/files/34167-XDJRRUserStartGuide.pdf), page 18 of the English part.

| Cable | Set | Level |
|---|---|---|
| Amp of the deck to AUX, RCA | Amp: *stereo*. AUX: LINE | AUX expects -12 dBu (0.195 V). Ours at its loudest is +8.7 dBu, 21 dB more. So the app gets a setting "DJ system" that starts 12 dB lower. The guide does not say how much AUX takes before it clips |
| MASTER 2 to Line in, RCA | Line in: *loud* | It gives +2 dBu usually and +20 at most. *Loud* takes +24.5, *normal* only +14.7. The usual level is 83 dB above our hiss |

**Hum.** RCA has one wire for both sound and ground, so what flows in the screen is heard:

- The XDJ-RR has a separate power supply with 12 V DC. The guide does not say whether that is joined to earth
- With a charger for the deck that has two pins, at most about 0.25 mA leak into the screen. Over 0.07 ohm that is 17 µV, 81 dB below the usual level of AUX. Fine
- With an earth at both devices, a few hundred mA can flow through the screen. Some 10 mV of hum are then possible, only 26 dB below. That is loud

So: a charger with two pins, short cables next to each other, and both devices in one socket strip. If it still hums: a small box with
two transformers in the cable ends it, for $20 to 40 (estimate). All of this is calculated from guesses for the leak and the cable. Measure it (nr 44).

### The sound plug for a module
The parts behind it are on the converter board: a converter out, amplifiers, protection. Two plugs, J10 (left) and J11 (right), go by cable
to a small board in the wall of the deck. That board carries only the contacts.

| Contact | J10, J11 | What |
|---|---|---|
| 1, 3 | OUT_L, OUT_R | Sound to the module, 2.1 V at most, 1000 ohm |
| 2, 6 | QUIET | Quiet ground of the module. 10 ohm to ours, so the current of its USB takes the other way |
| 5, 7 | IN_L, IN_R | Sound from the module, 2.1 V at most. We listen to the difference to QUIET |
| 9 | PULSE | Time pulse, 3.3 V, 470 ohm |
| 11 | HERE_N | The module joins this to ground |
| 4, 8, 10 | GND | Screens of the cable, and the way back for the pulse |

| | **Spring contacts and gold pads (recommended)** | DE-9, as on old computers |
|---|---|---|
| Outline | 2 x 6 contacts, 2.54 mm apart: a block of 15.3 x 5.1 mm on the module. The wall gets a window of 16 x 6 mm in front of pads | 30.8 x 12.5 mm flange on each side |
| Behind the wall | A board of about 28 x 12 mm, 10 mm deep with its plug, 15 mm with the cable (estimate) | About 12 mm and the cable |
| How often | 50 000 times. Pressed in by 0.7 mm at 0.85 N each, 1.4 mm at most | 200 times for a usual one |
| Finds its way | Yes, it is flat. The guide pins of the module do it, 0.5 mm off is fine | Only with some play |
| Pull | The springs push with about 10 N, the two screws hold that | A plug has to be pulled out |
| Where | [Preci-Dip 811](https://docs.rs-online.com/b75b/0900766b81382ba2.pdf), at RS and Mouser in small numbers. About $5 to 10 (estimate) | Everywhere, about $1 to 3 |

**Take the springs.** They fit beside the USB-C where only 41 mm of edge are left, nothing sticks out of the deck when no module is there, and dirt can be wiped off. The DE-9 is the way out
when the springs turn out to lose contact on stage. The maker promises no gap longer than 50 ns when shaken.

- The springs belong on the module, the pads on the deck. A spring that is bent is then on the cheap part
- The pads need hard gold, not the thin gold of usual boards
- HERE_N sits at the end of the row, and its pad should lie a little deeper than the others, so that it closes last. The program waits 0.2 seconds, looks at what USB says,
  and only then lets sound through
- A module has to listen to OUT against QUIET, and joins its ground to QUIET at one place only. Then hum is at least 54 dB smaller (calculated)
- **Not checked:** the exact number for a double row (the maker calls it 813). Two single rows of 811 do the same

### Silence at switch-on and off
1. Power comes. Relays are at rest, so all sockets are joined to ground. Converters are muted by their own contact
2. The program opens the sound device and sends silence, so the clock runs
3. It sets up the converters, takes away their mute, and only then switches the relays

On the board a small memory (`ARMED`) has to agree. It forgets when 5 V is too low or too high, and comes back only when the program asks for sound again.
So a Pi that starts, hangs or has no power cannot make a noise.

**Off, the normal way:** the program fades out, lets the relays go, mutes, and waits 10 ms.

**When somebody pulls the power, a short click is possible.** The sums:

| | |
|---|---|
| The converters want silence for 150 samples and 0.2 ms before their power goes | 3.3 ms. PCM5242 SLASE12A page 63, section 10.2 |
| The relays need to let go | 3 ms at most. Omron G6K page 3 |
| 5 V lasts after the plug is out, everything loud | About 0.08 ms with what is on the board |
| To make it last until the relays are open | About 1500 µF more. That needs 1 cm² and a gentler start |

The board sees the missing 5 V at once and lets go of the relays and the mute together. In the [virtual test bench](bench.md#when-somebody-pulls-the-plug) a click
lasts 2.6 ms at most. **It can be as loud as the loudest sound, about 6 V, also when nothing plays**, because nobody says what the converter does without power.
**So nr 10 is not met for this one case.** We judge that the large capacitor is not worth it: the battery is always there, so nobody pulls this plug while it plays.

**There is a place for that capacitor, C1006, and it stays empty.** It is only fitted when the first board needs it: see [the list](#measure-on-the-first-board).

### Power and heat
In watts. The Pi is from its maker, board A is calculated in `circuit/power.ts`, the rest are estimates:

| Part | While playing | At most |
|---|---|---|
| Board A: converters, outputs, relays, modules | 1.9 | 3.9 |
| Microphone and 48 V | 0.6 | 1.3 |
| Headphones | 0.2 | 0.4 |
| Speakers | 0.5 | 3 |
| **The three boards** | **3.2** | **8.6** |
| Pi 5 | 5 (estimate) | [10.1](https://www.raspberrypi.com/news/reducing-raspberry-pis-carbon-footprint-with-the-right-low-power-modes/) |

- The same page gives 3.0 W for a Pi 5 that does nothing, and 6.8 W at full work without cooling, because it slows down at 80 °C. A Pi 4: 2.6 and 6.2 W
- The deck with everything at its most, and the pad lights limited, comes to about **36 W. The charging board is good for 30.** So a second supply
  for lights and speakers is needed, or a limit on both. The numbers are in the plan of the handheld, in the repository of the synth
- Playing makes about 2 W more heat than planned for the Pi 4, and at full work about 4 W more in one spot. The block of metal
  from the chip to the case matters more now. Test it before the case is made

What board A takes from the 5 V of the deck, for the battery:

<!-- deck, from the code -->
| | Watt | Ampere at 5 V |
|---|---|---|
| Usual, no module | 1.7 | 0.34 |
| Usual, with a module | 1.9 | 0.38 |
| Worst case, everything loud and shorted | 3.9 | 0.81 |
| The board cuts itself off | | 1.03 to 1.39 |
<!-- end -->

**What the deck has to do:** give 4.75 V or more at the plug J3, and up to 1.4 A before the board cuts itself off. A module gets its own power
over USB-C, that is not in here. "Usual" is music at a normal level and no headphones on this board.

Each supply on the worst day. That is 5 V as low as allowed, hot, every output at its loudest and shorted to ground, and each part at the bad end of its data sheet:

**The first line is not measured at the plug.** The deck has to give 4.75 V at plug J3. Behind the guard U10 and the ferrite FB1 4.64 V of that are left, and that is
the number in the table. What comes after it needs 4.25 V.

<!-- margins, from the code -->
| Supply | Most that is asked | What it can give | Spare | Volt that are there | Volt it needs | Spare |
|---|---|---|---|---|---|---|
| 5 V | 0.812 A | 1.03 A | 27 % | 4.64 | 4.25 | 0.39 V |
| +7.5 V | 0.307 A | 0.70 A | 128 % | 7.29 | 5.75 | 1.54 V |
| -7.5 V | 0.489 A | 0.70 A | 43 % | 4.58 | 2.70 | 1.88 V |
| +6 V | 0.115 A | 0.15 A | 31 % | 7.29 | 6.64 | 0.65 V |
| -6 V | 0.115 A | 0.15 A | 31 % | 7.12 | 6.60 | 0.52 V |
| 3.3 V A | 0.136 A | 0.30 A | 120 % | 4.58 | 3.55 | 1.03 V |
| 3.3 V P | 0.136 A | 0.30 A | 120 % | 4.58 | 3.55 | 1.03 V |
| 3.3 V M | 0.032 A | 0.30 A | 838 % | 4.58 | 3.55 | 1.03 V |
| 3.3 V D | 0.106 A | 0.30 A | 183 % | 4.58 | 3.55 | 1.03 V |
| Relays | 0.090 A | a wire | | 4.58 | 3.95 | 0.63 V |
<!-- end -->

"3.3 V A" and "P" share one number in the data sheet, so each has to be able to give all of it. The relays need 3.95 V at 70 °C.

<!-- heat, from the code -->
| Chip | °C inside, with 60 °C around the board |
|---|---|
| TPS7A39 | 73 |
| TPS65130 | 78 |
| TPS259474 | 62 |
| TPS7A20, analog | 110 |
| TPS7A20, digital | 99 |
| OPA1679 | 108 |
<!-- end -->

All of them may be 125 °C. The numbers count with the boards that the makers measure on, ours is smaller, so measure it (nr 32). The first design had a quarter volt to spare in some places, and a fuse that let go at
0.52 A when warm.

| Supply | Made from 5 V by | For |
|---|---|---|
| ±7.5 V | [TPS65130](https://www.ti.com/lit/ds/symlink/tps65130.pdf), switching | Only for the next one |
| ±6 V, clean | [TPS7A39](https://www.ti.com/lit/ds/symlink/tps7a39.pdf) | Amplifiers |
| 3.3 V, four of them | [TPS7A2033](https://www.ti.com/lit/ds/symlink/tps7a20.pdf) | Converters, clock, logic, modules |
| +5 V and -5 V, clean | On the microphone board | The [PGA2505](https://www.ti.com/lit/ds/symlink/pga2505.pdf) takes 5.5 V at most (SBOS396B page 2), so **never join it to the ±6 V of this board** |
| 48 V, 20 mA | On the microphone board. TI has [a tested circuit](https://ti.com/document-viewer/lit/html/tidt235) | Microphone |

The 5 V come in slowly (0.06 A into the capacitors), then 3.3 V, then ±7.5 V once 3.3 V has been good for 0.2 seconds, then ±6 V. The sockets are joined to ground all that time.

What the deck has to give in that moment, the worst of each part. U10 lets 1.03 A through for certain, and the deck has to give 1.4 A:

<!-- start, from the code -->
| | Usual, into the capacitors | At most, into the capacitors | At most, with 3.3 V already awake | Heat in U10 while it starts, at most |
|---|---|---|---|---|
| Without C1006, as built | 0.02 A | 0.06 A | 0.34 A | 0.9 W |
| With C1006 | 0.32 A | 0.75 A | 1.03 A | 2.7 W |
<!-- end -->

**So C1002 stays at 10 nF, also with C1006.** At the very worst it comes just up to the lowest limit of U10. Above it U10 does not cut off while it starts, it only holds the current
there (TPS25947 SLVSFC9C page 33). The heat is no matter: it needs 14 ms, and stands 3 W for more than a second (figure 6-36). If a weak deck still minds: 22 nF halves the current. TI then wants 100 ohm in series with it (page 30),
and there is no place for that yet.

### The converter board in numbers
All calculated, or read in data sheets:

- **120 x 94 mm**, 4 layers, 377 parts on one side, and an empty place for C1006. It was 100 x 56.5 mm and 190 parts before the stronger supplies, the test points and the modules
- Four holes of 2.7 mm for M2.5, at 56 mm to each side and 43 mm up and down from the middle. No metal around them
- **13 mm high**: 1.6 mm board, 8 mm for the plugs with the other half in, 3.4 mm for their pins below. The highest part besides is a relay, 5.4 mm. C1006 would be 10.5 mm, so 15.5 in all: still below the wires above the plugs, and the case counts with 17
- Plugs: J1 and J3 on the left, J2, J8, J4, J9 and J10 along the top, J11, J5, J6 and J7 on the right. Nothing on the bottom edge. The plugs go in from above, so they
  need no room beside the board. The cables do: 10 mm on those three sides, and 5 mm above the plugs (estimate)
- The filter behind the converters takes 0.3 dB off at 20 000 Hz. That is part of the 0.5 dB of nr 20
- What is left of the switching supply at the sockets is calculated at 18 µV, all above 1.3 MHz
- 5 V outside of 4.25 to 5.29 V is cut off, below 5.49 V for certain. A surge at the plug meets a diode first
- Test points for every supply, clock and line with data, with their names printed

## How it hangs together
```
Pi 5 --sound pins------> A: converters --> relays --> XLR left, XLR right
  |                      |    +--module pair------> module left, module right (and back)
  |                      |    |     \---> relay ---> Amp
  |                      |    +--headphone pair---> C: headphones 1 and 2
  |                      |    +--main pair--------> C: speakers
  |                      +<-- Line in
  |                      +<-- B: microphone, instrument
  |                      +<-- C: built-in microphone
  +--SPI, one wire-----> B: gain, 48 V on
  +--I2C, serial-------> C: volumes, sliders, pedals, MIDI
  +--its USB-C socket--> Computer: sound and notes to and from a computer (software)
```

| Board | What is on it | Size (estimate), mm | When |
|---|---|---|---|
| A, converters | 4 x PCM5242, PCM1865, amplifiers, relays, ±6 V, 3.3 V | 120 x 94 (from the code) | First |
| C, headphones and the rest | 2 headphone amps, speaker amp, MIDI, pedals, sliders, built-in microphone | 65 x 56.5 | Second |
| B, microphone | One preamp, instrument input, 48 V, ±5 V | 65 x 45 | Last. Nothing else waits for it |

**Board A alone, with a Pi 5, already plays to XLR and Amp and records from Line in.** The inputs for B and C are quiet while nothing is
plugged in there.

| Cable | What goes over it | Contacts |
|---|---|---|
| Pi to A, sound | 2 clocks, 4 lines out, 2 lines in, ground between them. 15 cm at most, see [the cable to the Pi](#the-cable-to-the-pi) | 14 |
| Pi to A, control | I2C (2), mute, 2 relays, GPIO5, `ARMED`, time pulse, ground | 9 |
| Charging board to A | 5 V, ground | 2 |
| B to A | Microphone (2), instrument, ground between them | 6 |
| A to C | Headphone pair, balanced (4), main pair (2), built-in microphone, ground between them | 10 |
| Pi to B, Pi to C | Control, 3.3 V, ground | Not counted yet |
| A to each XLR | Contacts 2 and 3, and the screen of the wire. Contact 1 goes to the case at the socket | 3 |
| A to Amp | Tip, ring, 2 of ground | 4 |
| A to Line in | Left, right, 3 of ground | 5 |
| A to each module place | See [the sound plug](#the-sound-plug-for-a-module) | 11 |

- The plugs are JST PH, upright, 8 mm high with the other half in. The wire to a socket is soldered there
- **Room in the case:** all three are about 17 900 mm². The place now is 65 x 56.5 mm, a fifth of that. Add about 15 mm on one side of
  each for plugs. A slightly thicker case is probably the cheapest way. Not calculated
- A Pi 5 is as large as a Pi 4, but its network socket is on the other side of the USB sockets, and its USB-C and screen plugs
  moved. The drawings still show a Pi 4
- B stays as far from the charging board and the speakers as the case allows

## What others do: pedal-codec
[pedal-codec](https://github.com/pedal-science/pedal-codec) is an audio board for a Pi in a guitar pedal, with one chip for in and out (TAC5212).
Read on 2026-12-26. There are two versions. The one with combo inputs, 48 V and XLR outputs has a checked schematic and no
layout. The smaller one that came after it is laid out, but has no 48 V and no XLR outputs. We found no sign that either was made, so all their numbers
are simulated.

| | They | We |
|---|---|---|
| 48 V made by | One converter to 27 V, a doubler, a filter with a transistor | A chip from TI and a clean regulator |
| 48 V switched by | A real switch on the panel. The program can only see it | The program, off at start |
| Protection of the microphone input | 23.5 µF, 10 ohm, diodes to the supply (SS14), 22 ohm | Not designed yet |
| 48 V coming back into the XLR outputs | Blocked by capacitors (2 x 47 µF, 63 V in each contact), then diodes. 4.25 A for a moment when a contact is shorted, 13.4 mA at most in the amplifier | No capacitors: relay, 200 ohm and diodes. 0.24 A for a moment |
| Loudest at XLR | +8.1 dBu, from 5 V only | +14.3 dBu, from ±6 V |
| Driver | None in Linux yet for the chip. TI's was sent in, and changes were asked for. They set up the chip from a program | A ready one for the Pi 5. The chips are set up from our program, as they do |
| Channels | 2 in, 2 out | 4 in, 8 out |

What we take from it as ideas:

- The light is lit by the 48 V itself (nr 24)
- 48 V rises over 1.5 seconds with the input silent for 3 (nr 25). In their simulation 0.3 seconds gave a loud thump
- A shorted contact puts 0.34 W into its 6810 ohm. One small resistor is too weak, they use two in series
- Their capacitors differ by up to 20 %, which lets some hum through. A reason to stay without them at our outputs
- Quieter for the microphone input of a stage box: they have a switch of -20 dB. We can turn down the main pair in the program
- A real switch for 48 V is safer than a program. Decided: the program, with nr 24 as the answer to that

Their chip has only one pair out, so it does not change our choice. An XLR cable with a grounded contact is not in what we read.

**May we use parts of it?** Yes. The hardware and its documents are under
[CERN-OHL-P 2.0](https://github.com/pedal-science/pedal-codec/blob/main/LICENSE-CERN-OHL-P), the free kind: our board does not have to
get the same licence. The scripts are MIT. If we copy a part of the design, we have to:

1. Keep their notices: copyright 2026 Rik Hemsley, the link to the source, and the licence with its "no warranty"
2. Say that we changed it, with the date and what
3. Put a copy of the licence next to our files
4. Let everyone who gets a deck see those notices, for example under "Licences" in the app

Nothing of it is in our board. Whether to use any is not decided.

## Decided
| What | Since |
|---|---|
| Raspberry Pi 5, its own sound pins, no USB sound chip | 2026-12-26 |
| Two pairs or more: main, and headphones with their own sound | 2026-12-26 |
| 48 V stays, switched by the program, on the microphone board. That board may come last | 2026-12-26 |
| No XLR through | 2026-12-26 |
| Each module place has a sound plug beside its USB-C | 2026-12-26 |
| Four channels in are enough, one PCM1865 for all sources | 2026-12-26 |
| A microphone and a guitar at the same time, on separate channels | 2026-12-26 |

## To decide
| Question | Our advice |
|---|---|
| 4 or 6 channels out | 6. About $5 to 10 more, and Amp gets its own level. The Pi 5 has room for it, and it costs no other driver |
| Only 48 000 per second | Yes. One clock |
| Which plug for the modules | Springs and gold pads. See [the sound plug](#the-sound-plug-for-a-module) |
| A click of 3 ms at most when somebody pulls the power while it plays | Accept it, and measure. The way out is C1006, a large capacitor with an empty place. See [silence](#silence-at-switch-on-and-off) |
| Clock | Our own on the board, off at first. See [the clock](#the-clock) |
| Power | A second supply for the pad lights and the speakers. The charging board alone is 6 W short |
| Room in the case | Make the place for three boards before their outlines are fixed |
| Parts from pedal-codec | Not now. Look again at its microphone protection when board B starts |
| Who reviews it | Somebody with experience, before anything is ordered |

**Money (estimates).** Without the USB chip: about $13 less in parts for each deck, and one board less to design, about $500 with both tries.
A Pi 5 costs more than a Pi 4, look up today's price before buying. The first board, two tries with a review of it: about $700.

## The next step
Nothing has to be bought for the first two:

1. The app opens 8 channels, on any sound card that has them
2. A person with experience looks at the drawing of board A and the places of its parts. **Not done.** The automatic checks and the reviews by an AI are done, and
   they do not replace it. Only then the wires
3. A Pi 5 alone, still without a board: load the setting, open 8 in and 8 out, join GPIO21 to 20 and GPIO23 to 22 with a wire, and see
   whether what goes out comes back. That proves the driver for the price of a Pi
4. Only then order board A

## Measure on the first board
One list for everything that no sum and no simulation can say. First on a bench supply of 5 V with a limit of 1.4 A, without the Pi. "Test point" names are printed on the board.

| | What | How | Limit | Nr |
|---|---|---|---|---|
| ☐ | The cable to the Pi has no short | No power. Meter from contacts 2 and 4 of the Pi to ground of the board | No short | [cable](#the-cable-to-the-pi) |
| ☐ | Current while it starts | 0.1 ohm in the 5 V wire, oscilloscope over it, 10 times on | 0.34 A, or 1.03 A with C1006 | 31 |
| ☐ | Supplies | Meter on the test points: ±6 V and 3.3 V, silent and at the loudest | +5.78 to 6.14 V, -5.67 to -6.20 V, 3.25 to 3.35 V | 31 |
| ☐ | The guard cuts off | Turn the bench supply down, up, and load the board | 4.08 to 4.25 V, 5.29 to 5.49 V, 1.03 to 1.39 A | 31, 37 |
| ☐ | **The plug is pulled while it plays** | Oscilloscope on XLR and Amp, and on `5 V`, `PWR OK`, `MUTE`, `XLR ON`. 20 times loud, **20 times silent**, 20 times with all outputs at their loudest | 10 mV. Up to 0.1 V we accept. Above that: fit C1006 and do it again | 10 |
| ☐ | **How quick the relays let go** | From `XLR ON` going low until the contact is at ground | 3 ms. If it takes longer: [a Zener diode](bench.md#when-somebody-pulls-the-plug) | 10 |
| ☐ | Switching on and off, a crash of the program, only the Pi off, 5 V that fall slowly over a second | The same places, 20 times each | 10 mV. The amplifiers alone may make 7.5 | 10 |
| ☐ | Loudest tone, and with contact 3 to ground | 10 000 ohm, then contact 3 to ground for an hour, with 1 m and 10 m of cable | +14 dBu, then 2 V. Below 0.01 % distortion, no oscillation up to 10 MHz | 2, 3 |
| ☐ | 48 V into an output | Through 2 x 6810 ohm, 20 times in and out while it plays | Works as before afterwards | 4 |
| ☐ | One output in another | A different tone on each of the 8 | 80 dB down | 1 |
| ☐ | Guitar | A tone with and without 10 000 ohm in series, then +10 dBu | 0.2 dB, and no clipping | 14 |
| ☐ | **Line in at its loudest** | +24 dBu in *loud*, also set to *normal* by mistake. +14 dBu in *normal*, from 150 ohm. The simulation gives 0.27 and 0.1 % of distortion there | No clipping, nothing breaks | 15 |
| ☐ | Noise, distortion, all pitches | A cable from XLR to Line in, with REW. Also with our own clock | 100 dB, 0.01 %, 0.5 dB | 20 |
| ☐ | What is left of the switching supply | Oscilloscope on the ±6 V, then a spectrum at XLR up to 10 MHz | 10 mV on ±7.5 V. At XLR we calculate 18 µV | 20 |
| ☐ | Switching between inputs | Record silence and switch 50 times | Nothing above -80 dB | [inputs](#what-works-at-the-same-time) |
| ☐ | Heat in the closed case | An hour at the loudest, a thermometer on each chip | 85 °C outside | 32 |
| ☐ | Hum | The noise test again in the closed case, while it charges, and beside a DJ system | 100 dB | 33, 44 |

## Not checked
- The driver on a real Pi 5, with 8 in and 8 out at once. It is only read in the source
- How restless the clock of the Pi 5 is, and what that does to nr 20
- Everything that needs a real board: hum, noise, heat, distortion with a grounded contact, clicks
- The contacts of the JST plugs were read in [the drawing of the maker](https://www.jst.com/wp-content/uploads/2025/06/ePH.pdf), pages 1 and 3, and fit our pads: distance, holes, and on which side contact 1 is. Put a real plug on a print before ordering
- The pads of the PCM1865 are compared with the drawing by eye only once. Do it again before ordering
- How strong the OPA1679 is at ±6 V. The figure is for ±18 V
- How well the supply chips keep noise away: only typical curves, read by eye. The same for the efficiency of the TPS65130
- How much current the PCM1865 takes at most: its data sheet has only typical values, so we count 30 % more
- Whether a mains earth is on the supply of the XDJ-RR, and what its AUX takes before it clips
- Whether all parts of board A can be had, and what they cost together
- What Linux does with sound out of `Computer` and the converters at the same time. Those have two clocks, so the program has to even them out

