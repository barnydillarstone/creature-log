// Shared helpers for the creature log. Data lives in data/creatures.json.
const CL = (() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tbc = (v) => (v === null || v === undefined || v === '' ? 'TBC' : v);

  async function load() {
    const res = await fetch('data/creatures.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('Could not load creature data');
    return res.json();
  }

  // Outside links built from the scientific name. Missing name = no link.
  function links(c) {
    const sci = c.scientific_name;
    const q = sci ? encodeURIComponent(sci) : null;
    return {
      youtube: c.episode && c.episode.url ? c.episode.url : null,
      inatObs: c.inat_observation || null,
      inatSpecies: q ? `https://www.inaturalist.org/taxa/search?q=${q}` : null,
      iucn: q ? `https://www.iucnredlist.org/search?query=${q}&searchType=species` : null,
      gbif: q ? `https://www.gbif.org/species/search?q=${q}` : null,
      fishbase: sci ? `https://www.fishbase.se/summary/${sci.trim().replace(/\s+/g, '-')}.html` : null
    };
  }

  function linkRow(url, label, cls = '', icon = '↗') {
    if (!url) return `<span>${esc(label)} <small>soon</small></span>`;
    return `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)} <span aria-hidden="true">${icon}</span></a>`;
  }

  function front(c) {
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

  return { esc, tbc, load, links, linkRow, front };
})();
