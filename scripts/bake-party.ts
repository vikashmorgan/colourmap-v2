/** Writes public/models/party: the robots who celebrate at the end of a race on Mars. With names after
 * it, only those: `bun scripts/bake-party.ts marshal`. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { PARTY_CAST, PARTY_CELLS, PARTY_FILES } from '@/components/space/party-cast';
import { packParty, partyFile, shapeOf } from '@/components/space/party-shape';

mkdirSync('public/models/party', { recursive: true });
const only = process.argv.slice(2);
let all = 0;
for (const { name, detail } of PARTY_FILES) {
  if (only.length && !only.includes(name)) continue;
  const shape = shapeOf(PARTY_CAST[name](), detail, PARTY_CELLS[name]);
  const buf = packParty(shape);
  writeFileSync(`public${partyFile(name, detail)}`, new Uint8Array(buf));
  all += buf.byteLength;
  const faces = (shape.geometry.index?.count ?? 0) / 3;
  console.log(partyFile(name, detail), faces, `${Math.round(buf.byteLength / 1000)} kB`);
}
console.log(`${Math.round(all / 1000)} kB in all`);
