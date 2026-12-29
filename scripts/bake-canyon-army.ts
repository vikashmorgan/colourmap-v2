/** Writes public/models/canyon-army.bin: the robot soldiers who march before the Canyon Race. */
import { writeFileSync } from 'node:fs';
import { bakeArmy } from '@/components/canyon/army-bake';
import { ARMY_FILE } from '@/components/canyon/army-pack';
import { readFolk } from '@/components/canyon/folk-pack';

const buf = bakeArmy();
writeFileSync(`public${ARMY_FILE}`, new Uint8Array(buf));
for (const [key, s] of readFolk(buf)) console.log(key, s.move.length, s.index.length / 3);
console.log(`public${ARMY_FILE}: ${Math.round(buf.byteLength / 1000)} kB`);
