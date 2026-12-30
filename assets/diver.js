// Diver Name (adjective + sea animal, public) plus a 4-digit password (secret, made by the server).
// No email or real name is ever asked for. Kids never choose the password, so it can't be one
// they use elsewhere. The server stores only a hash of it and allows 10 wrong tries per name per hour.
(() => {
  const ADJ = DIVER_ADJ, ANI = DIVER_ANI;
  const $ = (id) => document.getElementById(id);
  const rand = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const pick = (a) => a[rand(a.length)];

  let current = null;   // { adj, ani, pw? }

  const show = (step) => ['pick', 'save', 'done'].forEach((s) => { $('step-' + s).hidden = s !== step; });
  const label = (n) => `${n.adj} ${n.ani}`;
  function paint(p, n) {
    $(p + '-adj').textContent = n.adj;
    $(p + '-ani').textContent = n.ani;
    if ($(p + '-pw')) $(p + '-pw').textContent = n.pw || '';
  }
  // "phantom orca", "Phantom-Orca" and "phantomorca" all work. Older names may use words no longer in the
  // lists, so two typed words always go to the server as they are.
  function splitName(text) {
    const parts = String(text).toLowerCase().split(/[^a-z]+/).filter(Boolean);
    if (parts.length === 2) return parts;
    const all = parts.join('');
    for (const a of ADJ) if (all.startsWith(a.toLowerCase())) {
      const n = ANI.find((w) => w.toLowerCase() === all.slice(a.length));
      if (n) return [a, n];
    }
    return null;
  }
  const offline = "Can't reach the creature log right now. Try again in a minute.";

  async function newName() {
    $('pick-err').textContent = '';
    for (let i = 0; i < 10; i++) {
      const n = { adj: pick(ADJ), ani: pick(ANI) };
      let free = true;
      try { free = await LogAPI.nameFree(n.adj, n.ani); } catch (e) { $('pick-err').textContent = offline; }
      if (free) { current = n; paint('n', n); return; }
    }
  }

  function finish(n, welcomeBack) {
    LogAPI.setSession({ token: n.token, adj: n.adj, ani: n.ani });
    paint('d', n);
    $('done-h').textContent = welcomeBack ? 'Welcome back' : 'Welcome aboard';
    show('done');
  }


  $('reroll').onclick = newName;
  $('choose').onclick = async () => {
    $('choose').setAttribute('aria-disabled', 'true');
    let r;
    try { r = await LogAPI.signUp(current.adj, current.ani); } catch (e) { r = { status: 'offline' }; }
    $('choose').setAttribute('aria-disabled', 'false');
    if (r.status === 'taken') { $('pick-err').textContent = 'Someone just took that name. Here is another.'; return newName(); }
    if (r.status === 'busy') { $('pick-err').textContent = 'Too many new divers from this device. Try again in an hour.'; return; }
    if (r.status !== 'ok') { $('pick-err').textContent = offline; return; }
    current = { adj: r.adj, ani: r.ani, pw: r.password, token: r.token };
    paint('s', current);
    $('saved').checked = false;
    $('confirm').setAttribute('aria-disabled', 'true');
    $('copy-status').textContent = '';
    show('save');
  };
  $('saved').onchange = (e) => $('confirm').setAttribute('aria-disabled', e.target.checked ? 'false' : 'true');
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(`BlackFish Diver Name: ${label(current)}\nPassword: ${current.pw}`);
      $('copy-status').textContent = 'Copied. Paste it somewhere safe.';
    } catch (e) { $('copy-status').textContent = "Couldn't copy. Write them down instead."; }
  };
  $('confirm').onclick = () => {
    if (!$('saved').checked) { $('copy-status').textContent = 'Tick the box once you have saved them.'; return; }
    finish(current, false);
  };

  // Signing in and getting a new name share this panel; show one at a time.
  $('have').onclick = () => {
    const on = $('step-pick').classList.toggle('signing');
    $('enterbox').hidden = !on;
    $('pick-h').textContent = on ? 'Sign in' : 'Get your Diver Name';
    $('have').textContent = on ? 'I need a Diver Name' : 'I already have a Diver Name';
    if (on) $('namein').focus();
  };
  $('load').onclick = async () => {
    const name = splitName($('namein').value), pw = $('pwin').value.trim();
    const err = (t) => { $('enter-err').textContent = t; };
    if (!name) return err('Type both words of your Diver Name, like Phantom Orca.');
    if (!/^\d{4}$/.test(pw)) return err('Your password is 4 numbers.');
    let r;
    try { r = await LogAPI.signIn(name[0], name[1], pw); } catch (e) { return err(offline); }
    if (r.status === 'wrong') return err("That name and password don't match. Check the spelling and try again.");
    if (r.status === 'locked') return err('Too many tries. Wait an hour, then try again.');
    if (r.status !== 'ok') return err(offline);
    err('');
    finish({ adj: r.adj, ani: r.ani, token: r.token }, true);
  };
  for (const id of ['namein', 'pwin']) $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') $('load').click(); });

  // Already signed in on this device? Go straight to the welcome screen.
  (async () => {
    const s = LogAPI.getSession();
    if (s && s.token) {
      try {
        const r = await LogAPI.myLog(s.token);
        if (r.status === 'ok') { finish({ adj: r.adj, ani: r.ani, token: s.token }, true); return; }
        LogAPI.setSession(null);
      } catch (e) {}
    }
    newName();
    if (location.hash === '#signin') $('have').click();
  })();
})();
