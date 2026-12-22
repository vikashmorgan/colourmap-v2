# Brain

**Status:** v1 built 2026-12-19. Page at `/brain`, table `brain_items`, import from a file.

> "This whole app is about clarity. The whole like second brain for you, second brain for a
> company, second brain for a city." — Victor, 2026-12-19
>
> "The way the information was organized was very confusing. The categories... the one question is
> integration and unity." — of the G tree, same day

## What it is

One place for everything Victor is working on, in his own design, instead of many separate
artifacts and a memory he cannot see. It is organised by one movement, from fragments to unity:
four rings of a mandala, from the centre out.

| Ring | Holds |
| --- | --- |
| **Me** | how you are, what you learn, make and play |
| **Us** | the people you build with (team, a company brain) |
| **City** | where we act together (Sky Maps, Milan) |
| **World** | the mission and the horizon (TEDx, art, far ideas) |

Inside a ring: a few **clusters** (a project or a theme). Inside a cluster: **cards** of five
kinds — idea, decision, step, link, note. There are no life compartments (Art / Admin / Energy):
everything sits somewhere on the one path from Me outward.

## The page

- **Top:** the title, "From fragments to unity", and **one line of next steps**: open steps in
  their order across every cluster. The first reads **Now**; three show, the rest behind one tap.
- **Left (visual):** the mandala, drawn in the G tree's gold star dust. Each ring is a band of
  stars turning very slowly (outer slowest, about seven minutes a turn), each cluster a ball of
  stars on its ring with its name in glowing serif. Ring names in spaced mono.
- **Right (organised):** the four rings as boxes, each with its clusters as pills and a count.
- **Opening a cluster** (its name on the mandala, or its pill): every star leaves its ring and
  gathers into one circle round that cluster, as the G menu's tree opens into the wheel. The right
  side becomes that cluster's cards: steps first, then decisions, then the rest. A step can be
  ticked done (it then leaves the next-steps line). A link opens in a new tab. **All rings** or
  Esc closes it and the stars flow back.
- **Phone:** one column. The mandala keeps its stars and drops the names, which would overlap;
  the ring boxes below do the naming. Opening a cluster scrolls to its cards.
- **Empty:** "Your brain is empty" and one action, **Bring in a brain file** (JSON). A refused
  file says why.
- **Reduced motion:** the mandala is drawn once and stays still.

## Data

`brain_items` (migration `0031_brain.sql`), one row per card, owned by `auth.uid()` with RLS:
`ring`, `cluster`, `kind`, `title`, `body`, `url` (http/https only), `position` (steps only, order
on the next-steps line), `done`.

- `GET /api/brain` — the caller's items, oldest first (clusters keep the order they were born in).
- `POST /api/brain` — import `{ items: [...] }` or a bare list. Items without a ring, cluster or
  title are skipped and counted: `{ added, skipped }`. At most 1000 at once.
- `PATCH /api/brain/:id` — `{ done: boolean }`.

The content is personal, so it lives only in Victor's database, never in this repository.

## Next

1. A Claude connector (MCP endpoint) so decisions made with Claude land in the Brain directly.
2. Chat with Claude inside the page.
3. Spaces: the same Brain shared by a team (a company brain), then by a city (Sky Maps).
