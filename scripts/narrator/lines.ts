/** Prints every line the narrator speaks, with the name of its file: `bun scripts/narrator/lines.ts`. */
import { NARRATED, takeName } from '../../lib/art/narrator';

console.log(JSON.stringify(NARRATED.map((text) => ({ text, name: takeName(text) }))));
