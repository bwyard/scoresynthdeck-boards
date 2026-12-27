import { around, type Part } from '../kit/part';
import { SOT23_5 } from './shapes';

/** One amplifier, the same as in the OPA1679. SBOS855E page 3. */
export const OPA1677: Part = {
  number: 'OPA1677DBVR',
  sheet: 'https://www.ti.com/lit/ds/symlink/opa1677.pdf',
  pins: ['OUT', 'VMINUS', 'IN_P', 'IN_N', 'VPLUS'],
  pads: SOT23_5,
  room: around(2.05, 1.7),
  kicad: 'Package_TO_SOT_SMD/SOT-23-5',
  kinds: { input: ['IN_P', 'IN_N'], output: ['OUT'], power_in: ['VPLUS', 'VMINUS'] },
  height: 1.45,
};
