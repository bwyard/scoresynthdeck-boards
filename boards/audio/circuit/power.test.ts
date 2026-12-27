import { expect, test } from 'vitest';
import * as power from './power';

const { MARGINS, spareAmp, spareVolt } = power;

test.each(Object.entries(MARGINS))(
  '%s has 20 %% more current and 0.2 V more than it needs',
  (_, m) => {
    expect(spareAmp(m)).toBeGreaterThan(0.2);
    expect(spareVolt(m)).toBeGreaterThan(0.2);
  },
);

test('a relay closes on the worst day, at 70 °C', () => {
  expect(spareVolt(MARGINS.Relays ?? { asked: 1, given: 0, volt: 0, needed: 1 })).toBeGreaterThan(
    0.5,
  );
});

test('4.75 V at the plug is let in, and 5.25 V is not cut off', () => {
  // Nothing takes current yet when it decides that.
  expect(power.CUT.startsBelow).toBeLessThan(power.PLUG.least - 0.05);
  expect(power.CUT.stopsBelow[1]).toBeLessThan(power.atSwitch - 0.2);
  expect(power.CUT.stopsAbove[0]).toBeGreaterThan(power.PLUG.most);
  // The power counts as good before everything is on, and goes on counting while it is.
  expect(power.CUT.thereFrom).toBeLessThan(power.BOARD.volt);
  expect(power.CUT.goneBelow[1]).toBeLessThan(power.BOARD.volt - 0.2);
});

test('the switching supply never gets more than it is recommended for', () => {
  expect(power.CUT.stopsAbove[1]).toBeLessThan(power.SWITCHER_VOLT);
});

test('a surge diode passes nothing while its supply is as high as it can be', () => {
  // SMAJ6.0A and SMAJ6.5A, Vishay 88390 page 2.
  expect(power.CUT.stopsAbove[1]).toBeLessThan(6);
  expect(Math.max(power.rail.plus[1], power.rail.minus[1])).toBeLessThan(6.5);
  // The amplifiers take 36 V between their two supplies.
  expect(power.rail.plus[1] + power.rail.minus[1]).toBeLessThan(36);
});

test('no chip is hotter inside than 125 °C, with 10 to spare', () => {
  expect(Object.entries(power.INSIDE).filter(([, celsius]) => celsius > 115)).toEqual([]);
});

test('what is left of each capacitor under voltage is still enough', () => {
  const { FARAD } = power;
  expect(FARAD.raw).toBeGreaterThan(12 * 1.2);
  expect(FARAD.rail).toBeGreaterThan(2.2 * 1.2);
  expect(FARAD.threeVolt).toBeGreaterThan(0.47 * 1.2);
});

test('the usual power is between 1.5 and 2.1 W, half of the worst day', () => {
  expect(power.USUAL.without).toBeGreaterThan(1.5);
  expect(power.USUAL.withModules).toBeLessThan(2.1);
  expect(power.BOARD.watt).toBeLessThan(4);
});

test('the 5 V come up slowly, so that the deck does not see a short circuit', () => {
  expect(power.INRUSH).toBeLessThan(0.2);
});

test('with C1006 fitted the board still starts: the deck gives enough, and U10 stays cool', () => {
  const { STARTS, DECK, CURRENT_LIMIT } = power;
  expect(STARTS.without.all).toBeLessThan(CURRENT_LIMIT[0] / 2);
  // All of it comes just up to the lowest limit of U10. Above it U10 would hold the current there, and not cut off: page 33.
  expect(STARTS.fitted.capacitors).toBeLessThan(CURRENT_LIMIT[0] * 0.8);
  expect(STARTS.fitted.all).toBeLessThan(DECK.amp * 0.8);
  // Figure 6-36: more than a second at 3 W, and it needs 14 to 70 ms.
  expect(STARTS.fitted.watt).toBeLessThan(3);
});

test('nothing of the switching supply is left at the sockets that anybody could measure', () => {
  // The loudest is 4.2 V, and nr 20 of the document wants the noise 100 dB below that.
  const all = Math.hypot(...power.noise.map(({ volt }) => volt));
  expect(all).toBeLessThan((4.2 / 10 ** (100 / 20)) * 1);
  expect(power.noise.every(({ hertz }) => hertz > 1e6)).toBe(true);
});
