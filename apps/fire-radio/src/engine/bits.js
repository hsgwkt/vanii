export const POPCOUNT = new Uint8Array(32);
export const LOWEST_BIT = new Int8Array(32).fill(-1);

for (let m = 1; m < 32; m++) {
  POPCOUNT[m] = POPCOUNT[m >> 1] + (m & 1);
  for (let d = 0; d < 5; d++) {
    if ((m & (1 << d)) !== 0) {
      LOWEST_BIT[m] = d;
      break;
    }
  }
}
