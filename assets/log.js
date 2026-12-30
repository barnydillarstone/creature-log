// My log: shows the diver's collected cards, level and code entry.
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Levels by total points (each card is worth its rarity score, minimum 10).
  const LEVELS = [
    { name: 'Snorkeller', at: 0 }, { name: 'Open Water', at: 40 }, { name: 'Reef Diver', at: 120 },
    { name: 'Wall Diver', at: 200 }, { name: 'Deep Diver', at: 300 }, { name: 'Abyssal', at: 450 },
  ];
  let session = LogAPI.getSession();
  let creatures = [];
  let got = new Map();
  let fresh = null;

  function render() {
    const pts = [...got.values()].reduce((a, c) => a + (c.points || 0), 0);
    let i = 0; while (i + 1 < LEVELS.length && pts >= LEVELS[i + 1].at) i++;
    const lv = LEVELS[i], nx = LEVELS[i + 1];
    $('lvl').textContent = lv.name;
    $('barfill').style.width = nx ? `${Math.round(100 * (pts - lv.at) / (nx.at - lv.at))}%` : '100%';
    $('next').textContent = nx ? `${pts} points. ${nx.at - pts} more to ${nx.name}.` : `${pts} points. Top level.`;
    const season = creatures.filter((c) => c.status === 'found');
    $('count').textContent = `${season.filter((c) => got.has(c.id)).length} of ${season.length} cards collected`;
    $('grid').innerHTML = season.map((c) => got.has(c.id)
      ? `<a class="slot got${c.id === fresh ? ' new' : ''}" href="creature.html?id=${encodeURIComponent(c.id)}"><img src="${esc(c.card)}" alt="${esc(c.name)} card"></a>`
      : `<div class="slot"><div class="q">?</div><div class="hint">${c.episode && c.episode.url
          ? `Find the code in <a href="${esc(c.episode.url)}">${esc(c.episode.title)}</a>`
          : 'Code coming in the next video'}</div></div>`).join('');
  }

  async function load() {
    if (!session || !session.token) { $('out').hidden = false; return; }
    let r;
    try {
      const [log, data] = await Promise.all([LogAPI.myLog(session.token), fetch('data/creatures.json').then((x) => x.json())]);
      r = log; creatures = data.creatures;
    } catch (e) { $('out').hidden = false; $('out').querySelector('h2').textContent = "Can't reach the creature log right now"; return; }
    if (r.status !== 'ok') { LogAPI.setSession(null); $('out').hidden = false; return; }
    $('who').textContent = `${r.adj} ${r.ani}`;
    got = new Map(r.cards.map((c) => [c.slug, c]));
    $('main').hidden = false; $('signout').hidden = false;
    render();
  }

  $('codeform').addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = $('code').value.toUpperCase().replace(/[^A-Z0-9]/g, ''), msg = $('msg');
    msg.className = 'msg';
    if (!/^[A-Z0-9]{4}$/.test(code)) { msg.classList.add('bad'); msg.textContent = 'Codes are 4 letters and numbers.'; return; }
    let r;
    try { r = await LogAPI.unlock(session.token, code); } catch (err) { msg.classList.add('bad'); msg.textContent = "Can't reach the creature log right now."; return; }
    const name = (slug) => (creatures.find((c) => c.id === slug) || {}).name || 'a creature';
    if (r.status === 'ok') {
      msg.classList.add('ok'); msg.textContent = `New card: ${name(r.slug)}!`;
      $('code').value = ''; fresh = r.slug;
      const log = await LogAPI.myLog(session.token);
      if (log.status === 'ok') got = new Map(log.cards.map((c) => [c.slug, c]));
      render();
    } else if (r.status === 'already') { msg.classList.add('ok'); msg.textContent = `You already have ${name(r.slug)}.`; }
    else if (r.status === 'locked') { msg.classList.add('bad'); msg.textContent = 'Too many wrong codes. Try again in an hour.'; }
    else if (r.status === 'signed_out') { LogAPI.setSession(null); location.reload(); }
    else { msg.classList.add('bad'); msg.textContent = "That code doesn't match any card. Check the video again."; }
  });

  $('signout').onclick = async () => {
    try { await LogAPI.signOut(session.token); } catch (e) {}
    LogAPI.setSession(null); location.href = 'diver.html';
  };

  const ask = (on) => { $('delask').hidden = !on; $('del').hidden = on; (on ? $('delno') : $('del')).focus(); };
  $('del').onclick = () => { $('delmsg').textContent = ''; ask(true); };
  $('delno').onclick = () => ask(false);
  $('delyes').onclick = async () => {
    const b = $('delyes'); b.disabled = true; let r = null;
    try { r = await LogAPI.deleteAccount(session.token); } catch (e) { /* shown below */ }
    b.disabled = false;
    if (!r) { $('delmsg').className = 'msg bad'; $('delmsg').textContent = "That didn't work, so your account is still here. Try again in a minute."; return; }
    LogAPI.setSession(null);
    if (r.status === 'signed_out') { location.reload(); return; }
    $('main').hidden = true; $('signout').hidden = true; $('gone').hidden = false; $('gone-h').focus();
  };

  load();
})();
