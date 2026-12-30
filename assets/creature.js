(async () => {
  const page = document.getElementById('page');
  const id = new URLSearchParams(location.search).get('id');
  let data;
  try { data = await CL.load(); } catch (e) { page.innerHTML = '<div class="empty">Could not load this creature. Try refreshing.</div>'; return; }
  const c = (data.creatures || []).find((x) => x.id === id);
  if (!c) { page.innerHTML = '<div class="empty">Creature not found. <a href="./">Back to the log</a></div>'; return; }
  const e = CL.esc;
  let sightings = 1;
  if (c.status === 'found') {
    const me = await CL.collected();
    sightings = me.sightings.get(c.id);
    if (!me.owned.has(c.id)) {
      document.title = 'Locked card · BlackFish creature log';
      page.innerHTML = `<section class="hero">
        <div class="card"><div class="face">${CL.locked(c)}</div></div>
        <div class="info"><h1>Not collected yet</h1>
          <p style="margin:0;font-size:17px;line-height:1.6;max-width:560px">Find this creature's code in the video and enter it in your log to unlock its card and page.</p>
          <div><a class="btn primary" href="${me.signedIn ? './#code' : 'diver.html'}">${me.signedIn ? 'Enter a code' : 'Get a Diver Name'}</a></div>
        </div></section>`;
      return;
    }
  }
  const L = CL.links(c);
  const s = c.sighting || {};
  const site = s.site && data.sites ? data.sites[s.site] : null;
  document.title = `${c.name} · BlackFish creature log`;

  // YouTube: embed at the timestamp when the link is a YouTube one
  function embed(url) {
    try {
      const u = new URL(url);
      let vid = null;
      if (u.hostname.includes('youtu.be')) vid = u.pathname.slice(1);
      else if (u.hostname.includes('youtube.com')) vid = u.searchParams.get('v');
      if (!vid) return null;
      const t = parseInt(u.searchParams.get('t') || '0', 10) || 0;
      return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(vid)}${t ? '?start=' + t : ''}`;
    } catch { return null; }
  }
  const src = L.youtube ? embed(L.youtube) : null;
  const video = src
    ? `<div class="video"><iframe src="${e(src)}" title="${e(c.name)} in ${e(c.episode.title)}" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`
    : `<div class="video"><div><div class="label">${e(c.episode ? c.episode.title : 'Episode')}</div><p class="muted" style="margin:8px 0 0">The video goes here once the episode is out.</p></div></div>`;

  const facts = (c.facts || []).map((f) => `<div><dt>${e(f.label)}</dt><dd>${e(f.value)}</dd></div>`).join('');

  page.innerHTML = `
  <div style="display:flex;flex-direction:column;gap:40px">
    <section class="hero">
      <div class="card"><div class="face">${CL.front(c, sightings)}</div></div>
      <div class="info">
        <div><h1>${e(c.name)}</h1><div class="sciname">${e(c.scientific_name || 'Species to be confirmed')}</div></div>
        <div class="chips">
          <span class="chip">Family · ${e(CL.tbc(c.family))}</span>
          <span class="chip y">Rarity · ${typeof c.rarity === 'number' ? c.rarity + ' / 100' : 'TBC'}</span>
        </div>
        ${c.description ? `<p style="margin:0;font-size:17px;line-height:1.6;max-width:640px">${e(c.description)}</p>` : '<p class="muted" style="margin:0">Species details coming soon.</p>'}
        ${facts ? `<dl class="facts">${facts}</dl>` : ''}
        ${c.gbif ? `<p class="muted" style="margin:0;font-size:14px;line-height:1.5;max-width:640px">Rarity is mostly about how rarely an animal is seen alive. When we checked GBIF on ${e(c.gbif.checked)}, this species had ${c.gbif.live === 0 ? 'no photo or video sightings' : `${c.gbif.live.toLocaleString('en-GB')} photo or video sighting${c.gbif.live === 1 ? '' : 's'}`} by other people, and ${c.gbif.all.toLocaleString('en-GB')} records in total.</p>` : ''}
      </div>
    </section>

    <section class="split">
      <div class="main"><h2>Our sighting</h2>${video}</div>
      <div class="side">
        <h2 class="visually-hidden">Sighting details</h2>
        <dl class="kv" style="grid-template-columns:90px 1fr;font-size:15px;gap:10px 12px;margin-top:52px">
          <dt>Episode</dt><dd>${e(c.episode ? c.episode.title : 'TBC')}</dd>
          <dt>Site</dt><dd>${e(site ? site.name + (site.approx_km ? ' (rough area)' : '') : 'TBC')}</dd>
          <dt>Depth</dt><dd>${e(CL.tbc(s.depth))}</dd>
          <dt>Date</dt><dd>${e(CL.tbc(s.date))}</dd>
          <dt>Method</dt><dd>${e(CL.tbc(s.method))}</dd>
        </dl>
      </div>
    </section>

    <section class="split">
      <div class="main" style="flex:999 1 420px">
        <h2>Where it's been recorded</h2>
        <div id="recmap" class="recmap" role="img" aria-label="Map of places this species has been recorded"></div>
        <p class="label" id="recnote" style="margin:0"></p>
      </div>
      <div class="side" style="flex:1 1 280px;max-width:420px">
        <h2>Links</h2>
        <div class="links">
          ${CL.linkRow(L.youtube, 'Watch on YouTube', 'red', '▶')}
          ${CL.linkRow(L.inatObs, 'Our iNaturalist record')}
          ${CL.linkRow(L.inatSpecies, 'Species on iNaturalist')}
          ${CL.linkRow(L.iucn, 'IUCN Red List')}
          ${CL.linkRow(L.fishbase, 'FishBase')}
          ${CL.linkRow(L.gbif, 'Sightings worldwide (GBIF)')}
        </div>
      </div>
    </section>

    ${(c.sources || []).length ? `<footer class="src">Sources: ${c.sources.map(e).join('; ')}.</footer>` : ''}
  </div>`;

  // Small map: every GBIF record with a location (includes iNaturalist research-grade records,
  // museum specimens and surveys), with our own sighting pinned on top.
  const LL = window.L;   // Leaflet (L in this file is the links object)
  const gbif = c.ids && c.ids.gbif;
  const box = document.getElementById('recmap');
  if (!gbif || !LL) { box.closest('.main').hidden = true; return; }
  const m = LL.map(box, { worldCopyJump: true, scrollWheelZoom: false, zoomControl: true, attributionControl: true,
    maxBounds: [[-85.05, -1080], [85.05, 1080]], maxBoundsViscosity: 1, minZoom: 1 }).setView([10, site ? site.lng : 100], 1);
  m.attributionControl.setPrefix(false);   // credit the map data only, no Leaflet prefix or flag
  LL.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 10,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m);
  LL.tileLayer(`https://api.gbif.org/v2/map/occurrence/density/{z}/{x}/{y}@1x.png?taxonKey=${encodeURIComponent(gbif)}&style=orange.marker`, {
    maxZoom: 10, attribution: 'Records: <a href="https://www.gbif.org">GBIF</a>' }).addTo(m);
  if (site && typeof site.lat === 'number') {
    LL.marker([site.lat, site.lng], { icon: LL.divIcon({ className: '', html: '<span class="pin on"><i></i><b>Our sighting</b></span>', iconSize: null }), keyboard: false }).addTo(m);
  }
  // Zoom to the records when they're all in one part of the world; otherwise keep the world view.
  let moved = false;
  m.on('mousedown zoomstart', () => { moved = true; });
  fetch(`https://api.gbif.org/v2/map/occurrence/density/capabilities.json?taxonKey=${encodeURIComponent(gbif)}`).then((x) => x.json()).then((b) => {
    if (moved || !b.total) return;
    const area = LL.latLngBounds([b.minLat, b.minLng], [b.maxLat, b.maxLng]);
    if (site && typeof site.lat === 'number') area.extend([site.lat, site.lng]);
    if (area.getEast() - area.getWest() < 180) m.fitBounds(area, { padding: [16, 16], maxZoom: 6, animate: false });
  }).catch(() => {});
  try {
    const r = await fetch(`https://api.gbif.org/v1/occurrence/search?taxonKey=${encodeURIComponent(gbif)}&hasCoordinate=true&limit=0`).then((x) => x.json());
    const n = r.count || 0;
    document.getElementById('recnote').innerHTML = `${n.toLocaleString('en-GB')} record${n === 1 ? '' : 's'} worldwide, from <a href="${e(L.gbif)}" target="_blank" rel="noopener">GBIF</a> (including iNaturalist). Dots show where it has been found, not its full range.`;
  } catch (err) {
    document.getElementById('recnote').textContent = 'Dots show where it has been recorded (GBIF, including iNaturalist).';
  }
})();
