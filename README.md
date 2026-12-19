# BlackFish creature log

A static website listing every creature BlackFish has found on camera, plus a hitlist of species still to find. Live at https://barnydillarstone.github.io/creature-log/

No server, database or build step. GitHub Pages serves the files as they are.

## Adding or changing a creature

Everything comes from `data/creatures.json`.

- `status`: `found` or `hitlist`.
- `scientific_name`: leave `null` until the ID is confirmed. IUCN, iNaturalist, FishBase and GBIF links are built from it, so they appear once it is set.
- `card`: path to the rendered card PNG in `cards/` (made with `tools/graphics/creature_card.py` in blackfish-edit-system). `null` shows a placeholder card.
- `rarity`: a number from 0 to 100, or `null` (shows TBC). Current scores are provisional estimates; the plan is 100 - 15 x log10(GBIF records) once the counts are pulled.
- `sighting.site`: an id from `sites`. Each site needs `name`, `region`, `lat` and `lng`. Pins only appear for sites with coordinates.
- `episode.url`: a YouTube link. Add `&t=123` (seconds) to start at the moment; the creature page embeds it from that point.
- `inat_observation`: link to our own iNaturalist observation.
- `sources`: where the description and facts come from. Write descriptions in our own words.

Anything unconfirmed stays `null` and shows as TBC. Never guess.

## Cards

`tools/cards/specs.json` holds each card's text, sprite, rarity and move scores; `tools/cards/extra_sprites.py` has placeholder sprites. Render with:

    PYTHONPATH=../blackfish-edit-system/tools/graphics BLACKFISH_FONTS=path/to/fonts python tools/cards/render_cards.py

The card shows a short name if the full one does not fit (e.g. LONGNOSE SPURDOG); the site uses the full name.

## Files

- `index.html`, `assets/app.js`: search, filters, map, flip cards.
- `creature.html`, `assets/creature.js`: one page per creature (`creature.html?id=...`).
- `assets/common.js`, `assets/style.css`: shared code and styles.

Map tiles: OpenStreetMap, via Leaflet.
