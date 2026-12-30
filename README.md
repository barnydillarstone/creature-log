# BlackFish creature log

A static website listing every creature BlackFish has found on camera, plus a hitlist of species still to find. Live at https://barnydillarstone.github.io/creature-log/

No server, database or build step. GitHub Pages serves the files as they are.

## Adding or changing a creature

Everything comes from `data/creatures.json`.

- `status`: `found` or `hitlist`.
- `scientific_name`: leave `null` until the ID is confirmed. IUCN, iNaturalist, FishBase and GBIF links are built from it, so they appear once it is set.
- `card`: path to the rendered card PNG in `cards/` (made with `tools/graphics/creature_card.py` in blackfish-edit-system). `null` shows a placeholder card.
- `rarity`: a number from 0 to 100, or `null` (shows TBC). See "Rarity" below.
- `gbif`: the two GBIF counts behind the score (`live` and `all`) and the date they were checked.
- `sighting.site`: an id from `sites`. Each site needs `name`, `region`, `lat` and `lng`. Pins only appear for sites with coordinates. This repo is public, so never put exact drop spots in it: round to 0.1 degrees and set `approx_km`, which draws a dashed circle for the rough area. The current five are spread across the strait north of Nusa Penida, between Bali and Lombok, where Barny says they were all filmed; which pin is which creature is arbitrary.
- `episode.url`: a YouTube link. Add `&t=123` (seconds) to start at the moment; the creature page embeds it from that point.
- `inat_observation`: link to our own iNaturalist observation.
- `sources`: where the description and facts come from. Write descriptions in our own words.

Anything unconfirmed stays `null` and shows as TBC. Never guess.

## Rarity

Locked 30 December 2026. Work it out with `python tools/cards/rarity.py <live> <all>`.

- `part(n) = 100 - 18 x log10(n + 1)`, never below 0.
- `score = 3/4 x part(live) + 1/4 x part(all)`, rounded.
- `live`: GBIF human observations with a photo or video, leaving out our own: `https://api.gbif.org/v1/occurrence/search?taxonKey=<gbif id>&basisOfRecord=HUMAN_OBSERVATION&mediaType=StillImage&mediaType=MovingImage&limit=0`
- `all`: every GBIF record: `https://api.gbif.org/v1/occurrence/search?taxonKey=<gbif id>&limit=0`
- 100 is only for a species new to science, once a scientist confirms it is undescribed. Known species stop at 99.
- Bands: 0-25 Common, 26-50 Uncommon, 51-75 Rare, 76-100 Very rare.
- Known limits: some photos show dead animals, and cookiecutter photos include bite marks.
- For comparison: whitetip reef shark 30 (4,903 live, 34,305 all), small-spotted catshark 23 (7,319 live, 544,685 all).

## Cards

`tools/cards/specs.json` holds each card's text, sprite, rarity and move scores; `tools/cards/sprites/` has one PNG sprite per creature. Render with:

    PYTHONPATH=../blackfish-edit-system/tools/graphics BLACKFISH_FONTS=path/to/fonts python tools/cards/render_cards.py

The card shows a short name if the full one does not fit (e.g. LONGNOSE SPURDOG); the site uses the full name.

### Card levels

A card's level is how many different videos the diver has found that creature in: 1 = normal, 2 = gold, 3 or more = shiny. Every video a creature appears in has its own code: shown on the card reveal the first time, hidden small on screen after that. Codes work in any order. Gold adds 20% of the rarity score and shiny another 50% (92 becomes 110, then 156). `render_cards.py` makes `cards/gold/` and `cards/shiny/`, each with an animated `.webp` and a still `.png`.

## Files

- `index.html`, `assets/app.js`: the creature log. Score and code entry when signed in, sign-up when not, then map, filters and flip cards.
- `account.html`, `assets/account.js`: sign out and delete account. `log.html` only redirects old links.
- The old version with a separate My log page is commit `3ef5d62`. To bring it back: `git checkout 3ef5d62 -- '*.html' assets`, delete `account.html` and `assets/account.js`, then commit.
- `creature.html`, `assets/creature.js`: one page per creature (`creature.html?id=...`).
- `assets/common.js`, `assets/style.css`: shared code and styles.

Map tiles: OpenStreetMap, via Leaflet.
