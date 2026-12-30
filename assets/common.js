// Shared helpers for the creature log. Data lives in data/creatures.json.
const CL = (() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tbc = (v) => (v === null || v === undefined || v === '' ? 'TBC' : v);

  async function load() {
    const res = await fetch('data/creatures.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('Could not load creature data');
    return res.json();
  }

  // Outside links go straight to each site's species page, using the ids stored in creatures.json
  // ("ids": {"inat_taxon", "gbif", "iucn": "taxonId/assessmentId"}). No id = no link yet.
  function links(c) {
    const sci = c.scientific_name;
    const ids = c.ids || {};
    return {
      youtube: c.episode && c.episode.url ? c.episode.url : null,
      inatObs: c.inat_observation || null,
      inatSpecies: ids.inat_taxon ? `https://www.inaturalist.org/taxa/${ids.inat_taxon}` : null,
      iucn: ids.iucn ? `https://www.iucnredlist.org/species/${ids.iucn}` : null,
      gbif: ids.gbif ? `https://www.gbif.org/species/${ids.gbif}` : null,
      fishbase: sci ? `https://www.fishbase.se/summary/${sci.trim().replace(/\s+/g, '-')}.html` : null
    };
  }

  function linkRow(url, label, cls = '', icon = '↗', sub = '') {
    if (!url) return `<span>${esc(label)} <small>soon</small></span>`;
    return `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener"><span>${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ''}</span> <span aria-hidden="true">${icon}</span></a>`;
  }

  // A card the visitor hasn't collected yet: same frame, nothing given away.
  function locked(c) {
    return `<div class="blank">
      <div class="tabsrow"><div class="log">CREATURE LOG</div><div class="rar"><span>RARITY</span><span>??</span></div></div>
      <div class="nm">???</div>
      <div class="sci">Not collected yet</div>
      <div class="sprite">?</div>
      <div class="desc">Find the code in ${esc(c.episode && c.episode.url ? c.episode.title : 'the next video')} and enter it in your log to unlock this card.</div>
      <div class="foot">BLACKFISH</div>
    </div>`;
  }

  // Which cards this visitor has collected (empty if not signed in or offline).
  async function collected() {
    if (typeof LogAPI === 'undefined') return { owned: new Set(), sightings: new Map(), signedIn: false };
    const s = LogAPI.getSession();
    if (!s || !s.token) return { owned: new Set(), sightings: new Map(), signedIn: false };
    try {
      const r = await LogAPI.myLog(s.token);
      if (r.status !== 'ok') { LogAPI.setSession(null); return { owned: new Set(), sightings: new Map(), signedIn: false }; }
      return { owned: new Set(r.cards.map((x) => x.slug)), sightings: new Map(r.cards.map((x) => [x.slug, x.sightings || 1])), signedIn: true, standing: r.standing || null, name: `${r.adj} ${r.ani}`, points: r.cards.reduce((a, x) => a + (x.points || 0), 0) };
    } catch (e) { return { owned: new Set(), sightings: new Map(), signedIn: true, offline: true }; }
  }

  // A card's level is how many different videos the diver has found that creature in.
  const level = (n) => (n >= 3 ? 'shiny' : n === 2 ? 'gold' : null);

  // Gold and shiny cards are animated (still if the visitor prefers no motion).
  function front(c, sightings = 1) {
    const lv = level(sightings);
    if (c.card && lv) {
      const f = c.card.replace('cards/', `cards/${lv}/`).replace(/\.png$/, '');
      return `<picture><source srcset="${esc(f)}.png" media="(prefers-reduced-motion: reduce)"><img src="${esc(f)}.webp" alt="${lv === 'gold' ? 'Gold' : 'Shiny'} creature log card: ${esc(c.name)}"></picture>`;
    }
    if (c.card) return `<img src="${esc(c.card)}" alt="Creature log card: ${esc(c.name)}">`;
    const hit = c.status === 'hitlist';
    return `<div class="blank">
      <div class="tabsrow"><div class="log">${hit ? 'HITLIST' : 'CREATURE LOG'}</div><div class="rar"><span>RARITY</span><span>${esc(c.rarity ?? '??')}</span></div></div>
      <div class="nm">${esc(c.name)}</div>
      <div class="sci">${esc(c.scientific_name || 'Species TBC')}</div>
      <div class="sprite">${hit ? '?' : 'CARD COMING SOON'}</div>
      <div class="desc">${esc(c.description || '')}</div>
      <div class="foot">BLACKFISH</div>
    </div>`;
  }

  return { esc, tbc, load, links, linkRow, front, level, locked, collected };
})();
