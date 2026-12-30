(async () => {
  const $ = (id) => document.getElementById(id);
  const state = { tab: 'found', q: '', fam: 'all', rar: 'all', place: null, flipped: new Set() };
  let data;
  try { data = await CL.load(); } catch (e) { $('grid').innerHTML = '<div class="empty">Could not load the creature log. Try refreshing.</div>'; return; }
  let me = await CL.collected();
  // A found creature is only shown in full to visitors who have collected its card.
  const isLocked = (c) => c.status === 'found' && !me.owned.has(c.id);
  let fresh = null;   // the card just unlocked
  function paintMe() {
    const found = (data.creatures || []).filter((c) => c.status === 'found');
    $('me').hidden = !(me.signedIn && me.name);
    $('account').hidden = !me.signedIn;
    $('offline').hidden = !me.offline;
    $('join').hidden = me.signedIn;
    if (!me.name) return;
    $('who').textContent = me.name;
    $('score').textContent = me.points;
    $('standing').hidden = !me.standing;   // only sent once there are enough collectors to compare with
    $('standing').textContent = me.standing ? `Top ${me.standing}% of collectors` : '';
    $('mine').textContent = `${found.filter((c) => me.owned.has(c.id)).length} of ${found.length} cards collected${['gold', 'shiny'].map((lv) => [lv, found.filter((c) => CL.level(me.sightings.get(c.id)) === lv).length]).filter(([, n]) => n).map(([lv, n]) => ` · ${n} ${lv}`).join('')}`;
  }
  paintMe();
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
      (!q || (!isLocked(c) && (c.name.toLowerCase().includes(q) || (c.scientific_name || '').toLowerCase().includes(q)))) &&
      (state.fam === 'all' || c.family === state.fam) &&
      (!state.place || (c.sighting && c.sighting.site === state.place)) &&
      (lo === null || (typeof c.rarity === 'number' && c.rarity >= lo && c.rarity <= hi)));
  }

  // Cards
  function card(c) {
    if (isLocked(c)) return `<div class="slot">
      <div class="flip"><div class="inner"><div class="face">${CL.locked(c)}</div></div></div>
      <div class="row"><a class="btn primary" href="${me.signedIn ? '#code' : 'diver.html'}">${me.signedIn ? 'Enter a code' : 'Get a Diver Name to collect'}</a></div>
    </div>`;
    const L = CL.links(c);
    const found = c.status === 'found';
    const flipped = state.flipped.has(c.id);
    return `<div class="slot${flipped ? ' flipped' : ''}${c.id === fresh ? ' new' : ''}">
      <div class="flip"><div class="inner">
        <div class="face" aria-hidden="${flipped}">${CL.front(c, me.sightings.get(c.id))}</div>
        <div class="face back" aria-hidden="${!flipped}">
          <div><div class="nm">${CL.esc(c.name)}</div><div class="sci">${CL.esc(c.scientific_name || 'Species TBC')}</div></div>
          <dl class="kv">
            <dt>Family</dt><dd>${CL.esc(CL.tbc(c.family))}</dd>
            <dt>Rarity</dt><dd>${typeof c.rarity === 'number' ? c.rarity + ' / 100' : 'TBC'}</dd>
            ${found ? '' : '<dt>Status</dt><dd>Not found yet</dd>'}
          </dl>
          <div class="links">
            ${found ? CL.linkRow(L.youtube, 'Watch the moment', 'red', '▶', c.episode ? c.episode.title : '') : ''}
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
    if (me.signedIn && e.target.closest('a[href="#code"]')) { e.preventDefault(); $('code').focus(); $('codeform').scrollIntoView({ block: 'center' }); return; }
    const b = e.target.closest('[data-flip]');
    if (!b) return;
    fresh = null;
    const id = b.dataset.flip;
    state.flipped.has(id) ? state.flipped.delete(id) : state.flipped.add(id);
    render();
    const again = document.querySelector(`[data-flip="${CSS.escape(id)}"]`);
    if (again) again.focus();
  });

  // Unlocking a card
  const say = (cls, text) => { $('msg').className = `msg ${cls}`; $('msg').textContent = text; };
  $('codeform').addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = $('code').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const session = LogAPI.getSession();
    if (!session) { location.reload(); return; }
    if (!/^[A-Z0-9]{4}$/.test(code)) { say('bad', 'Codes are 4 letters and numbers.'); return; }
    let r;
    try { r = await LogAPI.unlock(session.token, code); } catch (err) { say('bad', "Can't reach the creature log right now."); return; }
    const name = (slug) => (all.find((c) => c.id === slug) || {}).name || 'a creature';
    if (r.status === 'ok') {
      const n = r.sightings || 1;
      const plus = r.gained ? ` +${r.gained} points.` : '';
      say('ok', (n === 1 ? `New card: ${name(r.slug)}!` : n === 2 ? `Second sighting! ${name(r.slug)} is now gold.` : n === 3 ? `Third sighting! ${name(r.slug)} is now shiny.` : `Sighting ${n} of ${name(r.slug)}!`) + plus);
      $('code').value = ''; $('code').blur();
      const now = await CL.collected();
      if (now.name) me = now; else { me.owned.add(r.slug); me.sightings.set(r.slug, n); }
      fresh = r.slug;
      paintMe();
      state.tab = 'found'; $('reset').click();   // clear filters so the new card is on screen
      const el = document.querySelector('.slot.new');
      if (el) el.scrollIntoView({ block: 'center' });
    } else if (r.status === 'already') say('ok', `You've already used that code for ${name(r.slug)}.`);
    else if (r.status === 'locked') say('bad', 'Too many wrong codes. Try again in an hour.');
    else if (r.status === 'signed_out') { LogAPI.setSession(null); location.reload(); }
    else say('bad', "That code doesn't match any card. Check the video again.");
  });

  // Map
  const hasMap = typeof L !== 'undefined';
  if (!hasMap) document.getElementById('mapbox').hidden = true;
  const map = hasMap ? L.map('map', { worldCopyJump: true, zoomControl: true, maxBounds: [[-85.05, -1080], [85.05, 1080]], maxBoundsViscosity: 1 }).setView([10, 60], 2) : null;
  // Credit only the map data (required by OpenStreetMap); no Leaflet prefix or flag.
  if (map) map.attributionControl.setPrefix(false);
  // Never show past the poles: the lowest zoom is the one where the world is at least as tall as the map.
  function fitMinZoom() {
    if (!hasMap) return;
    const h = map.getSize().y;
    const z = Math.max(1, Math.ceil(Math.log2(h / 256)));
    map.setMinZoom(z);
    if (map.getZoom() < z) map.setZoom(z);
  }
  if (hasMap) {
    fitMinZoom();
    map.on('resize', fitMinZoom);
    const showLabels = () => document.getElementById('map').classList.toggle('labels', map.getZoom() >= 8);
    map.on('zoomend', showLabels); showLabels();
  }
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
      const here = pool().filter((c) => c.sighting && c.sighting.site === id);
      const on = state.place === id;
      // Rough area, not the exact spot
      if (s.approx_km) L.circle([s.lat, s.lng], { radius: s.approx_km * 1000, color: on ? '#e0413a' : '#f5c842', weight: 2, dashArray: '6 6', fillOpacity: .12, interactive: false }).addTo(layer);
      const label = here.length === 1 ? (isLocked(here[0]) ? '???' : here[0].name) : `${s.name} · ${here.length}`;
      const icon = L.divIcon({ className: '', html: `<span class="pin${state.place === id ? ' on' : ''}"><i></i><b>${CL.esc(label)}</b></span>`, iconSize: null });
      L.marker([s.lat, s.lng], { icon, title: label, keyboard: true })
        .on('click', () => { state.place = state.place === id ? null : id; render(); })
        .addTo(layer);
    });
    $('mapnote').textContent = ids.length ? `Click a pin to filter the cards${ids.some((id) => sites[id].approx_km) ? '. Rough areas only' : ''}` : 'Sites are added as episodes come out';
    if (!drawPins.fitted && ids.length) {
      drawPins.fitted = true;
      map.fitBounds(ids.map((id) => [sites[id].lat, sites[id].lng]), { padding: [60, 60], maxZoom: 10 });
    }
  }
  $('clearplace').onclick = () => { state.place = null; render(); };
  $('fullbtn').onclick = () => {
    const full = $('mapbox').classList.toggle('full');
    $('fullbtn').textContent = full ? 'Show cards' : 'Full screen map';
    $('fullbtn').setAttribute('aria-pressed', full);
    document.body.style.overflow = full ? 'hidden' : '';
    setTimeout(() => { map.invalidateSize(); fitMinZoom(); }, 50);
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
  // First visit after signing up (no cards yet): three quick tips, once per device.
  const TIPS = [
    ['codebox', 'Found a code in a video? Type it in here and press Unlock.'],
    ['grid', 'Every ??? is a creature to find. Its code unlocks the card and adds its rarity to your score.'],
    ['grid', 'Seen one before? Later videos hide a new code. The second one turns your card gold, the third turns it shiny, and both earn extra points!'],
  ];
  const seen = { get: () => { try { return localStorage.getItem('blackfish-tips'); } catch (e) { return '1'; } }, set: () => { try { localStorage.setItem('blackfish-tips', '1'); } catch (e) {} } };
  function tips() {
    const box = document.createElement('div');
    box.className = 'tip'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Quick tips');
    box.innerHTML = '<div class="label"></div><p aria-live="polite"></p><div class="row"><button class="btn" data-skip>Skip</button><button class="btn primary" data-next>Next</button></div>';
    document.body.append(box);
    let i = 0, target = null;
    const place = () => {
      const r = target.getBoundingClientRect(), w = box.offsetWidth;
      const max = document.documentElement.clientWidth - w - 12;
      box.style.left = `${Math.max(12, Math.min(max, r.left + r.width / 2 - w / 2))}px`;
      box.style.top = `${TIPS[i][0] === 'grid' ? r.top + scrollY - box.offsetHeight - 14 : r.bottom + scrollY + 14}px`;
    };
    const show = () => {
      if (target) target.classList.remove('pulse');
      target = $(TIPS[i][0]); if (TIPS[i][0] === 'grid') target = target.querySelector('.slot') || target;
      target.classList.add('pulse');
      box.querySelector('.label').textContent = `TIP ${i + 1} OF ${TIPS.length}`;
      box.querySelector('p').textContent = TIPS[i][1];
      box.querySelector('[data-next]').textContent = i === TIPS.length - 1 ? 'Got it' : 'Next';
      box.querySelector('[data-skip]').hidden = i === TIPS.length - 1;
      place();
      box.scrollIntoView({ block: 'center' });
      box.querySelector('[data-next]').focus({ preventScroll: true });
    };
    const end = () => {
      target.classList.remove('pulse'); box.remove(); removeEventListener('resize', place); document.removeEventListener('keydown', esc);
      seen.set(); $('codebox').scrollIntoView({ block: 'center' }); hint();
    };
    const esc = (e) => { if (e.key === 'Escape') end(); };
    box.querySelector('[data-next]').onclick = () => { if (++i < TIPS.length) show(); else end(); };
    box.querySelector('[data-skip]').onclick = end;
    addEventListener('resize', place); document.addEventListener('keydown', esc);
    show();
  }
  // Until the first card, the code box keeps pulsing; it stops as soon as they use it.
  const hint = () => { if (me.name && !me.owned.size) $('codebox').classList.add('pulse'); };
  $('code').addEventListener('focus', () => $('codebox').classList.remove('pulse'));
  const first = me.name && !me.owned.size && !seen.get();
  if (first) tips(); else hint();
  if (!first && location.hash === '#code' && me.name) { $('code').focus(); $('codeform').scrollIntoView({ block: 'center' }); }
})();
