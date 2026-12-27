import { around, type Part, twoRows } from '../kit/part';

export const PCM1865: Part = {
  number: 'PCM1865DBTR',
  sheet: 'https://www.ti.com/lit/ds/symlink/pcm1865.pdf',
  // prettier-ignore
  pins: [
    'VINL2_VIN1M', 'VINR2_VIN2M', 'VINL1_VIN1P', 'VINR1_VIN2P', 'MICBIAS', 'VREF', 'AGND', 'AVDD',
    'XO', 'XI', 'LDO', 'DGND', 'DVDD', 'IOVDD', 'SCKI', 'LRCK', 'BCK', 'DOUT', 'GPIO3', 'GPIO2',
    'GPIO1', 'GPIO0', 'SDA', 'SCL', 'AD', 'MD0', 'VINL4_VIN4M', 'VINR4_VIN3M', 'VINL3_VIN4P', 'VINR3_VIN3P',
  ],
  pads: twoRows({ count: 30, pitch: 0.5, x: 2.9, width: 1.5, height: 0.3 }),
  room: around(3.85, 4.15),
  kicad: 'Package_SO/TSSOP-30_4.4x7.8mm_P0.5mm',
  kinds: {
    input: ['SCKI', 'SCL', 'AD', 'MD0', 'XI'],
    bidirectional: ['SDA', 'BCK', 'LRCK', 'GPIO0', 'GPIO1', 'GPIO2', 'GPIO3'],
    output: ['DOUT', 'MICBIAS', 'XO'],
    power_in: ['AVDD', 'DVDD', 'IOVDD', 'AGND', 'DGND'],
  },
  height: 1.2,
};
