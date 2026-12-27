/**
 * The sums of this board. Regulator: 3.3 V, 40 mV less or 30 mV more, SBVS338H page 6. Light: at most 2.4 V at 20 mA, page 2
 * of its sheet, and it gives no lowest value, so 1.6 V is our guess. The resistor is 1 % off at most.
 */
const OHM = 680;
export const LIGHT_AMP = {
  least: (3.26 - 2.4) / (OHM * 1.01),
  most: (3.33 - 1.6) / (OHM * 0.99),
};
/** With 5.25 V at the plug. */
export const REGULATOR_WATT = (5.25 - 3.26) * LIGHT_AMP.most;
