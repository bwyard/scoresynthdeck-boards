import type { Part } from '../kit/part';
import { PCM5242 } from './pcm5242';
import { PCM1865 } from './pcm1865';
import { OPA1679 } from './opa1679';
import { OPA1677 } from './opa1677';
import { TMUX6234 } from './tmux6234';
import { TMUX6219 } from './tmux6219';
import { TPS7A2033 } from './tps7a2033';
import { TPS259474 } from './tps259474';
import { TPS65130 } from './tps65130';
import { TPS7A39 } from './tps7a39';
import { SN74CBTLV3245A } from './sn74cbtlv3245a';
import { SN74LVC08A } from './sn74lvc08a';
import { SN74LVC2G17 } from './sn74lvc2g17';
import { LMK1C1104 } from './lmk1c1104';
import { SN74LVC1G175 } from './sn74lvc1g175';
import { TLV803E } from './tlv803e';
import { G6K } from './g6k';
import { BAT54S } from './bat54s';
import { MMBT3904 } from './mmbt3904';
import { OSCILLATOR } from './oscillator';
import { fineResistor, largeResistor, resistor } from './resistors';
import { CAPACITORS } from './ceramic';
import { LARGE_CAPACITOR } from './large-capacitor';
import { DIODE } from './diode';
import { GREEN_LED } from './led';
import { SCHOTTKY, SURGE_DIODE_6V, SURGE_DIODE_6V5 } from './sma-diodes';
import { INDUCTOR } from './inductor';
import { FERRITE } from './ferrite';
import { plug } from './plug';
import { TEST_POINT } from './test-point';

export const CHIPS = [
  PCM5242,
  PCM1865,
  OPA1679,
  OPA1677,
  TMUX6234,
  TMUX6219,
  TPS7A2033,
  TPS259474,
  TPS65130,
  TPS7A39,
  SN74CBTLV3245A,
  SN74LVC08A,
  SN74LVC2G17,
  LMK1C1104,
  SN74LVC1G175,
  TLV803E,
  G6K,
  BAT54S,
  MMBT3904,
  OSCILLATOR,
] as const;

/** One of each kind. */
export const PARTS: readonly Part[] = [
  ...CHIPS,
  resistor(10_000),
  fineResistor(10_000),
  largeResistor(200),
  ...Object.values(CAPACITORS),
  DIODE,
  GREEN_LED,
  LARGE_CAPACITOR,
  SURGE_DIODE_6V,
  SURGE_DIODE_6V5,
  SCHOTTKY,
  INDUCTOR,
  FERRITE,
  plug(['A', 'B', 'C']),
  plug(Array.from({ length: 12 }, (_, i) => `P${String(i + 1)}`)),
  TEST_POINT,
];
