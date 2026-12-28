/** Writes public/models/canyon-folk.bin: the people along the Canyon Race, out of the robot pack. */
import { writeFileSync } from 'node:fs';
import { bakeFolk } from '@/components/canyon/folk-bake';
import { FOLK_FILE } from '@/components/canyon/folk-pack';

const buf = bakeFolk();
writeFileSync(`public${FOLK_FILE}`, new Uint8Array(buf));
console.log(`public${FOLK_FILE}: ${Math.round(buf.byteLength / 1000)} kB`);
