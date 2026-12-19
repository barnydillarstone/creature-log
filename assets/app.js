(async () => {
  const $ = (id) => document.getElementById(id);
  const state = { tab: 'found', q: '', fam: 'all', rar: 'all', place: null, flipped: new Set() };
  let data;
  try { data = await CL.load(); } catch (e) { $('grid').innerHTML = '<div class="empty">Could not load the creature log. Try refreshing.</div>'; return; }
  const sites = data.sites || {};
  const all = data.creatures || [];
  const pool = () => all.filter((c) => c.status === state.tab);
  const siteOf = (c) => (c.sighting && c.sighting.site ? sites[c.sighting.site] : null);

  // Tabs
  const hitCount = all.filter((c) => c.status === 'hitlist').length;
  $('tab-found').textContent = `Found · ${all.filter((c) => c.status === 'found').length}`;
  if (hitCount) { $('tab-hit').hidden = false; $('tab-hit').textContent = `Hitlist · ${hitCount}`; }
  const setTab = (t) => {
    state.tab = t; state.flipped.clear();
    $('tab-found').setAttribute('aria-selected', t === 'found');
    $('tab-hit').setAttribute('aria-selected', t === 'hitlist');
    fillFamilies(); render();
  };
  $('tab-found').onclick = () => setTab('found');
  $('tab-hit').onclick = () => setTab('hitlist');

  // Filters
  function fillFamilies() {
    const fams = [...new Set(pool().map((c) => c.family).filter(Boolean))].sort();
    if (!fams.includes(state.fam)) state.fam = 'all';
    $('fam').innerHTML = '<option value="all">All families</option>' + fams.map((f) => `<option${f === state.fam ? ' selected' : ''}>${CL.esc(f)}</option>`).join('');
  }
  $('q').oninput = (e) => { state.q = e.target.value; render(); };
  $('fam').onchange = (e) => { state.fam = e.target.value; render(); };
  $('rar').onchange = (e) => { state.rar = e.target.value; render(); };
  $('reset').onclick = () => { state.q = ''; state.fam = 'all'; state.rar = 'all'; state.place = null; $('q').value = ''; $('rar').value = 'all'; fillFamilies(); render(); };

  function shown() {
    const q = state.q.trim().toLowerCase();
    const lo = state.rar === 'all' ? null : Number(state.rar);
    const hi = lo === null ? null : (lo === 0 ? 25 : lo + 24);
    return pool().filter((c) =>
      (!q || c.name.toLowerCase().includes(q) || (c.scientific_name || '').toLowerCase().includes(q)) &&
      (state.fam === 'all' || c.family === state.fam) &&
      (!state.place || (c.sighting && c.sighting.site === state.place)) &&
      (lo === null || (typeof c.rarity === 'number' && c.rarity >= lo && c.rarity <= hi)));
  }

  // Cards
  function card(c) {
    const L = CL.links(c);
    const site = siteOf(c);
    const found = c.status === 'found';
    const flipped = state.flipped.has(c.id);
    return `<div class="slot${flipped ? ' flipped' : ''}">
      <div class="flip"><div class="inner">
        <div class="face" aria-hidden="${flipped}">${CL.front(c)}</div>
        <div class="face back" aria-hidden="${!flipped}">
          <div><div class="nm">${CL.esc(c.name)}</div><div class="sci">${CL.esc(c.scientific_name || 'Species TBC')}</div></div>
          <dl class="kv">
            <dt>Family</dt><dd>${CL.esc(CL.tbc(c.family))}</dd>
            <dt>Rarity</dt><dd>${typeof c.rarity === 'number' ? c.rarity + ' / 100' : 'TBC'}</dd>
            <dt>Site</dt><dd>${CL.esc(site ? site.name : 'TBC')}</dd>
            <dt>${found ? 'Seen in' : 'Status'}</dt><dd>${CL.esc(found ? (c.episode ? c.episode.title : 'TBC') : 'Not found yet')}</dd>
          </dl>
          <div class="links">
            ${found ? CL.linkRow(L.youtube, 'Watch the moment', 'red', '▶') : ''}
            ${CL.linkRow(L.iucn, 'IUCN Red List')}
            ${found && L.inatObs ? CL.linkRow(L.inatObs, 'Our iNaturalist record') : CL.linkRow(L.inatSpecies, 'Species on iNaturalist')}
          </div>
        </div>
      </div></div>
      <div class="row">
        <button class="btn" data-flip="${CL.esc(c.id)}">${flipped ? 'Flip back' : 'Flip'}</button>
        ${found ? `<a class="btn primary" href="creature.html?id=${encodeURIComponent(c.id)}">Open page</a>` : ''}
      </div>
    </div>`;
  }

  function render() {
    const list = shown();
    const placeName = state.place && sites[state.place] ? sites[state.place].name : null;
    $('count').textContent = `${list.length} of ${pool().length} ${state.tab === 'found' ? 'found' : 'still to find'}${placeName ? ' · ' + placeName : ''}`;
    $('grid').innerHTML = list.length ? list.map(card).join('') : '<div class="empty">No creatures match. Try clearing a filter.</div>';
    $('clearplace').hidden = !state.place;
    drawPins();
  }
  $('grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-flip]');
    if (!b) return;
    const id = b.dataset.flip;
    state.flipped.has(id) ? state.flipped.delete(id) : state.flipped.add(id);
    render();
    const again = document.querySelector(`[data-flip="${CSS.escape(id)}"]`);
    if (again) again.focus();
  });

  // Map
  const hasMap = typeof L !== 'undefined';
  if (!hasMap) document.getElementById('mapbox').hidden = true;
  const map = hasMap ? L.map('map', { worldCopyJump: true, zoomControl: true }).setView([10, 60], 2) : null;
  if (hasMap) L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
  const layer = hasMap ? L.layerGroup().addTo(map) : null;
  function drawPins() {
    if (!hasMap) return;
    layer.clearLayers();
    const counts = {};
    pool().forEach((c) => { if (c.sighting && c.sighting.site) counts[c.sighting.site] = (counts[c.sighting.site] || 0) + 1; });
    const ids = Object.keys(counts).filter((id) => sites[id] && typeof sites[id].lat === 'number');
    ids.forEach((id) => {
      const s = sites[id];
      const icon = L.divIcon({ className: '', html: `<span class="pin${state.place === id ? ' on' : ''}">${CL.esc(s.name)} · ${counts[id]}</span>`, iconSize: null });
      L.marker([s.lat, s.lng], { icon, title: `Show creatures at ${s.name}`, keyboard: true })
        .on('click', () => { state.place = state.place === id ? null : id; render(); })
        .addTo(layer);
    });
    $('mapnote').textContent = ids.length ? 'Click a pin to filter the cards' : 'Sites are added as episodes come out';
  }
  $('clearplace').onclick = () => { state.place = null; render(); };
  $('fullbtn').onclick = () => {
    const full = $('mapbox').classList.toggle('full');
    $('fullbtn').textContent = full ? 'Show cards' : 'Full screen map';
    $('fullbtn').setAttribute('aria-pressed', full);
    document.body.style.overflow = full ? 'hidden' : '';
    setTimeout(() => map.invalidateSize(), 50);
    if (full) $('mapq').focus();
  };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('mapbox').classList.contains('full')) $('fullbtn').click(); });
  $('mapq').oninput = (e) => {
    const q = e.target.value.trim().toLowerCase();
    const hits = q ? Object.entries(sites).filter(([, s]) => s.name.toLowerCase().includes(q) || (s.region || '').toLowerCase().includes(q)) : [];
    $('mapresults').innerHTML = hits.map(([id, s]) => `<li><button class="btn" data-site="${CL.esc(id)}" style="width:100%;justify-content:flex-start">${CL.esc(s.name)}</button></li>`).join('') ||
      (q ? '<li class="map-note" style="position:static">No sites match</li>' : '');
  };
  $('mapresults').addEventListener('click', (e) => {
    const b = e.target.closest('[data-site]');
    if (!b) return;
    const s = sites[b.dataset.site];
    state.place = b.dataset.site;
    map.flyTo([s.lat, s.lng], 9);
    render();
  });

  fillFamilies();
  render();
})();
