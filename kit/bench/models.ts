/** Folder of the makers' models. They stay out of this repo. `tools.ts` looks whether they are there. */
export const FOLDER = (process.env.SPICE_MODELS ?? '').replaceAll('\\', '/');

/**
 * What stands for each part. Two come from Texas Instruments. Their terms allow use as a help for a design, and say
 * nothing about passing them on, so only the link and the checksum are here. The others are our own, as simple as they
 * can be, from numbers of the data sheet. `checks.ts` compares each with its data sheet first.
 */
export const MAKERS = [
  {
    part: 'OPA1679 and OPA1677',
    link: 'https://www.ti.com/lit/zip/SBOMAC3',
    file: 'SBOMAC3/OPA167x.LIB',
    sha256: 'a4a2f63b714c799bd4ccbf52fa71922d2786f93fcdfcc10f0b11377194beef77',
  },
  {
    part: 'TPS7A3901',
    link: 'https://www.ti.com/lit/zip/SBVM712',
    file: 'SBVM712/TPS7A3901_TRANS.LIB',
    sha256: 'ed5f7c016a117405b6f200a459bc97d8d9f844b19b2ac72488404225b6ed6901',
  },
] as const;
const include = (i: 0 | 1) => `.include ${FOLDER}/${MAKERS[i].file}`;
export const OPA167X = `${include(0)}
.option rshunt=1e12`;
export const TPS7A39 = include(1);

/** Our own. Each number is typical, from the page that is named. */
export const OWN = `
* The OPA1679 again, for when its supplies go away: TI's own model stops there. SBOS855E page 8: 114 dB, 16 MHz, 9 V in each
* us, 2 mA. Page 12: figure 6-21, current at a low supply; 6-22 and 6-23, 80 ohm in the way of its current, 50 and 38 mA.
.subckt OPASIMPLE p n vcc vee out
BS alive 0 V = min(max((V(vcc) - V(vee) - 2) / 2, 0), 1)
BG 0 x I = V(alive) * 0.9m * tanh(10m * (V(p) - V(n)) / 0.9m)
CX x mid 100p
RX x mid 50meg
BM mid 0 V = (V(vcc) + V(vee)) / 2
BC x 0 I = V(x) > V(vcc) ? (V(x) - V(vcc)) / 100 : (V(x) < V(vee) ? (V(x) - V(vee)) / 100 : 0)
BO want 0 V = min(max(V(x), V(vee)), V(vcc))
BI amp 0 V = V(alive) * min(max((V(want) - V(out)) / 80, -38m), 50m)
BP vcc out I = max(V(amp), 0)
BN out vee I = max(-V(amp), 0)
BQ vcc vee I = 2m * V(alive)
D1 out vcc D4148
D2 vee out D4148
.ends
* BAT54S, onsemi BAT54SLT1/D page 2: 0.22 V at 0.1 mA, 0.29 at 1, 0.35 at 10, 0.41 at 30, 0.52 at 100. 7.6 pF at 1 V, 30 V.
.model BAT54S D(IS=3.6e-8 N=1.08 RS=1.05 CJO=11p VJ=0.4 M=0.33 BV=30 IBV=10u TT=2n)
* 1N4148W, Diodes DS30086: at most 0.715 V at 1 mA, 0.855 at 10, 1.0 at 50, 1.25 at 150.
.model D4148 D(IS=2.6e-9 N=1.9 RS=0.9 CJO=2p BV=100 IBV=1u TT=4n)
* SS14, Vishay 88746: at most 0.5 V at 1 A, 40 V.
.model SS14 D(IS=1e-6 N=1.05 RS=0.07 CJO=110p BV=40 IBV=0.2m)
* SMAJ6.0A and SMAJ6.5A, Vishay 88390: break through at 6.67 and 7.22 V at 10 mA at least, and hold 10.3 V at 38.8 A and 11.2 V at 35.7 A.
.model SMAJ60 D(IS=1e-12 N=1.1 RS=0.09 BV=6.8 IBV=10m CJO=1.1n)
.model SMAJ65 D(IS=1e-12 N=1.1 RS=0.095 BV=7.4 IBV=10m CJO=1n)
* MMBT3904, onsemi MMBT3904/D page 4: gain 100 to 300 at 10 mA, at most 0.3 V left at 50 mA with 5 mA into the base.
.model T3904 NPN(IS=7e-15 BF=200 VAF=75 IKF=0.07 RC=2 RB=10 CJE=8p CJC=4p TF=0.4n TR=200n)
* G6K contacts, Omron page 3: at most 0.1 ohm. Open: 1000 Mohm.
.model RELAY_ON SW(VT=0.1 VH=0.05 RON=0.1 ROFF=1G)
.model RELAY_REST SW(VT=-0.05 VH=0.02 RON=0.1 ROFF=1G)
* T520B107M010ATE055, KEMET T2076 page 24: 100 uF, 55 mohm at most.
.subckt T520B107 a b
C1 a n 100u
R1 n b 0.055
.ends
* MH2029-600Y, Bourns: 60 ohm at 100 MHz, 0.02 ohm.
.subckt MH2029 a b
R1 a n 0.02
L1 n b 0.2u
R2 n b 60
.ends
`;
