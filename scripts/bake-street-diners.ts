/** Writes public/models/street-diners.bin: the aliens who cook and eat on the neon street. */
import { writeFileSync } from 'node:fs';
import { readFolk } from '@/components/canyon/folk-pack';
import { bakeDiners } from '@/components/neon/diner-bake';
import { DINERS_FILE } from '@/components/neon/diners';

const buf = bakeDiners();
writeFileSync(`public${DINERS_FILE}`, new Uint8Array(buf));
for (const [key, s] of readFolk(buf)) console.log(key, s.move.length, s.index.length / 3);
console.log(`public${DINERS_FILE}: ${Math.round(buf.byteLength / 1000)} kB`);
