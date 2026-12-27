import { expect, test } from 'vitest';
import * as limits from './limits';
import { headroom } from './power';

const { LINE_IN, dBu } = limits;

test('XLR gives +14 dBu or more to a mixer', () => {
  expect(dBu(limits.outputVrms(2, 10_000))).toBeGreaterThan(14);
});

test('a cable to RCA that grounds one contact gives about 2 V and clips nothing', () => {
  expect(limits.outputVrms(1, 10_000)).toBeCloseTo(2.05, 2);
  expect(limits.groundedPeakAmp).toBeLessThan(limits.SINK_LIMIT_AMP);
  expect(headroom(limits.groundedPeakAmp)).toBeGreaterThan(1);
});

test('48 V from a mixer leaves room for the sound, and stays below what the clamp diodes take', () => {
  expect(headroom(limits.phantomAmp)).toBeGreaterThan(1);
  expect(limits.surgeAmp).toBeLessThan(0.6);
});

test('the filter of the outputs leaves the sound alone', () => {
  expect(limits.filterLoss(20_000)).toBeLessThan(0.3);
  expect(limits.filterLoss(400_000)).toBeGreaterThan(20);
});

test('the converters drive what their data sheet asks for, and it costs less than 1 dB of quiet', () => {
  expect(limits.FILTER.series).toBeGreaterThanOrEqual(limits.DAC_LOAD_OHM);
  expect(limits.addedHiss(limits.FILTER.feedback)).toBeLessThan(1);
});
test('the small capacitors at the inputs and for the headphones leave the sound alone', () => {
  expect(Math.max(...Object.values(limits.inputLoss), limits.headphoneLoss)).toBeLessThan(0.25);
});

test('Line in takes +24 dBu, and a quiet source is still far above the noise', () => {
  expect(dBu(limits.lineMaxVrms(LINE_IN.loud))).toBeGreaterThan(24);
  expect(dBu(limits.lineMaxVrms(LINE_IN.normal))).toBeGreaterThan(14);
  expect(limits.lineAboveNoise(LINE_IN.normal, 0.316)).toBeGreaterThan(80);
  expect(limits.lineInOhm).toBeGreaterThan(7_000);
  expect(limits.clampAmp).toBeLessThan(limits.ADC_CLAMP_AMP);
});

test('a guitar sees a million ohm, and the loudest one is not cut', () => {
  // Nr 14 of the document: +10 dBu, and less than 0.2 dB lost from 10 000 ohm.
  expect(dBu(limits.instrumentMaxVrms)).toBeGreaterThan(10);
  expect(limits.instrumentLoss).toBeLessThan(0.2);
  // A quiet guitar of 0.1 V.
  expect(20 * Math.log10(0.1 / limits.instrumentHiss)).toBeGreaterThan(75);
});
test('what a module sends stays as quiet as the converter, and hum of its ground stays out', () => {
  expect(limits.receiverAdds).toBeLessThan(1);
  expect(limits.humRejection).toBeGreaterThan(50);
});

test('each part takes 48 V from a mixer and +24 dBu into Line in, with half of its limit to spare', () => {
  const { PHANTOM, LOUD_INPUT } = limits;
  // RC1206: 0.25 W. RC0603: 0.1 W. BAT54S: 0.6 A for a moment and 0.2 A for ever, page 1.
  expect(PHANTOM.outerWatt).toBeLessThan(0.25 / 2);
  expect(PHANTOM.innerWatt).toBeLessThan(0.1 / 2);
  expect(PHANTOM.diodeAmp).toBeLessThan(0.6 / 2);
  expect(limits.phantomAmp).toBeLessThan(0.2 / 2);
  expect(LOUD_INPUT.seriesWatt).toBeLessThan(0.1 / 2);
  expect(LOUD_INPUT.shuntWatt).toBeLessThan(0.1 / 2);
  expect(LOUD_INPUT.pinVrms).toBeLessThan(limits.ADC_PIN_VRMS);
});
